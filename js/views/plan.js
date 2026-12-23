// پلانی هەفتانەی خواردن: ٧ ڕۆژ × بەیانی، نیوەڕۆ، ئێوارە.
import { SLOTS, recipeNeeds } from '../logic.js';
import { go, refresh } from '../nav.js';
import { save, state } from '../store.js';
import { btn, confirmSheet, h, icon, iconBtn, menuSheet, segmented, sheet, stepper, toast } from '../ui.js';
import { addDays, dateText, dayName, ku, todayKey, uid, weekStart } from '../util.js';
import { needsSheet, pickRecipe, recipeById, recipePicture, tabHead } from './common.js';
import { setFactor } from './recipe.js';

const view = { week: '', opened: new Set() };
const FITS = { b: ['dough', 'sweet', 'other'], l: ['daily', 'guest', 'salad'], d: ['daily', 'salad', 'dough', 'guest'] };
const mealName = (m) => recipeById(m.recipeId)?.name ?? m.text;

function addMeal(key, slot, meal) {
  const day = (state.plan[key] ??= {});
  (day[slot] ??= []).push({ id: uid(), recipeId: '', text: '', servings: null, ...meal });
  save('plan');
}
function dropMeal(key, slot, meal) {
  const day = state.plan[key];
  day[slot] = day[slot].filter((m) => m !== meal);
  if (!day[slot].length) delete day[slot];
  if (!Object.keys(day).length) delete state.plan[key];
  save('plan');
}

/* ---------- «ئەمڕۆ چی لێ بنێم؟» ---------- */

function suggestions(key, slot) {
  const recent = new Set();
  for (let i = -6; i <= 6; i++) for (const meals of Object.values(state.plan[addDays(key, i)] ?? {})) for (const m of meals) recent.add(m.recipeId);
  const fits = state.recipes.filter((r) => FITS[slot].includes(r.category));
  const fresh = fits.filter((r) => !recent.has(r.id));
  const list = fresh.length ? fresh : fits.length ? fits : [...state.recipes];
  // تێکەڵکردنێکی دادپەروەرانە
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function suggestSheet(key, slot = '') {
  const hour = new Date().getHours();
  slot ||= hour < 10 ? 'b' : hour < 15 ? 'l' : 'd';
  let list = suggestions(key, slot);
  if (!list.length) return toast('سەرەتا چەند خواردنێک لە دەفتەرەکەدا تۆمار بکە');
  let at = 0;
  sheet(key === todayKey() ? 'ئەمڕۆ چی لێ بنێم؟' : `${dayName(key)} چی لێ بنێم؟`, (close) => {
    const box = h('div.suggestion');
    const draw = () => {
      const r = list[at % list.length];
      const stock = recipeNeeds(r, 1, state.pantry);
      const have = stock.filter((n) => n.have).length;
      box.replaceChildren(recipePicture(r), h('h3', null, r.name), h('p.hint', null, have > 1 ? `${ku(have)} لە ${ku(stock.length)} پێکهاتەی لە ماڵدا هەیە` : r.ingredients.slice(0, 4).map((i) => i.name).join('، ')));
    };
    draw();
    return [
      segmented('ژەم', SLOTS, slot, (id) => { slot = id; list = suggestions(key, slot); at = 0; draw(); }),
      box,
      h('div.row-actions', null,
        btn('primary', 'check', 'هەر ئەمە', () => { const r = list[at % list.length]; addMeal(key, slot, { recipeId: r.id, servings: r.servings }); close(); refresh(); toast(`«${r.name}» چووە پلانەکەوە`); }),
        btn('', 'dice', 'یەکێکی تر', () => { at++; draw(); })),
    ];
  });
}

/* ---------- لە لاپەڕەی خواردنەوە بۆ پلان ---------- */

export function addToPlanSheet(recipe, factor) {
  const today = todayKey();
  let key = today;
  let slot = 'l';
  sheet(`«${recipe.name}» بۆ کەی؟`, (close) => {
    const days = h('select', { onchange: () => (key = days.value) }, Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((k) => h('option', { value: k }, `${k === today ? 'ئەمڕۆ، ' : ''}${dayName(k)} ${dateText(k)}`)));
    return [
      h('label.field', null, h('span.field-label', null, 'ڕۆژ'), days),
      segmented('ژەم', SLOTS, slot, (id) => (slot = id)),
      btn('primary.wide', 'check', 'زیادکردن', () => {
        addMeal(key, slot, { recipeId: recipe.id, servings: recipe.servings && Math.max(1, Math.round(recipe.servings * factor)) });
        close();
        toast('چووە پلانی هەفتەوە', { label: 'بینین', run: () => { view.week = weekStart(key); go('plan'); } });
      }),
    ];
  });
}

/* ---------- خشتەکە ---------- */

function mealMenu(key, slot, meal) {
  const recipe = recipeById(meal.recipeId);
  const remove = { icon: 'trash', label: 'لابردن لە پلان', danger: true, run: () => { dropMeal(key, slot, meal); refresh(); } };
  if (!recipe) return menuSheet(meal.text || 'خواردنی سڕاوە', [remove]);
  sheet(recipe.name, (close) => [
    recipe.servings && h('div.field', null, h('span.field-label', null, 'بۆ چەند کەس؟'), stepper('ژمارەی کەسەکان', meal.servings ?? recipe.servings, (n) => { meal.servings = n; save('plan'); }, { unit: 'کەس' })),
    h('div.row-actions', null,
      btn('primary', 'book', 'کردنەوەی ڕەچەتە', () => {
        if (recipe.servings && meal.servings) setFactor(recipe, meal.servings / recipe.servings);
        close();
        go('recipe', recipe.id);
      }),
      btn('danger', 'trash', 'لابردن', () => { close(); remove.run(); })),
  ]);
}

const pickFor = (key, slot) => {
  const label = SLOTS.find((s) => s.id === slot).label;
  pickRecipe(`${label}ی ${dayName(key)}`, ({ recipe, text }) => {
    addMeal(key, slot, recipe ? { recipeId: recipe.id, servings: recipe.servings } : { text });
    refresh();
  }, { freeText: true, extra: (close) => btn('wide', 'dice', 'پێشنیارم بۆ بکە', () => { close(); suggestSheet(key, slot); }) });
};

function weekNeeds(days) {
  const needs = [];
  for (const key of days) {
    for (const { id } of SLOTS) {
      for (const meal of state.plan[key]?.[id] ?? []) {
        const r = recipeById(meal.recipeId);
        if (r) needs.push(...recipeNeeds(r, r.servings && meal.servings ? meal.servings / r.servings : 1, state.pantry));
      }
    }
  }
  return needs;
}

export function planView() {
  const today = todayKey();
  const thisWeek = weekStart(today);
  view.week ||= thisWeek;
  const days = Array.from({ length: 7 }, (_, i) => addDays(view.week, i));
  const move = (n) => () => { view.week = addDays(view.week, 7 * n); refresh(); };
  const filled = days.some((k) => state.plan[k]);
  const last = days.map((k) => addDays(k, -7));

  return [
    tabHead('خواردنی هەفتە', {
      actions: [filled && iconBtn('cart', 'پێداویستی هەفتەکە بۆ بازاڕ', () => {
        const ahead = days.filter((k) => k >= today);
        const needs = weekNeeds(ahead.length ? ahead : days);
        needs.length ? needsSheet('پێداویستی ئەم هەفتەیە', needs) : toast('لەم هەفتەیەدا هیچ خواردنێکی دەفتەرەکە نەماوە');
      }), iconBtn('more', 'زیاتر', () => menuSheet('پلانی هەفتە', [
        last.some((k) => state.plan[k]) && { icon: 'copy', label: 'کۆپیکردنی هەفتەی پێشوو بۆ ئەم هەفتەیە', run: () => {
          days.forEach((k, i) => { for (const [slot, meals] of Object.entries(state.plan[last[i]] ?? {})) if (!state.plan[k]?.[slot]) meals.forEach((m) => addMeal(k, slot, { recipeId: m.recipeId, text: m.text, servings: m.servings })); });
          refresh();
          toast('کۆپی کرا');
        } },
        { icon: 'trash', label: 'بەتاڵکردنی ئەم هەفتەیە', danger: true, run: async () => {
          if (!filled || !(await confirmSheet('بەتاڵکردنی هەفتە', 'هەموو ژەمەکانی ئەم هەفتەیە لادەبرێن. خواردنەکانی دەفتەرەکەت وەک خۆیان دەمێننەوە.', 'بەتاڵی بکە'))) return;
          days.forEach((k) => delete state.plan[k]);
          save('plan');
          refresh();
        } },
      ]))],
      below: h('div.week-nav', null, iconBtn('prev', 'هەفتەی پێشوو', move(-1)),
        h('button', { type: 'button', onclick: () => { view.week = thisWeek; refresh(); } }, view.week === thisWeek ? 'ئەم هەفتەیە' : `${dateText(days[0])} تا ${dateText(days[6])}`),
        iconBtn('next', 'هەفتەی داهاتوو', move(1))),
    }),
    h('div.days', null, days.map((key) => key < today && view.week === thisWeek && !view.opened.has(key)
      ? h('button.past-day', { type: 'button', onclick: () => { view.opened.add(key); refresh(); } }, h('strong', null, dayName(key)), h('span', null, SLOTS.flatMap((s) => (state.plan[key]?.[s.id] ?? []).map(mealName)).join('، ') || 'هیچ'))
      : h('section.day', { class: key === today ? 'is-today' : '' },
        h('header', null, h('h2', null, dayName(key)), h('span', null, key === today ? 'ئەمڕۆ' : dateText(key))),
        SLOTS.map((slot) => h('div.slot', null, h('span.slot-name', null, slot.label),
          h('div.meals', null,
            (state.plan[key]?.[slot.id] ?? []).map((m) => h('button.meal', { type: 'button', class: recipeById(m.recipeId) ? '' : 'free', onclick: () => mealMenu(key, slot.id, m) }, mealName(m) || 'خواردنی سڕاوە')),
            h('button.add-meal', { type: 'button', 'aria-label': `زیادکردن بۆ ${slot.label}ی ${dayName(key)}`, onclick: () => pickFor(key, slot.id) }, icon('plus', 18)))))))),
  ];
}
