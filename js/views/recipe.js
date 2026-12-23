// لاپەڕەی خواردنێک: ژمێرەری بڕەکان، پێکهاتەکان، شێوازی ئامادەکردن.
import { categoryLabel, recipeMessage } from '../logic.js';
import { back, go, refresh } from '../nav.js';
import { getPhoto, putPhoto, save, state } from '../store.js';
import { btn, h, icon, iconBtn, menuSheet, numberInput, readNumber, segmented, shareSheet, stepper, toast, unitSelect } from '../ui.js';
import { UNITS, UNIT_IDS, amountText, factorFromIngredient, factorFromServings, findFood, isScalable, mainIngredient, scaleIngredient } from '../units.js';
import { fmt, ku, minutesText, uid } from '../util.js';
import { art } from '../art.js';
import { missing, pageHead, recipeById, recipeToShopping } from './common.js';
import { convertSheet } from './convert.js';
import { addToPlanSheet } from './plan.js';

/** ڕێژەی هەڵبژێردراوی هەر خواردنێک؛ لە دۆخی چێشتخانەشدا هەمان ڕێژە بەکاردێت. */
const factors = new Map();
const view = { mode: 'ingredient', baseId: {}, grams: false };

export const factorOf = (recipe) => factors.get(recipe.id) ?? state.cook[recipe.id]?.factor ?? 1;
export const setFactor = (recipe, factor) => factors.set(recipe.id, factor);
export const showGrams = () => view.grams;

const unitsFor = (ing) => {
  const { kind } = UNITS[ing.unit];
  if (kind === 'count') return [ing.unit];
  const both = findFood(ing.name);
  return UNIT_IDS.filter((u) => UNITS[u].size && (both || UNITS[u].kind === kind));
};

export function ingredientList(recipe, factor, { grams = false, onpick } = {}) {
  const main = mainIngredient(recipe);
  return recipe.ingredients.map((ing) => {
    const s = scaleIngredient(ing, factor, { grams });
    return h('li', null, h('button.ingredient', { type: 'button', onclick: () => onpick?.(ing), disabled: !onpick || !isScalable(ing) },
      h('span.ing-name', null, ing.name, ing === main && recipe.ingredients.length > 1 && h('small.main-mark', null, 'سەرەکی')),
      h('span.leader'), h('span.amount', { class: isScalable(ing) ? '' : 'soft' }, s.converted ? '≈ ' : '', amountText(s.qty, s.unit))));
  });
}

/** کارتی ژمێرەر. onchange دوای هەر گۆڕانێکی ڕێژە بانگ دەکرێت. */
function scaler(recipe, onchange) {
  const scalable = recipe.ingredients.filter(isScalable);
  if (!scalable.length) return h('p.hint.pad', null, 'بۆ گۆڕینی بڕەکان، بڕی پێکهاتەکان لە دەستکاریدا بنووسە.');
  if (view.mode === 'servings' && !recipe.servings) view.mode = 'ingredient';

  const body = h('div.scaler-body');
  const state_ = h('p.scaler-state');
  const quick = h('div.chips.quick');
  const apply = (factor) => {
    setFactor(recipe, factor);
    paintState();
    onchange();
  };
  const paintState = () => {
    const f = factorOf(recipe);
    const same = Math.abs(f - 1) < 1e-9;
    const people = recipe.servings ? `، بۆ ${fmt(recipe.servings * f, recipe.servings * f < 3 ? 1 : 0)} کەس` : '';
    state_.replaceChildren(same ? `بڕی ڕەچەتەکە وەک خۆی${people}` : h('span', null, 'هەموو بڕەکان بوون بە ', h('b', null, f === 0.5 ? 'نیوە' : `${fmt(f, 2)} ئەوەندە`), people));
    for (const chip of quick.children) chip.setAttribute('aria-pressed', String(Math.abs(Number(chip.dataset.factor) - f) < 1e-9));
  };
  const drawBody = () => {
    if (view.mode === 'servings') {
      body.replaceChildren(h('span.scaler-label', null, 'بۆ چەند کەس؟'),
        stepper('ژمارەی کەسەکان', Math.max(1, Math.round(recipe.servings * factorOf(recipe))), (n) => apply(factorFromServings(recipe.servings, n)), { unit: 'کەس', max: 1000 }));
      return;
    }
    const base = scalable.find((i) => i.id === view.baseId[recipe.id]) ?? mainIngredient(recipe);
    const now = scaleIngredient(base, factorOf(recipe));
    const pick = h('select', { 'aria-label': 'پێکهاتەی بنەما', onchange: () => { view.baseId[recipe.id] = pick.value; drawBody(); } },
      scalable.map((i) => h('option', { value: i.id, selected: i === base }, i.name)));
    const ids = unitsFor(base);
    const unit = unitSelect(ids.includes(now.unit) ? now.unit : base.unit, { onchange: () => read() }, ids);
    const amount = numberInput({ 'aria-label': `بڕی ${base.name}`, value: fmt(now.qty, 2), oninput: () => read(), onfocus: () => amount.select() });
    const read = () => {
      const { value } = readNumber(amount);
      const factor = value && factorFromIngredient(base, value, unit.value);
      if (factor) apply(factor);
    };
    body.replaceChildren(h('span.scaler-label', null, 'ئەمجارە چەندت هەیە؟'), h('div.scaler-inputs', null, pick, amount, unit));
  };
  quick.append(...[[0.5, 'نیوە'], [1, 'وەک خۆی'], [2, '٢ ئەوەندە'], [3, '٣ ئەوەندە']].map(([f, label]) =>
    h('button.chip', { type: 'button', 'data-factor': f, onclick: () => { apply(f); drawBody(); } }, label)));
  drawBody();
  paintState();
  return h('section.scaler', { 'aria-label': 'ژمێرەری بڕەکان' },
    recipe.servings && segmented('شێوازی گۆڕین', [{ id: 'ingredient', label: 'بەپێی پێکهاتە' }, { id: 'servings', label: 'بەپێی کەس' }], view.mode, (id) => { view.mode = id; drawBody(); }),
    body, quick, state_);
}

function saveScaledCopy(recipe) {
  const factor = factorOf(recipe);
  const id = uid();
  const ids = new Map(recipe.ingredients.map((i) => [i.id, uid()]));
  const copy = {
    ...structuredClone(recipe), id, sample: false, fav: false, updatedAt: Date.now(), mainId: ids.get(recipe.mainId) ?? '',
    name: `${recipe.name} (${recipe.servings ? `${fmt(recipe.servings * factor, 0)} کەس` : `${fmt(factor)} ئەوەندە`})`,
    servings: recipe.servings && Math.max(1, Math.round(recipe.servings * factor)),
    ingredients: recipe.ingredients.map((i) => ({ ...i, id: ids.get(i.id), ...(isScalable(i) ? (({ qty, unit }) => ({ qty: Number(qty.toFixed(3)), unit }))(scaleIngredient(i, factor)) : {}) })),
  };
  state.recipes.push(copy);
  save('recipes');
  if (recipe.photo) getPhoto(recipe.id).then((full) => full && putPhoto(id, full));
  go('recipe', id);
  toast('وەک خواردنێکی نوێ هەڵگیرا');
}

async function removeRecipe(recipe) {
  const at = state.recipes.indexOf(recipe);
  const full = recipe.photo ? await getPhoto(recipe.id) : '';
  const session = state.cook[recipe.id];
  state.recipes = state.recipes.filter((r) => r !== recipe);
  delete state.cook[recipe.id];
  await save('recipes', 'cook');
  await putPhoto(recipe.id, '');
  back();
  toast(`«${recipe.name}» سڕایەوە`, {
    label: 'گەڕاندنەوە',
    run: async () => {
      state.recipes.splice(at, 0, recipe);
      if (session) state.cook[recipe.id] = session;
      if (full) await putPhoto(recipe.id, full);
      await save('recipes', 'cook');
      refresh();
    },
  });
}

export function recipeView(id) {
  const recipe = recipeById(id);
  if (!recipe) return missing('ئەم خواردنە نەدۆزرایەوە');

  const list = h('ul.plain-list.ingredients');
  const caution = h('p.hint', null, 'تێبینی: کاتی لێنان و پلەی گەرمی بە هەمان ڕێژە ناگۆڕێت. بۆ بڕی زۆر، قاپی گەورەتر یان دوو جار لێنان باشترە.');
  const draw = () => {
    list.replaceChildren(...ingredientList(recipe, factorOf(recipe), { grams: view.grams, onpick: (ing) => { const s = scaleIngredient(ing, factorOf(recipe)); convertSheet({ qty: s.qty, unit: s.unit, name: ing.name }); } }));
    caution.hidden = factorOf(recipe) < 1.75 || !recipe.cookMin;
  };
  draw();

  const picture = h('div.hero', { 'data-cat': recipe.category }, recipe.thumb ? h('img', { src: recipe.thumb, alt: recipe.name }) : art(recipe.category));
  if (recipe.photo) getPhoto(recipe.id).then((full) => { if (full) picture.querySelector('img')?.setAttribute('src', full); });

  const facts = [
    recipe.servings && ['people', `${ku(recipe.servings)} کەس`],
    recipe.prepMin && ['clock', `ئامادەکردن ${minutesText(recipe.prepMin)}`],
    recipe.cookMin && ['flame', `${recipe.ovenTemp ? 'لە فڕندا' : 'لێنان'} ${minutesText(recipe.cookMin)}`],
    recipe.ovenTemp && ['oven', `فڕن ${ku(recipe.ovenTemp)}°`],
  ].filter(Boolean);

  const star = iconBtn('star', 'دڵخواز', () => {
    recipe.fav = !recipe.fav;
    recipe.sample = false;
    star.setAttribute('aria-pressed', String(recipe.fav));
    save('recipes');
  }, { 'aria-pressed': String(recipe.fav), class: 'star' });

  const hasScoops = recipe.ingredients.some((i) => UNITS[i.unit]?.scoop && isScalable(i) && findFood(i.name));

  return [
    pageHead(recipe.name, {
      actions: [star, iconBtn('more', 'زیاتر', () => menuSheet(recipe.name, [
        { icon: 'edit', label: 'دەستکاری', run: () => go('edit', recipe.id) },
        { icon: 'share', label: 'ناردنی ڕەچەتەکە', run: () => shareSheet('ناردنی ڕەچەتە', (o) => recipeMessage(recipe, factorOf(recipe), o)) },
        { icon: 'calplus', label: 'زیادکردن بۆ پلانی هەفتە', run: () => addToPlanSheet(recipe, factorOf(recipe)) },
        factorOf(recipe) !== 1 && { icon: 'dup', label: 'هەڵگرتنی ئەم بڕانە وەک خواردنێکی نوێ', run: () => saveScaledCopy(recipe) },
        { icon: 'trash', label: 'سڕینەوە', danger: true, run: () => removeRecipe(recipe) },
      ]))],
    }),
    picture,
    h('div.pad', null, h('ul.facts', null, h('li', null, categoryLabel(recipe.category)), facts.map(([i, text]) => h('li', null, icon(i, 17), text)))),
    recipe.ingredients.length > 0 && scaler(recipe, draw),
    h('section.block', null,
      h('div.block-head', null, h('h2', null, 'پێکهاتەکان'), hasScoops && h('button.chip', { type: 'button', 'aria-pressed': String(view.grams), onclick: (e) => { view.grams = !view.grams; e.currentTarget.setAttribute('aria-pressed', String(view.grams)); draw(); } }, 'بە گرام')),
      recipe.ingredients.length ? list : h('p.hint', null, 'هیچ پێکهاتەیەک تۆمار نەکراوە.'), caution),
    recipe.steps.length > 0 && h('section.block', null, h('h2', null, 'شێوازی ئامادەکردن'), h('ol.steps', null, recipe.steps.map((s) => h('li', null, s)))),
    recipe.notes && h('section.block.note-block', null, h('h2', null, 'تێبینی'), h('p', null, recipe.notes)),
    h('div.action-bar', null,
      btn('primary', 'chef', 'دۆخی چێشتخانە', () => go('cook', recipe.id)),
      btn('', 'cart', 'بۆ بازاڕ', () => recipeToShopping(recipe, factorOf(recipe)))),
  ];
}
