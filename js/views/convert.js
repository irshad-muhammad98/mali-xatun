// گۆڕەری خێرای پێوەرەکان: کوپ و کەوچک ⇄ گرام و میلیلیتر.
import { state } from '../store.js';
import { h, numberInput, readNumber, sheet, unitSelect } from '../ui.js';
import { FOODS, UNITS, amountText, convert, findFood } from '../units.js';
import { fmt, ku } from '../util.js';
import { pageHead } from './common.js';

const MEASURES = ['cup', 'glass', 'tbsp', 'tsp', 'g', 'kg', 'ml', 'l'];

function converter({ qty = 1, unit = 'cup', name = '' } = {}) {
  let food = findFood(name) ?? (name ? null : FOODS[0]);
  if (!UNITS[unit]?.size) unit = 'cup';
  const amount = numberInput({ 'aria-label': 'بڕ', value: fmt(qty ?? 1, 2), oninput: () => draw(), onfocus: () => amount.select() });
  const from = unitSelect(unit, { onchange: () => draw() }, MEASURES);
  const what = h('select', { 'aria-label': 'پێکهاتە', onchange: () => { food = FOODS.find((f) => f.id === what.value) ?? null; draw(); } },
    h('option', { value: '' }, 'هەر شلەیەک (تەنها قەبارە)'), FOODS.map((f) => h('option', { value: f.id, selected: f === food }, f.label)));
  const out = h('ul.results', { 'aria-live': 'polite' });
  const tip = h('p.hint');
  const draw = () => {
    const { value } = readNumber(amount);
    out.replaceChildren(...MEASURES.filter((u) => u !== from.value).map((u) => {
      const result = value && convert(value, from.value, u, food);
      if (!result || result < 0.04 || ((u === 'kg' || u === 'l') && result < 1)) return null;
      return h('li', { class: u === 'g' || u === 'ml' ? 'big' : '' }, h('b', null, amountText(result, u).replace(` ${UNITS[u].label}`, '')), h('span', null, UNITS[u].label));
    }).filter(Boolean));
    tip.textContent = food
      ? `١ کوپ ${food.label} نزیکەی ${fmt(convert(1, 'cup', 'g', food), 0)} گرامە. بڕەکان نزیکەیین، چونکە پڕکردنی کوپ جیاوازە.`
      : 'بۆ گۆڕین بۆ گرام پێکهاتەکە هەڵبژێرە، چونکە کێشی کوپێک ئارد و کوپێک شەکر یەک نییە.';
  };
  draw();
  return [
    h('div.converter', null, h('label.field', null, h('span.field-label', null, 'چی دەپێویت؟'), what), h('div.converter-from', null, amount, from)),
    out, tip,
  ];
}

export const convertSheet = (preset) => sheet(preset.name ? `گۆڕینی پێوەری ${preset.name}` : 'گۆڕەری پێوەرەکان', () => converter(preset));

export function convertView() {
  return [
    pageHead('گۆڕەری پێوەرەکان'),
    h('section.block', null, converter()),
    h('section.block', null, h('h2', null, 'بنەما خێراکان'),
      h('ul.plain-list.table-list', null, [
        ['١ کەوچکی چێشت', '٣ کەوچکی چا، ١٥ میلیلیتر'],
        ['١ کەوچکی چا', '٥ میلیلیتر'],
        ['١ کوپ', `${ku(state.settings.cupMl)} میلیلیتر، ${fmt(state.settings.cupMl / 15, 1)} کەوچکی چێشت`],
        ['١ پەرداخ', '٢٠٠ میلیلیتر'],
      ].map(([a, b]) => h('li', null, h('strong', null, a), h('span', null, b)))),
      h('p.hint', null, 'قەبارەی کوپەکەی خۆت لە ', h('a', { href: '#setup' }, 'ڕێکخستنەکان'), ' دەتوانیت بگۆڕیت.')),
  ];
}
