// لیستی بازاڕ، و چاودێری مەخزەن و سەلاجە.
import { art } from '../art.js';
import { AISLES, LEVELS, PLACES, addToShopping, buyAmount, expiring, groupByAisle, guessPlace, findInPantry, shoppingMessage, stockUp, telegramLink, whatsappLink } from '../logic.js';
import { go, refresh } from '../nav.js';
import { PANTRY_BASICS } from '../seed.js';
import { save, state } from '../store.js';
import { btn, checkRow, copyText, emptyState, field, h, icon, iconBtn, linkBtn, menuSheet, numberInput, readNumber, segmented, sheet, toast, unitSelect } from '../ui.js';
import { parseIngredient } from '../units.js';
import { dateText, daysBetween, fmt, ku, norm, todayKey, uid } from '../util.js';
import { subTabs, tabHead } from './common.js';

const tabs = (current) =>
  subTabs([{ id: 'shop', label: 'لیستی بازاڕ', count: state.shopping.filter((i) => !i.done).length }, { id: 'pantry', label: 'مەخزەن و سەلاجە', count: new Set([...state.pantry.filter((p) => p.level !== 'ok'), ...expiring(state.pantry, todayKey())]).size }], current);

const quickAdd = (placeholder, onadd) => {
  const input = h('input', { type: 'text', placeholder, 'aria-label': placeholder, autocomplete: 'off', enterkeyhint: 'done', id: 'quick-add' });
  return h('form.quick-add', { onsubmit: (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return input.focus();
    onadd(text);
    document.getElementById('quick-add')?.focus();
  } }, input, h('button.icon-btn.solid', { type: 'submit', 'aria-label': 'زیادکردن' }, icon('plus')));
};

/* ================= لیستی بازاڕ ================= */

function editItem(item) {
  sheet('دەستکاری', (close) => {
    const name = h('input', { type: 'text', value: item.name });
    const qty = numberInput({ value: fmt(item.qty, 3), placeholder: 'بێ بڕ' });
    const unit = unitSelect(item.unit === 'need' ? 'kg' : item.unit);
    const aisle = h('select', null, AISLES.map((a) => h('option', { value: a.id, selected: a.id === item.aisle }, a.label)));
    return [
      field('ناو', name), h('div.field-grid', null, field('بڕ', qty), field('یەکە', unit)), field('بەشی بازاڕ', aisle),
      item.from && h('p.hint', null, `بۆ: ${item.from}`),
      h('div.row-actions', null,
        btn('primary', 'check', 'هەڵگرتن', () => {
          const { value, bad } = readNumber(qty);
          if (bad || !name.value.trim()) return;
          Object.assign(item, { name: name.value.trim(), qty: value, unit: value == null ? 'need' : unit.value === 'need' ? 'pc' : unit.value, aisle: aisle.value });
          save('shopping');
          close();
          refresh();
        }),
        btn('danger', 'trash', 'سڕینەوە', () => {
          const before = state.shopping;
          state.shopping = before.filter((i) => i !== item);
          save('shopping');
          close();
          refresh();
          toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.shopping = before; save('shopping'); refresh(); } });
        })),
    ];
  });
}

function clearBought() {
  const bought = state.shopping.filter((i) => i.done);
  const finish = (stock) => {
    const before = [state.shopping, state.pantry];
    if (stock) state.pantry = stockUp(state.pantry, bought);
    state.shopping = state.shopping.filter((i) => !i.done);
    save('shopping', 'pantry');
    refresh();
    toast(stock ? 'چوونە مەخزەنەوە' : 'لابران', { label: 'گەڕاندنەوە', run: () => { [state.shopping, state.pantry] = before; save('shopping', 'pantry'); refresh(); } });
  };
  menuSheet(`${ku(bought.length)} شتی کڕدراو`, [
    { icon: 'jar', label: 'بیانخە مەخزەنەوە و لە لیستەکە لایانبە', run: () => finish(true) },
    { icon: 'trash', label: 'تەنها لە لیستەکە لایانبە', run: () => finish(false) },
  ]);
}

export function shopView() {
  const open = state.shopping.filter((i) => !i.done);
  const bought = state.shopping.filter((i) => i.done);
  const row = (item) => h('li.shop-row', null,
    checkRow(item.done, (on) => { item.done = on; save('shopping'); setTimeout(refresh, 220); }, h('span.grow', null, item.name, item.from && h('small', null, item.from)), h('span.amount', null, buyAmount(item))),
    iconBtn('edit', `دەستکاری ${item.name}`, () => editItem(item)));
  const message = (bold) => shoppingMessage(state.shopping, { bold });

  return [
    tabHead('بازاڕ', { below: tabs('shop') }),
    quickAdd('بۆ نموونە: ٢ کیلۆ تەماتە', (text) => {
      state.shopping = addToShopping(state.shopping, text.split(/[\n،]+/).map(parseIngredient).filter(Boolean));
      save('shopping');
      refresh();
    }),
    !state.shopping.length && emptyState(art('basket'), 'لیستەکە بەتاڵە', 'لێرە شتێک بنووسە، یان لەناو هەر خواردنێکدا دوگمەی «بۆ بازاڕ» دابگرە.', btn('', 'book', 'دەفتەری خواردن', () => go('recipes'))),
    groupByAisle(open).map(({ aisle, items }) => h('section.block.aisle', null, h('h2', null, aisle.label), h('ul.plain-list', null, items.map(row)))),
    !open.length && bought.length > 0 && h('p.all-done', null, 'هەموو شتەکان کڕدران.'),
    bought.length > 0 && h('section.block.bought', null, h('div.block-head', null, h('h2', null, `کڕدراوەکان (${ku(bought.length)})`), btn('small', 'jar', 'پاککردنەوە', clearBought)), h('ul.plain-list', null, bought.map(row))),
    open.length > 0 && h('div.action-bar.share-bar', null,
      linkBtn('whatsapp', 'whatsapp', 'واتسئاپ', whatsappLink(message(true))),
      linkBtn('telegram', 'telegram', 'تێلیگرام', telegramLink(message(false))),
      iconBtn('copy', 'کۆپیکردنی لیست', () => copyText(message(false)))),
  ];
}

/* ================= مەخزەن و سەلاجە ================= */

const pantryView_ = { place: '' };

function addStock(names, level = 'ok') {
  let n = 0;
  for (const name of names) {
    if (!name || findInPantry(state.pantry, name)) continue;
    state.pantry.push({ id: uid(), name, level, place: guessPlace(name), expires: '' });
    n++;
  }
  save('pantry');
  return n;
}

function editStock(item) {
  sheet(item.name, (close) => {
    const name = h('input', { type: 'text', value: item.name });
    const expires = h('input', { type: 'date', value: item.expires });
    let { place } = item;
    return [
      field('ناو', name),
      h('div.field', null, h('span.field-label', null, 'شوێن'), segmented('شوێن', PLACES, place, (id) => (place = id))),
      field('بەرواری بەسەرچوون', expires, 'ئەگەر بینووسیت، لە ٧ ڕۆژی کۆتاییدا لە لاپەڕەی یەکەمی ئەپەکە پیشانی دەدەم.'),
      h('div.row-actions', null,
        btn('primary', 'check', 'هەڵگرتن', () => {
          if (!name.value.trim()) return;
          Object.assign(item, { name: name.value.trim(), place, expires: expires.value });
          save('pantry');
          close();
          refresh();
        }),
        btn('danger', 'trash', 'سڕینەوە', () => {
          const before = state.pantry;
          state.pantry = before.filter((p) => p !== item);
          save('pantry');
          close();
          refresh();
          toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.pantry = before; save('pantry'); refresh(); } });
        })),
    ];
  });
}

export function pantryView() {
  const today = todayKey();
  const wanted = state.pantry.filter((p) => p.level !== 'ok');
  const onList = (p) => state.shopping.some((i) => !i.done && norm(i.name) === norm(p.name));
  const toBuy = wanted.filter((p) => !onList(p));
  const soon = new Set(expiring(state.pantry, today));
  const shown = state.pantry.filter((p) => !pantryView_.place || p.place === pantryView_.place)
    .sort((a, b) => Number(soon.has(b)) - Number(soon.has(a)) || LEVELS.findIndex((l) => l.id === b.level) - LEVELS.findIndex((l) => l.id === a.level) || a.name.localeCompare(b.name, 'ku'));
  const basics = PANTRY_BASICS.filter((n) => !findInPantry(state.pantry, n));

  return [
    tabHead('بازاڕ', { below: tabs('pantry') }),
    quickAdd('شتێک کە لە ماڵدا هەیە', (text) => {
      const names = text.split(/[\n،]+/).map((t) => parseIngredient(t)?.name);
      if (!addStock(names)) toast('پێشتر تۆمار کراوە');
      refresh();
    }),
    toBuy.length > 0 && h('div.pad', null, btn('primary.wide', 'cart', `${ku(toBuy.length)} شتی کەم و نەماو بخە لیستی بازاڕ`, () => {
      state.shopping = addToShopping(state.shopping, toBuy.map((p) => ({ name: p.name })));
      save('shopping');
      refresh();
      toast('چوونە لیستی بازاڕ', { label: 'بینین', run: () => go('shop') });
    })),
    state.pantry.length > 5 && h('div.pad', null, segmented('شوێن', [{ id: '', label: 'هەموو' }, ...PLACES], pantryView_.place, (id) => { pantryView_.place = id; refresh(); })),
    state.pantry.length
      ? h('section.block', null, h('ul.plain-list', null, shown.map((p) => {
        const days = p.expires ? daysBetween(today, p.expires) : null;
        return h('li.stock-row', { 'data-level': p.level },
          h('button.stock-name', { type: 'button', onclick: () => editStock(p) }, p.name,
            h('small', { class: days != null && days <= 7 ? 'warn' : '' }, days == null ? PLACES.find((x) => x.id === p.place).label : days < 0 ? 'بەسەرچووە' : days <= 7 ? `${ku(days)} ڕۆژی ماوە` : `تا ${dateText(p.expires)}`)),
          segmented(`ئاستی ${p.name}`, LEVELS, p.level, (level) => { p.level = level; save('pantry'); refresh(); }, '.levels'));
      }), !shown.length && h('li.hint', null, 'لەم شوێنەدا هیچ تۆمار نەکراوە.')))
      : emptyState(art('jar'), 'چی لە ماڵدا هەیە؟', 'شتەکانی مەخزەن و سەلاجە بنووسە. کە یەکێکیان کەم بوو، بیکە بە «کەمە» و بیخە لیستی بازاڕ.'),
    basics.length > 0 && h('section.block', null, h('h2', null, 'زیادکردنی خێرا'),
      h('div.chips', null, basics.map((n) => h('button.chip', { type: 'button', onclick: () => { addStock([n]); refresh(); } }, icon('plus', 15), n)))),
  ];
}
