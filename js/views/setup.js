// ڕێکخستنەکان: باکئەپ، گەڕاندنەوە، دابەزاندن، قەبارەی کوپ، ڕێنمایی.
import { readBackup } from '../logic.js';
import { go, refresh, replaceWith } from '../nav.js';
import { askToKeep, eraseAll, makeBackup, persistent, restore, save, setSetting, state } from '../store.js';
import { btn, confirmSheet, embedded, h, icon, iconBtn, segmented, sheet, toast } from '../ui.js';
import { CUP_SIZES } from '../units.js';
import { dateText, daysBetween, isKey, ku, relativeDay, toKey, todayKey } from '../util.js';
import { pageHead } from './common.js';

export const VERSION = '1.0.0';

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let installPrompt = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
});

/* ---------- دابەزاندن ---------- */

const APPLE_STEPS = ['ئەم لاپەڕەیە لە Safari بکەرەوە.', 'دوگمەی «هاوبەشکردن» (چوارگۆشە و تیری سەرەوە) دابگرە.', '«Add to Home Screen» هەڵبژێرە و پاشان «Add».'];
const ANDROID_STEPS = ['ئەم لاپەڕەیە لە Chrome بکەرەوە.', 'لە سەرەوە سێ خاڵەکە (⋮) دابگرە.', '«Add to Home screen» یان «Install app» هەڵبژێرە و پەسەندی بکە.'];

async function install() {
  if (installPrompt) {
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    if (outcome === 'accepted') setSetting('hideInstall', true).then(refresh);
    return;
  }
  const steps = (title, list) => h('section', null, h('h3', null, title), h('ol.steps', null, list.map((s) => h('li', null, s))));
  sheet('دابەزاندن لەسەر شاشەی مۆبایل', () => (isApple ? [steps('ئایفۆن', APPLE_STEPS), steps('ئەندرۆید', ANDROID_STEPS)] : [steps('ئەندرۆید', ANDROID_STEPS), steps('ئایفۆن', APPLE_STEPS)]));
}

export function installCard(redraw) {
  if (installed || embedded || state.settings.hideInstall) return null;
  return h('div.install', null, icon('phone', 26),
    h('button', { type: 'button', onclick: install }, h('strong', null, 'بیخە سەر شاشەی مۆبایلەکەت'), h('small', null, 'بێ ئینتەرنێتیش کار دەکات')),
    iconBtn('x', 'شاردنەوە', () => setSetting('hideInstall', true).then(redraw)));
}

/* ---------- باکئەپ ---------- */

/** ئەگەر ١٤ ڕۆژ بێ باکئەپ تێپەڕیبێت و داتای خۆی هەبێت. */
export function backupDue() {
  if (!state.recipes.some((r) => !r.sample) && !state.notes.length && !state.reminders.length) return false;
  const last = state.settings.lastBackup;
  return !isKey(last) || daysBetween(last, todayKey()) >= 14;
}

const backedUp = () => {
  setSetting('lastBackup', todayKey());
  refresh();
};

async function download() {
  const file = await makeBackup();
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
  backedUp();
  toast('فایلی باکئەپ دروست کرا. لە شوێنێکی پارێزراو هەڵیبگرە.');
}

let ready = null;
async function shareBackup() {
  try {
    await navigator.share({ files: [ready] });
    backedUp();
  } catch (error) {
    if (error.name !== 'AbortError') toast('نەنێردرا. فایلەکە دابەزێنە و خۆت بینێرە.');
  }
}

async function importFile(file) {
  let backup;
  try {
    backup = readBackup(await file.text());
  } catch (error) {
    return toast(error.message);
  }
  const { data } = backup;
  const made = Date.parse(backup.exportedAt);
  const run = async (mode, close) => {
    close();
    try {
      await restore(backup, mode);
      toast('داتاکان گەڕانەوە');
      go('recipes');
    } catch (error) {
      console.error(error);
      toast('نەگەڕێنرایەوە و هیچ شتێک نەگۆڕا. شوێنی مۆبایلەکە بپشکنە.');
    }
  };
  sheet('گەڕاندنەوەی باکئەپ', (close) => [
    h('p', null, `${made ? `باکئەپی ${dateText(toKey(new Date(made)), { year: true })}: ` : ''}${ku(data.recipes.length)} خواردن، ${ku(data.reminders.length)} یادخەرەوە، ${ku(data.notes.length)} تێبینی.`),
    h('div.stack', null,
      btn('primary', 'plus', 'تێکەڵی بکە لەگەڵ ئەوەی هەیە', () => run('merge', close)),
      h('p.hint', null, 'هیچ شتێک ناسڕێتەوە؛ ئەگەر خواردنێک لە هەردووکیاندا بوو، نوێترەکە دەمێنێتەوە.'),
      btn('danger', 'swap', 'هەمووی بە باکئەپەکە بگۆڕە', async () => {
        close();
        if (await confirmSheet('دڵنیایت؟', 'هەموو داتای ئێستای ناو ئەم مۆبایلە دەسڕێتەوە و باکئەپەکە لە شوێنی دادەنرێت.', 'بیگۆڕە')) run('replace', () => {});
      })),
  ]);
}

/* ---------- ڕێنمایی ---------- */

const HELP = [
  ['گۆڕینی بڕی پێکهاتەکان', 'خواردنێک بکەرەوە. لە «بەپێی پێکهاتە» بڕی نوێ بنووسە (بۆ نموونە ٢.٥ کیلۆ ئارد)، یان لە «بەپێی کەس» ژمارەی میوانەکان دیاری بکە. هەموو بڕەکان یەکسەر دەگۆڕێن.'],
  ['کوپ و کەوچک بۆ گرام', 'لە لاپەڕەی خواردنەکەدا «بە گرام» دابگرە، یان دەست لە هەر پێکهاتەیەک بدە. گۆڕەری گشتی لە سەرەوەی دەفتەری خواردنە (نیشانەی تەرازوو).'],
  ['لە کاتی لێناندا', '«دۆخی چێشتخانە» دابگرە: نووسین گەورە دەبێت، شاشە ناکوژێتەوە، و هەر پێکهاتەیەکت تێ کرد دەستی لێ بدە تا ✓ی لێ بدرێت.'],
  ['لیستی بازاڕ', 'لەناو خواردندا «بۆ بازاڕ» دابگرە و ئەوانە دیاری بکە کە نیتە. هەمان شت لە چەند خواردنێکدا کۆ دەکرێتەوە. پاشان بە یەک کلیک بینێرە بۆ واتسئاپ یان تێلیگرام.'],
  ['میوانی', 'لە «ماڵ ← میوانی و بۆنە» ژمارەی میوان و خواردنەکان دیاری بکە؛ پێداویستی هەمووی بە بڕی دروست دەچێتە لیستی بازاڕ.'],
  ['یادخەرەوە', 'بۆ ئەوەی مۆبایلەکە زەنگ لێ بدات کاتێک ئەپەکە داخراوە، یادخەرەوەکە بخە ناو ڕۆژژمێری مۆبایلەکەت.'],
  ['داتاکان لە کوێن؟', 'تەنها لەناو ئەم مۆبایلەدا. هیچ شتێک بۆ هیچ شوێنێک نانێردرێت. بۆیە جارجار باکئەپ وەربگرە، چونکە سڕینەوەی ئەپ یان ونبوونی مۆبایل داتاکەش دەبات.'],
];

/* ---------- لاپەڕەکە ---------- */

export function setupView() {
  const { lastBackup, cupMl } = state.settings;
  const picker = h('input.hidden-input', { type: 'file', accept: '.json,application/json', id: 'backup-file', onchange: () => { const [file] = picker.files; picker.value = ''; if (file) importFile(file); } });
  const share = btn('', 'share', 'ناردنی باکئەپ', shareBackup, { hidden: true });
  makeBackup().then((file) => { ready = file; share.hidden = !navigator.canShare?.({ files: [file] }); }).catch(console.error);
  const kept = h('p.hint');
  askToKeep().then((yes) => (kept.textContent = !persistent ? '' : yes ? 'مۆبایلەکە بەڵێنی داوە داتاکانت خۆی نەسڕێتەوە.' : 'بۆ پاراستنی باشتر، ئەپەکە بخە سەر شاشەی مۆبایلەکە.'));

  return [
    pageHead('ڕێکخستن'),
    !persistent && h('p.banner.bad', null, 'ئەم وێبگەڕە ڕێگە نادات داتا هەڵبگیرێت. لەوانەیە لە دۆخی نهێنیدا بیت؛ ئەوەی دەینووسیت دوای داخستن نامێنێت.'),
    embedded && h('p.banner', null, 'ئەمە تەنها بۆ تاقیکردنەوەیە: شتی گرنگ لێرە مەنووسە. باکئەپ، دابەزاندن لەسەر شاشە و کارکردن بێ ئینتەرنێت تەنها لە لینکی ڕاستەقینەی ئەپەکەدا کار دەکەن.'),
    h('section.block', null, h('h2', null, 'باکئەپی داتاکان'),
      h('p', { class: backupDue() ? 'warn' : '' }, isKey(lastBackup) ? `دوا باکئەپ: ${dateText(lastBackup, { year: true })} (${relativeDay(lastBackup)})` : 'هێشتا هیچ باکئەپێکت وەرنەگرتووە.'),
      h('div.stack', null, !embedded && btn('primary', 'download', 'وەرگرتنی باکئەپ', download), share,
        picker, h('label.btn', { for: 'backup-file' }, icon('upload', 20), h('span', null, 'گەڕاندنەوە لە فایلی باکئەپ'))),
      kept),
    !installed && !embedded && h('section.block', null, h('h2', null, 'لەسەر شاشەی مۆبایل'), h('p', null, 'وەک ئەپێکی ئاسایی دادەبەزێت و بێ ئینتەرنێتیش کار دەکات.'), btn('wide', 'phone', 'دابەزاندن', install)),
    h('section.block', null, h('h2', null, 'قەبارەی کوپەکەت'),
      segmented('قەبارەی کوپ', CUP_SIZES.map((n) => ({ id: n, label: `${ku(n)} مل` })), cupMl, (n) => setSetting('cupMl', n)),
      h('p.hint', null, 'کوپی پێوانی ئاسایی ٢٤٠ میلیلیترە. کوپەکەت بە ئاو پڕ بکە و بیپێوە ئەگەر دڵنیا نیت.')),
    h('section.block', null, h('h2', null, 'ڕێنمایی'), HELP.map(([q, a]) => h('details', null, h('summary', null, q), h('p', null, a)))),
    h('section.block', null, h('h2', null, 'پاککردنەوە'), h('div.stack', null,
      state.recipes.some((r) => r.sample) && btn('', 'trash', 'سڕینەوەی خواردنە نموونەییەکان', async () => {
        const samples = state.recipes.filter((r) => r.sample);
        if (!(await confirmSheet('سڕینەوەی نموونەکان', `${ku(samples.length)} خواردنی نموونەیی دەسڕێنەوە. ئەوانەی خۆت تۆمارت کردوون یان دەستکاریت کردوون دەمێننەوە.`, 'بیانسڕەوە'))) return;
        state.recipes = state.recipes.filter((r) => !r.sample);
        await save('recipes');
        refresh();
      }),
      btn('danger', 'trash', 'سڕینەوەی هەموو داتاکان', async () => {
        if (!(await confirmSheet('سڕینەوەی هەموو شتێک', 'خواردنەکان، لیستەکان، یادخەرەوە و تێبینییەکانت هەموویان دەسڕێنەوە و ناگەڕێنەوە، مەگەر باکئەپت هەبێت.', 'هەمووی بسڕەوە'))) return;
        await eraseAll();
        replaceWith('recipes');
        toast('هەموو داتاکان سڕانەوە');
      }))),
    h('p.about', null, `ماڵی خاتوون، وەشانی ${ku(VERSION)}`),
  ];
}
