// بەشە هاوبەشەکانی لاپەڕەکان.
import { art } from '../art.js';
import { addToShopping, buyAmount, recipeNeeds } from '../logic.js';
import { back, go } from '../nav.js';
import { save, state } from '../store.js';
import { btn, checkRow, emptyState, h, icon, iconBtn, sheet, toast } from '../ui.js';
import { ku, matches } from '../util.js';

/** سەری تابەکان: پارچەیەکی پەمەیی بە لێواری دانتێلاوە. */
export const tabHead = (title, { sub, actions = [], below } = {}) =>
  h('header.tab-head', null,
    h('div.tab-head-row', null, h('div', null, h('h1', null, title), sub && h('p', null, sub)), h('div.head-actions', null, actions)),
    below);

/** سەری لاپەڕەی ناوەوە: گەڕانەوە، ناونیشان، کردارەکان. */
export const pageHead = (title, { actions = [], fallback, onback } = {}) =>
  h('header.page-head', null, iconBtn('back', 'گەڕانەوە', onback ?? (() => back(fallback))), h('h1', null, title), h('div.head-actions', null, actions));

export const subTabs = (options, current) =>
  h('nav.sub-tabs', null, options.map((o) =>
    h('a', { href: `#${o.id}`, 'aria-current': o.id === current ? 'page' : null, onclick: (e) => { e.preventDefault(); if (o.id !== current) location.replace(`#${o.id}`); } }, o.label, o.count ? h('span.count', null, ku(o.count)) : null)));

export const recipeById = (id) => state.recipes.find((r) => r.id === id) ?? null;

export const recipePicture = (recipe) =>
  h('div.picture', { 'data-cat': recipe.category }, recipe.thumb ? h('img', { src: recipe.thumb, alt: '', loading: 'lazy' }) : art(recipe.category));

/** پێداویستییەکان پیشان دەدات؛ ئەوەی لە ماڵدا هەیە چێک نەکراوە. */
export function needsSheet(title, needs) {
  if (!needs.length) return toast('هیچ پێکهاتەیەک نییە');
  const chosen = needs.map((n) => !n.have);
  sheet(title, (close) => {
    const add = btn('primary.wide', 'cart', '', () => {
      const items = needs.filter((_, i) => chosen[i]);
      state.shopping = addToShopping(state.shopping, items);
      save('shopping');
      close();
      toast(`${ku(items.length)} شت چووە لیستی بازاڕ`, { label: 'بینینی لیست', run: () => go('shop') });
    });
    const label = h('span');
    add.append(label);
    const update = () => {
      const n = chosen.filter(Boolean).length;
      label.textContent = n ? `زیادکردنی ${ku(n)} شت بۆ لیستی بازاڕ` : 'هیچ دیاری نەکراوە';
      add.disabled = !n;
    };
    update();
    return [
      h('p.hint', null, 'تەنها ئەوانە دیاری بکە کە لە ماڵەوە نیتە.'),
      h('ul.plain-list.needs', null, needs.map((n, i) => {
        const amount = buyAmount(n);
        const note = n.stock === 'ok' ? 'لە ماڵدا هەیە' : n.stock === 'low' ? 'کەمە' : n.stock === 'out' ? 'نەماوە' : '';
        return h('li', null, checkRow(chosen[i], (on) => { chosen[i] = on; update(); },
          h('span.grow', null, n.name, note && h('small', { class: `stock ${n.stock}` }, note)), h('span.amount', null, amount)));
      })),
      add,
    ];
  });
}

export const recipeToShopping = (recipe, factor) => needsSheet(`پێداویستی «${recipe.name}»`, recipeNeeds(recipe, factor, state.pantry));

/** هەڵبژاردنی خواردنێک لە دەفتەرەکە، یان نووسینی ناوێکی ئازاد. */
export function pickRecipe(title, onpick, { freeText = false, extra } = {}) {
  sheet(title, (close) => {
    const pick = (value) => { close(); onpick(value); };
    const list = h('ul.plain-list.pick-list');
    const input = h('input', {
      type: 'search', placeholder: freeText ? 'بگەڕێ یان ناوێک بنووسە' : 'بگەڕێ', 'aria-label': 'گەڕان', enterkeyhint: 'done',
      oninput: () => draw(),
      onkeydown: (e) => { if (e.key === 'Enter' && freeText && input.value.trim()) pick({ text: input.value.trim() }); },
    });
    const draw = () => {
      const query = input.value.trim();
      const found = state.recipes.filter((r) => matches(query, r.name));
      list.replaceChildren(
        ...(freeText && query ? [h('li', null, h('button.pick', { type: 'button', onclick: () => pick({ text: query }) }, icon('plus'), h('span', null, `تەنها بنووسە: ${query}`)))] : []),
        ...found.map((r) => h('li', null, h('button.pick', { type: 'button', onclick: () => pick({ recipe: r }) }, recipePicture(r), h('span', null, r.name)))),
      );
      if (!found.length && !(freeText && query)) list.append(h('li.hint', null, 'هیچ خواردنێک نەدۆزرایەوە'));
    };
    draw();
    return [extra?.(close), h('div.search', null, icon('search', 20), input), list];
  });
}

export const missing = (title, fallback) =>
  emptyState(art('other'), title, 'لەوانەیە سڕابێتەوە.', btn('primary', 'back', 'گەڕانەوە', () => back(fallback)));
