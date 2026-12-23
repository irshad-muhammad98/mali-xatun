// دەستپێکی ئەپەکە: هەڵگرتن، ڕێڕەوەکان، تابەکان، کاری ئۆفڵاین.
import { dueNow } from './logic.js';
import { openTab, parseHash, refresh, startRouter } from './nav.js';
import { askToKeep, onStore, start, state } from './store.js';
import { mountTimers, notify } from './timers.js';
import { closeSheets, h, icon, toast } from './ui.js';
import { ku, todayKey } from './util.js';
import { allowSleep } from './wakelock.js';
import { recipesView } from './views/recipes.js';
import { recipeView } from './views/recipe.js';
import { editView } from './views/edit.js';
import { cookView } from './views/cook.js';
import { convertView } from './views/convert.js';
import { planView } from './views/plan.js';
import { pantryView, shopView } from './views/shop.js';
import { choresView, eventView, eventsView } from './views/house.js';
import { goalsView, noteView, notesView, remindersView } from './views/family.js';
import { setupView } from './views/setup.js';

// هەر ڕێڕەوێک: [لاپەڕە، تابەکەی خوارەوە]
const ROUTES = {
  recipes: [recipesView, 'recipes'], recipe: [recipeView, 'recipes'], edit: [editView, 'recipes'], cook: [cookView, 'recipes'], convert: [convertView, 'recipes'], setup: [setupView, 'recipes'],
  plan: [planView, 'plan'],
  shop: [shopView, 'shop'], pantry: [pantryView, 'shop'],
  home: [choresView, 'home'], events: [eventsView, 'home'], event: [eventView, 'home'],
  family: [remindersView, 'family'], notes: [notesView, 'family'], note: [noteView, 'family'], goals: [goalsView, 'family'],
};
const TABS = [['recipes', 'book', 'خواردن'], ['plan', 'plan', 'هەفتە'], ['shop', 'cart', 'بازاڕ'], ['home', 'home', 'ماڵ'], ['family', 'heart', 'خێزان']];
const NO_TABS = new Set(['cook', 'edit', 'note', 'recipe']);

const main = document.querySelector('main');
const tabbar = document.querySelector('.tabbar');
const tabs = Object.fromEntries(TABS.map(([id, i, label]) => {
  const badge = h('span.badge', { hidden: true });
  const el = h('a', { href: `#${id}`, onclick: (e) => { e.preventDefault(); openTab(id); } }, h('span.tab-icon', null, icon(i, 24), badge), label);
  tabbar.append(el);
  return [id, { el, badge }];
}));

function paintBadges() {
  const due = dueNow(state.reminders, todayKey()).length;
  for (const [id, n] of [['shop', state.shopping.filter((i) => !i.done).length], ['family', due]]) {
    tabs[id].badge.hidden = !n;
    tabs[id].badge.textContent = ku(n);
  }
  (due ? navigator.setAppBadge?.(due) : navigator.clearAppBadge?.())?.catch(() => {});
}

function show({ view, id }, { fresh }) {
  const [draw, tab] = ROUTES[view] ?? ROUTES.recipes;
  if (fresh) closeSheets();
  if (view !== 'cook') allowSleep();
  main.dataset.view = view;
  main.replaceChildren(...[draw(id)].flat(Infinity).filter(Boolean));
  document.body.classList.toggle('no-tabs', NO_TABS.has(view));
  for (const [key, { el }] of Object.entries(tabs)) el.toggleAttribute('aria-current', key === tab);
  const heading = main.querySelector('h1')?.textContent;
  document.title = heading && heading !== 'ماڵی خاتوون' ? `${heading} | ماڵی خاتوون` : 'ماڵی خاتوون';
  paintBadges();
}

/* ---------- یادخستنەوە کاتێک ئەپەکە کراوەیە ---------- */

function checkReminders() {
  const today = todayKey();
  const now = new Date();
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  let told = {};
  try {
    told = JSON.parse(localStorage.getItem('told') ?? '{}');
  } catch { /* هەڵگرتن ڕێگەپێنەدراوە */ }
  if (told.day !== today) told = { day: today, ids: [] };
  for (const { r, due } of dueNow(state.reminders, today)) {
    if (due !== today || !r.time || r.time > clock || told.ids.includes(r.id)) continue;
    told.ids.push(r.id);
    const text = [r.title, r.person].filter(Boolean).join('، ');
    toast(`کاتی: ${text}`, { label: 'بینین', run: () => (location.hash = '#family') });
    notify('یادخەرەوە', text, `reminder-${r.id}`);
  }
  try {
    localStorage.setItem('told', JSON.stringify(told));
  } catch { /* هەڵگرتن ڕێگەپێنەدراوە */ }
}

/* ---------- کارکردن بێ ئینتەرنێت، و وەشانی نوێ ---------- */

async function offline() {
  if (!('serviceWorker' in navigator)) return;
  const hadOne = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadOne || reloading) return;
    reloading = true;
    location.reload();
  });
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    const offer = (worker) => toast('وەشانێکی نوێ ئامادەیە', { label: 'نوێکردنەوە', run: () => worker.postMessage('activate') });
    if (reg.waiting && hadOne) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => worker.state === 'installed' && navigator.serviceWorker.controller && offer(worker));
    });
  } catch (error) {
    console.warn('service worker', error);
  }
}

await start();
mountTimers(document.body);
startRouter(show);
askToKeep();
offline();
checkReminders();
setInterval(checkReminders, 30e3);

let shownDay = todayKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  checkReminders();
  // دوای نیوەشەو چێکی ڕۆژانە و «ئەمڕۆ» نوێ دەبنەوە.
  if (shownDay !== todayKey() && !NO_TABS.has(parseHash().view)) refresh();
  shownDay = todayKey();
});
onStore((event) => {
  if (event === 'failed') return toast('هەڵنەگیرا! شوێنی مۆبایلەکە بپشکنە و باکئەپ وەربگرە.');
  if (!['edit', 'note', 'cook'].includes(parseHash().view) && !document.querySelector('dialog[open]')) refresh();
});
