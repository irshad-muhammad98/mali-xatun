// هەڵگرتنی داتا لەناو مۆبایلەکەدا (IndexedDB). هیچ شتێک بۆ هیچ سێرڤەرێک نانێردرێت.
import { BACKUP_APP, BACKUP_VERSION, COLLECTIONS, cleanData, mergeData } from './logic.js';
import { setCupSize } from './units.js';
import { todayKey } from './util.js';
import { seedData } from './seed.js';

const DB_NAME = 'mali-xatun';
const KEYS = [...COLLECTIONS, 'plan', 'cook', 'timers', 'draft', 'settings'];

const empty = () => ({
  recipes: [], shopping: [], pantry: [], chores: [], events: [], reminders: [], notes: [], goals: [],
  plan: {}, cook: {}, timers: [], draft: null,
  settings: { cupMl: 240, lastBackup: '', hideInstall: false },
});

export const state = empty();

/** ئەگەر وێبگەڕەکە ڕێگە نەدات داتا هەڵبگیرێت (بۆ نموونە دۆخی نهێنی) ئەمە false دەبێت. */
export let persistent = false;

let db = null;
const memoryPhotos = new Map();
const listeners = new Set();
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel(DB_NAME) : null;

/** ئاگادار دەکرێیتەوە کاتێک داتا لە پەنجەرەیەکی ترەوە گۆڕا، یان هەڵگرتن سەرکەوتوو نەبوو. */
export const onStore = (fn) => listeners.add(fn);
const tell = (event) => listeners.forEach((fn) => fn(event));

const done = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('IndexedDB'));
  });
const ask = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('kv');
      request.result.createObjectStore('photos');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('blocked'));
  });
}

async function loadAll() {
  const store = db.transaction('kv').objectStore('kv');
  const values = await Promise.all(KEYS.map((k) => ask(store.get(k))));
  KEYS.forEach((k, i) => {
    if (values[i] !== undefined) state[k] = k === 'settings' ? { ...empty().settings, ...values[i] } : values[i];
  });
  return values.some((v) => v !== undefined);
}

export async function start() {
  try {
    db = await open();
    db.onversionchange = () => db.close();
    const found = await loadAll();
    persistent = true;
    if (!found) {
      Object.assign(state, seedData());
      await save(...KEYS);
    }
  } catch (error) {
    console.error(error);
    db = null;
    Object.assign(state, seedData());
  }
  setCupSize(state.settings.cupMl);
  channel?.addEventListener('message', async () => {
    if (!db) return;
    await loadAll();
    setCupSize(state.settings.cupMl);
    tell('changed');
  });
}

/** بەشە گۆڕاوەکان دەنووسێت: save('recipes', 'shopping') */
export async function save(...keys) {
  if (!db) return;
  try {
    const tx = db.transaction('kv', 'readwrite');
    for (const key of keys) tx.objectStore('kv').put(state[key], key);
    tx.commit?.(); // چاوەڕێ مەکە: ئەپەکە لەوانەیە یەکسەر دابخرێت
    await done(tx);
    channel?.postMessage(keys);
  } catch (error) {
    console.error(error);
    tell('failed');
  }
}

export function setSetting(key, value) {
  state.settings[key] = value;
  if (key === 'cupMl') setCupSize(value);
  return save('settings');
}

/** داوا لە مۆبایلەکە دەکات داتاکە خۆی نەیسڕێتەوە کاتێک شوێن کەم دەبێت. */
export async function askToKeep() {
  try {
    return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false;
  } catch {
    return false;
  }
}

/* ---------- وێنەکان ---------- */

export async function getPhoto(id) {
  if (!db) return memoryPhotos.get(id) ?? '';
  try {
    return (await ask(db.transaction('photos').objectStore('photos').get(id))) ?? '';
  } catch {
    return '';
  }
}

export async function putPhoto(id, dataUrl) {
  if (!db) return void (dataUrl ? memoryPhotos.set(id, dataUrl) : memoryPhotos.delete(id));
  const tx = db.transaction('photos', 'readwrite');
  if (dataUrl) tx.objectStore('photos').put(dataUrl, id);
  else tx.objectStore('photos').delete(id);
  await done(tx);
}

async function allPhotos() {
  if (!db) return Object.fromEntries(memoryPhotos);
  const store = db.transaction('photos').objectStore('photos');
  const [keys, values] = await Promise.all([ask(store.getAllKeys()), ask(store.getAll())]);
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
}

/* ---------- باکئەپ ---------- */

export async function makeBackup() {
  const data = Object.fromEntries([...COLLECTIONS, 'plan', 'settings'].map((k) => [k, state[k]]));
  const photos = await allPhotos();
  const text = JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data, photos });
  return new File([text], `mali-xatun-${todayKey()}.json`, { type: 'application/json' });
}

/** mode: 'replace' هەمووی دەگۆڕێت، 'merge' تەنها ئەوەی نییە یان نوێترە زیاد دەکات. */
export async function restore(backup, mode) {
  let photos = backup.photos;
  let next = backup.data;
  if (mode === 'merge') {
    const merged = mergeData(state, backup.data);
    next = merged.data;
    photos = Object.fromEntries(Object.entries(photos).filter(([id]) => merged.takenRecipes.includes(id)));
  }
  if (db) {
    // هەمووی لە یەک کرداردا: یان هەمووی دەگەڕێتەوە یان هیچی ناگۆڕێت.
    const tx = db.transaction(['kv', 'photos'], 'readwrite');
    const [kv, shots] = [tx.objectStore('kv'), tx.objectStore('photos')];
    if (mode === 'replace') {
      shots.clear();
      kv.put({}, 'cook');
      kv.put(null, 'draft');
    }
    for (const [key, value] of Object.entries(next)) kv.put(value, key);
    for (const [id, value] of Object.entries(photos)) shots.put(value, id);
    await done(tx);
    channel?.postMessage('restore');
  } else {
    if (mode === 'replace') memoryPhotos.clear();
    for (const [id, value] of Object.entries(photos)) memoryPhotos.set(id, value);
  }
  Object.assign(state, next, mode === 'replace' ? { cook: {}, draft: null } : {});
  if (mode === 'replace' && backup.cupMl) await setSetting('cupMl', backup.cupMl);
}

export async function eraseAll() {
  const blank = { ...empty(), ...cleanData({}) };
  if (db) {
    const tx = db.transaction(['kv', 'photos'], 'readwrite');
    tx.objectStore('photos').clear();
    for (const key of KEYS) tx.objectStore('kv').put(blank[key], key);
    await done(tx);
    channel?.postMessage('erase');
  }
  memoryPhotos.clear();
  Object.assign(state, blank);
  setCupSize(240);
}
