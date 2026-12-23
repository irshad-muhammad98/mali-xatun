// دۆخی چێشتخانە: پێکهاتەکان بە نووسینی گەورە و نیشانەی ✓، و شاشە کە ناکوژێتەوە.
import { back } from '../nav.js';
import { save, state } from '../store.js';
import { btn, checkRow, h, icon, iconBtn, toast } from '../ui.js';
import { amountText, scaleIngredient } from '../units.js';
import { fmt, ku, minutesText } from '../util.js';
import { canStayAwake, stayAwake } from '../wakelock.js';
import { timerSheet } from '../timers.js';
import { missing, recipeById } from './common.js';
import { factorOf, showGrams } from './recipe.js';

const STALE = 12 * 3600e3;

export function cookView(id) {
  const recipe = recipeById(id);
  if (!recipe) return missing('ئەم خواردنە نەدۆزرایەوە');

  let session = state.cook[id];
  if (!session || Date.now() - session.at > STALE) session = { factor: 1, done: [], steps: [], at: Date.now() };
  session.factor = factorOf(recipe);
  state.cook[id] = session;
  save('cook');
  const { factor } = session;

  const status = h('p.awake', { role: 'status' });
  stayAwake((on) => {
    status.className = `awake ${on ? 'on' : ''}`;
    status.replaceChildren(icon('sun', 18), on ? 'شاشەکە ناکوژێتەوە'
      : canStayAwake ? 'شاشەکە لەوانەیە بکوژێتەوە (پاتری کەمە؟)' : 'ئەم مۆبایلە ڕێگە نادات؛ کاتی کوژانەوەی شاشە لە ڕێکخستنی مۆبایلەکە زیاد بکە');
  });

  const count = h('strong');
  const bar = h('span');
  const finish = h('div.cook-finish');
  const total = recipe.ingredients.length;
  const toggle = (list, key, on) => {
    const next = new Set(session[list]);
    on ? next.add(key) : next.delete(key);
    session[list] = [...next];
    session.at = Date.now();
    save('cook');
    navigator.vibrate?.(15);
    paint();
  };
  const paint = () => {
    const n = recipe.ingredients.filter((i) => session.done.includes(i.id)).length;
    count.textContent = n === total && total ? 'هەموو پێکهاتەکان تێکران' : `${ku(n)} لە ${ku(total)}`;
    bar.style.inlineSize = `${total ? (n / total) * 100 : 0}%`;
    finish.classList.toggle('ready', n === total);
  };
  finish.append(btn('primary.wide', 'check', 'تەواو بوو', () => {
    delete state.cook[id];
    save('cook');
    back();
    toast('دەستت خۆش بێت، نۆشی گیان!');
  }));
  paint();

  const minutes = [recipe.cookMin && { minutes: recipe.cookMin, label: `لێنان: ${minutesText(recipe.cookMin)}` }, { minutes: 10, label: '١٠ خولەک' }, { minutes: 60, label: '١ کاتژمێر' }].filter(Boolean);

  return h('div.cook', null,
    h('header.cook-head', null, iconBtn('x', 'داخستن', () => back()),
      h('div', null, h('h1', null, recipe.name), h('p', null, [recipe.servings && `بۆ ${fmt(recipe.servings * factor, 0)} کەس`, factor !== 1 && `${fmt(factor)} ئەوەندە`].filter(Boolean).join(' · '))),
      btn('small', 'timer', 'کاتژمێر', () => timerSheet(recipe.name, minutes))),
    status,
    h('div.cook-progress', null, count, h('div.bar', null, bar)),
    h('ul.plain-list.cook-list', null, recipe.ingredients.map((ing) => {
      const s = scaleIngredient(ing, factor, { grams: showGrams() });
      return h('li', null, checkRow(session.done.includes(ing.id), (on) => toggle('done', ing.id, on), h('span.grow', null, ing.name), h('span.amount', null, amountText(s.qty, s.unit))));
    })),
    recipe.steps.length > 0 && [h('h2', null, 'هەنگاوەکان'), h('ol.plain-list.cook-list.cook-steps', null, recipe.steps.map((step, i) =>
      h('li', null, checkRow(session.steps.includes(i), (on) => toggle('steps', i, on), h('span', null, h('b', null, `${ku(i + 1)}. `), step)))))],
    (recipe.notes || recipe.ovenTemp) && h('p.cook-note', null, recipe.ovenTemp && h('b', null, `فڕن ${ku(recipe.ovenTemp)}°، ${minutesText(recipe.cookMin)}. `), recipe.notes),
    finish);
}
