// دەفتەری خواردن: گەڕان، پۆلەکان، کارتی خواردنەکان.
import { art } from '../art.js';
import { CATEGORIES, SLOTS, categoryLabel, expiring } from '../logic.js';
import { go, refresh } from '../nav.js';
import { state } from '../store.js';
import { btn, emptyState, h, icon, iconBtn } from '../ui.js';
import { ku, matches, shortMinutes, todayKey } from '../util.js';
import { recipeById, recipePicture, tabHead } from './common.js';
import { suggestSheet } from './plan.js';
import { backupDue, installCard } from './setup.js';

const view = { query: '', category: '' };

function card(recipe) {
  const minutes = (recipe.prepMin ?? 0) + (recipe.cookMin ?? 0);
  return h('a.recipe-card', { href: `#recipe-${recipe.id}` },
    recipePicture(recipe),
    recipe.fav && h('span.fav-mark', { title: 'دڵخواز' }, icon('star', 16)),
    h('h3', null, recipe.name),
    h('p', null, [minutes && shortMinutes(minutes), recipe.servings && `${ku(recipe.servings)} کەس`].filter(Boolean).join(' · ') || categoryLabel(recipe.category)));
}

function todayStrip() {
  const day = state.plan[todayKey()] ?? {};
  const meals = SLOTS.flatMap((s) => (day[s.id] ?? []).map((m) => ({ slot: s.label, name: recipeById(m.recipeId)?.name ?? m.text, id: recipeById(m.recipeId)?.id })));
  if (!meals.length) {
    return h('button.today', { type: 'button', onclick: () => suggestSheet(todayKey()) },
      h('span.today-icon', null, icon('dice', 24)), h('span', null, h('strong', null, 'ئەمڕۆ چی لێ بنێم؟'), h('small', null, 'با خواردنێکت بۆ پێشنیار بکەم')));
  }
  return h('div.today', null, h('span.today-icon', null, icon('chef', 24)),
    h('ul.plain-list', null, meals.map((m) => h('li', null, h('small', null, m.slot), m.id ? h('a', { href: `#recipe-${m.id}` }, m.name) : h('span', null, m.name)))));
}

export function recipesView() {
  const grid = h('div.recipe-grid');
  const draw = () => {
    const list = state.recipes
      .filter((r) => (!view.category || (view.category === 'fav' ? r.fav : r.category === view.category)) && matches(view.query, r.name, categoryLabel(r.category), ...r.ingredients.map((i) => i.name)))
      .sort((a, b) => Number(b.fav) - Number(a.fav) || b.updatedAt - a.updatedAt);
    if (list.length) grid.replaceChildren(...list.map(card));
    else if (!state.recipes.length) grid.replaceChildren(emptyState(art('other'), 'دەفتەرەکەت بەتاڵە', 'یەکەم خواردنت تۆمار بکە: ناو، پێکهاتەکان و بڕەکانیان.', btn('primary', 'plus', 'خواردنی نوێ', () => go('edit', 'new'))));
    else grid.replaceChildren(emptyState(art('other'), 'هیچ نەدۆزرایەوە', view.query ? 'ناوێکی تر یان پێکهاتەیەک بنووسە.' : 'لەم پۆلەدا هێشتا هیچ خواردنێک نییە.', btn('', 'plus', 'خواردنی نوێ', () => go('edit', 'new'))));
  };
  const input = h('input', { type: 'search', value: view.query, placeholder: 'گەڕان بە ناو یان پێکهاتە', 'aria-label': 'گەڕان لە خواردنەکان', oninput: () => { view.query = input.value; draw(); } });
  const chips = h('div.chips.scroll', { role: 'group', 'aria-label': 'پۆلەکان' }, [{ id: '', label: 'هەموو' }, { id: 'fav', label: 'دڵخواز' }, ...CATEGORIES].map((c) =>
    h('button.chip', { type: 'button', 'aria-pressed': String(c.id === view.category), onclick: () => { view.category = c.id; for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.id === c.id)); draw(); }, 'data-id': c.id }, c.label)));
  draw();
  const soon = expiring(state.pantry, todayKey());
  return [
    tabHead('ماڵی خاتوون', {
      actions: [iconBtn('scale', 'گۆڕەری پێوەرەکان', () => go('convert')), h('span.dot-wrap', null, iconBtn('gear', 'ڕێکخستن و باکئەپ', () => go('setup')), backupDue() && h('span.dot', { title: 'کاتی باکئەپە' }))],
      below: h('div.search', null, icon('search', 20), input),
    }),
    installCard(refresh),
    todayStrip(),
    soon.length > 0 && h('p.banner', null, 'خەریکە بەسەر دەچن: ', h('a', { href: '#pantry' }, soon.map((p) => p.name).join('، '))),
    chips,
    grid,
    h('button.fab', { type: 'button', onclick: () => go('edit', 'new') }, icon('plus'), 'خواردنی نوێ'),
  ];
}
