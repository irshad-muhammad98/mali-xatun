import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, addMonths, daysBetween, fromKey, ku, matches, minutesText, parseNumber, relativeDay, timeText, weekStart } from '../js/util.js';
import {
  amountText, convert, factorFromIngredient, factorFromServings, findFood, fractionText,
  mainIngredient, parseIngredient, scaleIngredient, setCupSize,
} from '../js/units.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test('ژمارە بە هەموو شێوەیەک دەخوێنرێتەوە', () => {
  for (const [text, value] of [
    ['٢.٥', 2.5], ['2,5', 2.5], ['٢٫٥', 2.5], ['٢،٥', 2.5], ['۲.۵', 2.5], ['1/2', 0.5], ['١ ١/٢', 1.5], ['2½', 2.5],
    ['٢ و نیو', 2.5], ['نیو', 0.5], ['سێ چارەک', 0.75], ['١ و چارەک', 1.25], ['1,500', 1500], ['0,125', 0.125], [' ١٠ ', 10],
  ]) near(parseNumber(text), value);
  for (const bad of ['', 'ئارد', '٢ کیلۆ', '-1', '1/0/2']) assert.equal(parseNumber(bad), null, bad);
});

const kulicha = {
  servings: 4,
  mainId: 'f',
  ingredients: [
    { id: 'e', name: 'هێلکە', qty: 3, unit: 'pc' },
    { id: 'f', name: 'ئارد', qty: 1, unit: 'kg' },
    { id: 's', name: 'شەکر', qty: 2, unit: 'cup' },
    { id: 'o', name: 'ڕۆن', qty: 400, unit: 'g' },
    { id: 'b', name: 'بیکینگ پاودەر', qty: 2, unit: 'tsp' },
    { id: 'k', name: 'خوێ', qty: null, unit: 'need' },
  ],
};
const texts = (factor) => kulicha.ingredients.map((i) => { const s = scaleIngredient(i, factor); return amountText(s.qty, s.unit); });

test('١ کیلۆ ئارد → ٢.٥ کیلۆ هەموو پێکهاتەکان بە هەمان ڕێژە دەگۆڕێت', () => {
  const main = mainIngredient(kulicha);
  assert.equal(main.id, 'f');
  const factor = factorFromIngredient(main, 2.5);
  near(factor, 2.5);
  assert.deepEqual(texts(factor), ['٧ و نیو دانە', '٢.٥ کیلۆ', '٥ کوپ', '١ کیلۆ', '٥ کەوچکی چا', 'بەپێی پێویست']);
});

test('بنەما دەکرێت بە یەکەیەکی تر بنووسرێت', () => {
  near(factorFromIngredient(kulicha.ingredients[1], 500, 'g'), 0.5);
  near(factorFromIngredient(kulicha.ingredients[1], 8, 'cup'), 1); // ٨ کوپ ئارد = ١٠٠٠ گرام
  assert.equal(factorFromIngredient(kulicha.ingredients[0], 5, 'g'), null);
  assert.equal(factorFromIngredient(kulicha.ingredients[1], 0), null);
});

test('٤ کەس → ١٠ میوان', () => {
  near(factorFromServings(4, 10), 2.5);
  assert.equal(factorFromServings(0, 10), null);
});

test('نیوەی ڕەچەتە', () => {
  assert.deepEqual(texts(0.5), ['١ و نیو دانە', '٥٠٠ گرام', '١ کوپ', '٢٠٠ گرام', '١ کەوچکی چا', 'بەپێی پێویست']);
});

test('یەکەی گونجاو هەڵدەبژێردرێت', () => {
  const t = (qty, unit, f) => { const s = scaleIngredient({ name: 'x', qty, unit }, f); return amountText(s.qty, s.unit); };
  assert.equal(t(1, 'tsp', 3), '١ کەوچکی چێشت');
  assert.equal(t(2, 'tbsp', 4), 'نیو کوپ');
  assert.equal(t(1, 'cup', 1 / 8), '٢ کەوچکی چێشت');
  assert.equal(t(1, 'tbsp', 1 / 3), '١ کەوچکی چا');
  assert.equal(t(750, 'ml', 2), '١.٥ لیتر');
  assert.equal(t(1, 'l', 0.33), '٣٣٠ میلیلیتر');
  assert.equal(t(3, 'tsp', 1), '٣ کەوچکی چا', 'لە بڕی خۆیدا وەک نووسراوە دەمێنێتەوە');
});

test('هیچ گۆڕینی یەکەیەک بڕەکە ناگۆڕێت', () => {
  for (const unit of ['kg', 'g', 'l', 'ml', 'cup', 'tbsp', 'tsp', 'glass']) {
    for (const f of [0.1, 0.25, 0.5, 0.8, 1.5, 2, 2.5, 3, 7, 12]) {
      const s = scaleIngredient({ name: 'x', qty: 1, unit }, f);
      near(convert(s.qty, s.unit, unit), f);
    }
  }
});

test('کەرتەکان بە وشە', () => {
  assert.equal(fractionText(2.5), '٢ و نیو');
  assert.equal(fractionText(0.75), 'سێ چارەک');
  assert.equal(fractionText(1 / 3), 'سێیەک');
  assert.equal(fractionText(2.99), '٣');
  assert.equal(fractionText(0.1), '٠.١');
});

test('گۆڕینی کوپ و کەوچک بۆ گرام', () => {
  near(convert(1, 'cup', 'g', findFood('ئاردی سپی')), 125);
  near(convert(1, 'cup', 'ml'), 240);
  near(convert(1, 'tbsp', 'tsp'), 3);
  near(convert(400, 'g', 'cup', findFood('شەکر')), 2);
  assert.equal(convert(1, 'cup', 'g'), null, 'بێ ناسینی پێکهاتە ناکرێت');
  assert.equal(convert(1, 'pc', 'g', findFood('شەکر')), null);
  setCupSize(200);
  near(convert(1, 'cup', 'ml'), 200);
  setCupSize(240);
});

test('پێکهاتەکان بە هەڵە ناناسرێنەوە', () => {
  assert.equal(findFood('هێلکە'), null);
  assert.equal(findFood('خوێن'), null);
  assert.equal(findFood('کەرەوز'), null);
  assert.equal(findFood('شەکری هاڕاو').id, 'icing');
  assert.equal(findFood('ئاردی برنج').id, 'riceflour');
  assert.equal(findFood('ڕۆنی زەیتوون').id, 'oil');
  assert.equal(findFood('رۆن').id, 'oil');
  assert.equal(findFood('دۆشاوی تەماتە').id, 'tomatopaste');
  assert.equal(findFood('شیری شلەتێن').id, 'milk');
});

test('خوێندنەوەی دێڕی پێکهاتە', () => {
  const p = (s) => { const r = parseIngredient(s); return [r.name, r.qty, r.unit]; };
  assert.deepEqual(p('١ کیلۆ ئارد'), ['ئارد', 1, 'kg']);
  assert.deepEqual(p('- نیو کیلۆ گۆشتی قیمە'), ['گۆشتی قیمە', 0.5, 'kg']);
  assert.deepEqual(p('٢ و نیو کوپ شەکر'), ['شەکر', 2.5, 'cup']);
  assert.deepEqual(p('500گرام کەرە'), ['کەرە', 500, 'g']);
  assert.deepEqual(p('٣ هێلکە'), ['هێلکە', 3, 'pc']);
  assert.deepEqual(p('١ کەوچکی چا بیکینگ پاودەر'), ['بیکینگ پاودەر', 1, 'tsp']);
  assert.deepEqual(p('2 كەوچک رۆن'), ['رۆن', 2, 'tbsp']);
  assert.deepEqual(p('ئارد: ١ کیلۆ'), ['ئارد', 1, 'kg']);
  assert.deepEqual(p('تەماتە ٢ کیلۆ'), ['تەماتە', 2, 'kg']);
  assert.deepEqual(p('کەمێک خوێ'), ['خوێ', null, 'need']);
  assert.deepEqual(p('بەهارات'), ['بەهارات', null, 'need']);
  assert.deepEqual(p('دوو سەموون'), ['سەموون', 2, 'pc']);
  assert.deepEqual(p('دەنکە هەنار'), ['دەنکە هەنار', null, 'need']);
  assert.equal(parseIngredient('  '), null);
});

test('بەروار', () => {
  assert.equal(weekStart('2026-12-23'), '2026-12-19'); // شەممە
  assert.equal(fromKey(weekStart('2026-12-19')).getDay(), 6);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2026-12-15', 1), '2027-01-15');
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.equal(relativeDay('2026-12-24', '2026-12-23'), 'سبەی');
  assert.equal(relativeDay('2026-12-20', '2026-12-23'), '٣ ڕۆژ لەمەوبەر');
  assert.equal(timeText('09:05'), '٩:٠٥ی بەیانی');
  assert.equal(minutesText(90), '١ کاتژمێر و ٣٠ خولەک');
  assert.equal(ku(2026), '٢٠٢٦');
});

test('گەڕان پیتە جیاوازەکان یەک دەخات', () => {
  assert.ok(matches('رون', 'ڕۆن'));
  assert.ok(matches('كليچه', 'کلێچه'));
  assert.ok(matches('مریشک برنج', 'بریانی', 'برنج، مریشک'));
  assert.ok(!matches('ماسی', 'بریانی'));
});
