// دڵی ئەپەکە: یەکەکانی پێوان، ژمێرەری ڕێژە، گۆڕینی کوپ و کەوچک بۆ گرام، و خوێندنەوەی دێڕی پێکهاتە.
import { fmt, ku, latin, norm, readQty } from './util.js';

/* ---------- یەکەکان ---------- */
// kind: mass = کێش (گرام)، vol = قەبارە (میلیلیتر)، count = ژماردن، none = بێ بڕ
export const UNITS = {
  kg: { label: 'کیلۆ', kind: 'mass', size: 1000 },
  g: { label: 'گرام', kind: 'mass', size: 1 },
  l: { label: 'لیتر', kind: 'vol', size: 1000 },
  ml: { label: 'میلیلیتر', kind: 'vol', size: 1 },
  cup: { label: 'کوپ', kind: 'vol', size: 240, scoop: true },
  glass: { label: 'پەرداخ', kind: 'vol', size: 200, scoop: true },
  tbsp: { label: 'کەوچکی چێشت', kind: 'vol', size: 15, scoop: true },
  tsp: { label: 'کەوچکی چا', kind: 'vol', size: 5, scoop: true },
  pc: { label: 'دانە', kind: 'count' },
  clove: { label: 'دەنک', kind: 'count' },
  bunch: { label: 'چەپک', kind: 'count' },
  handful: { label: 'چنگ', kind: 'count' },
  piece: { label: 'پارچە', kind: 'count' },
  pack: { label: 'پاکەت', kind: 'count' },
  can: { label: 'قوتوو', kind: 'count' },
  need: { label: 'بەپێی پێویست', kind: 'none' },
};
export const UNIT_IDS = Object.keys(UNITS);
export const CUP_SIZES = [200, 240, 250];

/** قەبارەی کوپی ماڵەوە (٢٠٠، ٢٤٠ یان ٢٥٠ میلیلیتر) لە ڕێکخستنەکانەوە دێت. */
export function setCupSize(ml) {
  UNITS.cup.size = CUP_SIZES.includes(ml) ? ml : 240;
}

/* ---------- کێشی پێکهاتەکان: گرام لە یەک کوپی ٢٤٠ میلیلیتریدا ---------- */
export const FOODS = [
  { id: 'flour', label: 'ئارد', cup: 125, words: ['ئارد', 'ئاردی گەنم', 'ئاردی سپی'] },
  { id: 'riceflour', label: 'ئاردی برنج', cup: 160, words: ['ئاردی برنج'] },
  { id: 'semolina', label: 'سمید', cup: 170, words: ['سمید', 'سیمۆلینا'] },
  { id: 'starch', label: 'نیشاستە', cup: 128, words: ['نیشاستە', 'نەشا'] },
  { id: 'sugar', label: 'شەکر', cup: 200, words: ['شەکر'] },
  { id: 'icing', label: 'شەکری هاڕاو', cup: 120, words: ['شەکری هاڕاو', 'شەکری پودرە', 'شەکرە ورد', 'پودرە شەکر'] },
  { id: 'brown', label: 'شەکری قاوەیی', cup: 215, words: ['شەکری قاوەیی', 'شەکری ئەسمەر'] },
  { id: 'salt', label: 'خوێ', cup: 290, words: ['خوێ'] },
  { id: 'cocoa', label: 'کاکاو', cup: 85, words: ['کاکاو'] },
  { id: 'baking', label: 'بیکینگ پاودەر', cup: 220, words: ['بیکینگ پاودەر', 'بیکینگ', 'بەیکینگ پاودەر'] },
  { id: 'yeast', label: 'خەمیرە', cup: 150, words: ['خەمیرە', 'هەویرترش', 'خەمیرەی وشک'] },
  { id: 'rice', label: 'برنج', cup: 190, words: ['برنج'] },
  { id: 'bulgur', label: 'ساوەر', cup: 150, words: ['ساوەر', 'بورغل', 'بڕوێش'] },
  { id: 'lentil', label: 'نیسک', cup: 192, words: ['نیسک'] },
  { id: 'chickpea', label: 'نۆک', cup: 200, words: ['نۆک'] },
  { id: 'bean', label: 'فاسۆلیا', cup: 190, words: ['فاسۆلیا', 'لۆبیا'] },
  { id: 'oil', label: 'ڕۆنی شل', cup: 218, words: ['ڕۆن', 'زەیت', 'ڕۆنی زەیتوون'] },
  { id: 'butter', label: 'کەرە', cup: 227, words: ['کەرە', 'زبدە', 'ڕۆنی خۆماڵی'] },
  { id: 'milk', label: 'شیر', cup: 245, words: ['شیر'] },
  { id: 'milkpowder', label: 'شیری وشک', cup: 120, words: ['شیری وشک', 'شیری پاودەر'] },
  { id: 'yogurt', label: 'ماست', cup: 245, words: ['ماست'] },
  { id: 'cream', label: 'قەیماغ / کرێم', cup: 238, words: ['قەیماغ', 'کرێم', 'قەیماغی شل'] },
  { id: 'cheese', label: 'پەنیری ڕەندەکراو', cup: 113, words: ['پەنیر'] },
  { id: 'honey', label: 'هەنگوین', cup: 340, words: ['هەنگوین'] },
  { id: 'molasses', label: 'دۆشاو', cup: 330, words: ['دۆشاو'] },
  { id: 'tomatopaste', label: 'دۆشاوی تەماتە', cup: 262, words: ['دۆشاوی تەماتە', 'مەعجون', 'مەعجونی تەماتە'] },
  { id: 'water', label: 'ئاو', cup: 240, words: ['ئاو', 'گوڵاو'] },
  { id: 'walnut', label: 'گوێزی وردکراو', cup: 117, words: ['گوێز'] },
  { id: 'almond', label: 'بادەم', cup: 143, words: ['بادەم', 'باوی'] },
  { id: 'pistachio', label: 'فستق', cup: 123, words: ['فستق', 'پستە'] },
  { id: 'sesame', label: 'کونجی', cup: 144, words: ['کونجی'] },
  { id: 'coconut', label: 'نارگیلی هاڕاو', cup: 85, words: ['نارگیل', 'گوێزی هیندی'] },
  { id: 'raisin', label: 'مێوژ', cup: 150, words: ['مێوژ', 'کشمیش'] },
  { id: 'oats', label: 'شۆفان', cup: 90, words: ['شۆفان'] },
  { id: 'spice', label: 'بەهاراتی هاڕاو', cup: 100, words: ['بەهارات', 'دارچین', 'هێل', 'کەمون', 'زەردەچەوە', 'بیبەری ڕەش', 'سماق'] },
];

const SUFFIXES = ['', 'ی', 'ەکە', 'یەکە'];
const FOOD_INDEX = FOODS.flatMap((food) => food.words.map((w) => ({ food, words: norm(w).split(' ') })))
  .sort((a, b) => b.words.length - a.words.length);

/** لە ناوی پێکهاتەکەوە دەزانێت چییە: «ئاردی سپی» → ئارد، بەڵام «هێلکە» → هیچ (نەک «هێل»). */
export function findFood(name) {
  const tokens = norm(name).replace(/[()،,.:؛]/g, ' ').split(' ').filter(Boolean);
  for (const { food, words } of FOOD_INDEX) {
    for (let i = 0; i + words.length <= tokens.length; i++) {
      const hit = words.every((w, j) => tokens[i + j] === w || (SUFFIXES.some((s) => tokens[i + j] === w + s)));
      if (hit) return food;
    }
  }
  return null;
}

/* ---------- گۆڕین ---------- */

/**
 * بڕێک لە یەکەیەکەوە بۆ یەکەیەکی تر. لە نێوان قەبارە و کێشدا پێویستی بە food هەیە.
 * ئەگەر نەگۆڕدرێت null دەگەڕێنێتەوە.
 */
export function convert(qty, from, to, food = null) {
  const a = UNITS[from];
  const b = UNITS[to];
  if (qty == null || !a || !b) return null;
  if (from === to) return qty;
  if (!a.size || !b.size) return null;
  const base = qty * a.size;
  if (a.kind === b.kind) return base / b.size;
  if (!food) return null;
  const gramsPerMl = food.cup / 240;
  return (a.kind === 'vol' ? base * gramsPerMl : base / gramsPerMl) / b.size;
}

/* ---------- ژمێرەری ڕێژە ---------- */

/** ڕێژە بەپێی پێکهاتەیەک: ١ کیلۆ ئارد → ٢.٥ کیلۆ = ٢.٥ جار. */
export function factorFromIngredient(ingredient, newQty, newUnit = ingredient.unit) {
  const same = convert(newQty, newUnit, ingredient.unit, findFood(ingredient.name));
  return same > 0 && ingredient.qty > 0 ? same / ingredient.qty : null;
}

/** ڕێژە بەپێی ژمارەی کەس: ٤ کەس → ١٠ کەس = ٢.٥ جار. */
export const factorFromServings = (from, to) => (from > 0 && to > 0 ? to / from : null);

/** ئایا دەکرێت ئەم پێکهاتەیە ببێتە بنەما بۆ گۆڕینی بڕەکان؟ */
export const isScalable = (ing) => ing.qty > 0 && UNITS[ing.unit]?.kind !== 'none';

/** پێکهاتەی سەرەکی: ئەوەی دیاریکراوە، یان یەکەم کە بڕی هەبێت. */
export const mainIngredient = (recipe) =>
  recipe.ingredients.find((i) => i.id === recipe.mainId && isScalable(i)) ?? recipe.ingredients.find(isScalable) ?? null;

/** بڕی پێکهاتەیەک دوای ڕێژە، بە یەکەیەکی گونجاو؛ بە داواکاری دەکرێتە گرام. */
export function scaleIngredient(ing, factor = 1, { grams = false } = {}) {
  if (!isScalable(ing)) return { qty: null, unit: ing.unit };
  const qty = ing.qty * factor;
  if (grams && UNITS[ing.unit].kind === 'vol') {
    const g = convert(qty, ing.unit, 'g', findFood(ing.name));
    if (g != null) return { ...tidy(g, 'g'), converted: true };
  }
  return factor === 1 && UNITS[ing.unit].scoop ? { qty, unit: ing.unit } : tidy(qty, ing.unit);
}

const near = (x, step) => Math.abs(x / step - Math.round(x / step)) < 0.02;

/** یەکەکە بگۆڕە بۆ ئەوەی بە ئاسانی بپێورێت: ٠.٢٥ کیلۆ → ٢٥٠ گرام، ١٥٠٠ گرام → ١.٥ کیلۆ، ٣ کەوچکی چا → ١ کەوچکی چێشت. */
export function tidy(qty, unit) {
  const { size } = UNITS[unit];
  if (unit === 'kg' || unit === 'g') return qty * size >= 1000 ? { qty: (qty * size) / 1000, unit: 'kg' } : { qty: qty * size, unit: 'g' };
  if (unit === 'l' || unit === 'ml') return qty * size >= 1000 ? { qty: (qty * size) / 1000, unit: 'l' } : { qty: qty * size, unit: 'ml' };
  const cup = UNITS.cup.size;
  if (unit === 'tsp' && qty >= 3 && near(qty / 3, 0.5)) return tidy(qty / 3, 'tbsp');
  if (unit === 'tbsp' && (qty * 15) / cup >= 0.5 && near((qty * 15) / cup, 0.25)) return { qty: (qty * 15) / cup, unit: 'cup' };
  if (unit === 'cup' && qty < 0.24) return tidy((qty * cup) / 15, 'tbsp');
  if (unit === 'tbsp' && qty < 0.95 && !near(qty, 0.5)) return { qty: qty * 3, unit: 'tsp' };
  return { qty, unit };
}

/* ---------- نووسینی بڕ ---------- */

const FRACTIONS = [
  [0, ''],
  [1 / 4, 'چارەک'],
  [1 / 3, 'سێیەک'],
  [1 / 2, 'نیو'],
  [2 / 3, 'دوو سێیەک'],
  [3 / 4, 'سێ چارەک'],
  [1, ''],
];

/** 2.5 → «٢ و نیو»، 0.75 → «سێ چارەک»؛ ئەگەر نزیک نەبێت بە خاڵ دەینووسێت. */
export function fractionText(x) {
  const whole = Math.floor(x + 1e-9);
  const part = x - whole;
  const [value, word] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - part) < Math.abs(best[0] - part) ? f : best));
  const total = whole + value;
  if (!total || Math.abs(total - x) / x > 0.04) return fmt(x, x < 1 ? 2 : 1);
  if (!word) return ku(total);
  return whole ? `${ku(whole)} و ${word}` : word;
}

export function qtyText(qty, unit) {
  if (qty == null) return '';
  const u = UNITS[unit];
  if (u?.scoop || u?.kind === 'count') return fractionText(qty);
  if (unit === 'kg' || unit === 'l') return fmt(qty, 2);
  return fmt(qty, qty >= 20 ? 0 : 1);
}

/** «٢.٥ کیلۆ»، «٢ و نیو کوپ»، «بەپێی پێویست» */
export function amountText(qty, unit) {
  const u = UNITS[unit];
  if (!u) return qty == null ? '' : fmt(qty);
  if (u.kind === 'none') return u.label;
  return qty == null ? '' : `${qtyText(qty, unit)} ${u.label}`;
}

/* ---------- خوێندنەوەی «١ کیلۆ ئارد» ---------- */

const ALIASES = [
  ['kg', 'کیلۆگرام', 'کیلۆ', 'کیلو', 'کگم', 'کغم', 'kg'],
  ['g', 'گرام', 'غرام', 'گم', 'غم', 'gm', 'g'],
  ['l', 'لیتر', 'لتر', 'l'],
  ['ml', 'میلیلیتر', 'میلی لیتر', 'ملیلیتر', 'میلی', 'مل', 'ml'],
  ['cup', 'کوپ', 'کوب', 'cup', 'cups'],
  ['glass', 'پەرداخ', 'گڵاس'],
  ['tsp', 'کەوچکی چا', 'کەوچکی چایی', 'کەوچکی بچووک', 'کەوچکە چا', 'tsp'],
  ['tbsp', 'کەوچکی چێشت', 'کەوچکی نانخواردن', 'کەوچکی نان خواردن', 'کەوچکی خواردن', 'کەوچکی نان', 'کەوچکی گەورە', 'کەوچک', 'tbsp'],
  ['pc', 'دانە'],
  ['clove', 'دەنک', 'پشک'],
  ['bunch', 'چەپک', 'دەستە', 'باقە'],
  ['handful', 'چنگ', 'مشت'],
  ['piece', 'پارچە'],
  ['pack', 'پاکەت', 'پاکێت'],
  ['can', 'قوتوو', 'قوتی'],
  ['need', 'بەپێی پێویست', 'بە پێی پێویست', 'بە حەز', 'تۆزێک', 'کەمێک'],
].flatMap(([id, ...names]) => names.map((n) => ({ id, words: norm(n).split(' ') })))
  .sort((a, b) => b.words.length - a.words.length);

function readUnit(text) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const plain = tokens.map((t) => norm(t).replace(/[.:،]$/, ''));
  for (const { id, words } of ALIASES) {
    if (words.every((w, i) => plain[i] === w)) return { unit: id, rest: tokens.slice(words.length).join(' ') };
  }
  return { unit: null, rest: tokens.join(' ') };
}

const clean = (name) => name.replace(/^[\s:،,\-–—.]+|[\s:،,\-–—]+$/g, '').trim();

/** دێڕێک دەکاتە پێکهاتە: «٢ کوپ شەکر»، «نیو کیلۆ گۆشت»، «ئارد: ١ کیلۆ»، «کەمێک خوێ»، «هێلکە». */
export function parseIngredient(line) {
  const text = line.replace(/^[\s•▪▫◦*✓☐✅🔸🔹\-–—]+/u, '').trim();
  if (!text) return null;

  const lead = readUnit(text);
  if (lead.unit === 'need' && lead.rest) return { name: clean(lead.rest), qty: null, unit: 'need' };

  const start = readQty(text);
  if (start && start.rest) {
    // «500گرام ئارد» واتە بڕ و یەکە بەیەکەوە نووسراون؛ readQty خۆی جیایان دەکاتەوە.
    const { unit, rest } = readUnit(start.rest);
    if (clean(rest)) return { name: clean(rest), qty: start.value, unit: unit && unit !== 'need' ? unit : 'pc' };
  }

  // ناو لە پێشەوە: «ئارد ١ کیلۆ»
  const at = latin(text).search(/\s[\d½¼¾⅓⅔]|:/u);
  if (at > 0) {
    const tail = readQty(text.slice(at).replace(/^[\s:]+/, ''));
    if (tail) {
      const { unit, rest } = readUnit(tail.rest);
      const extra = clean(rest);
      return { name: clean(text.slice(0, at)) + (extra ? ` ${extra}` : ''), qty: tail.value, unit: unit && unit !== 'need' ? unit : 'pc' };
    }
  }
  return { name: clean(text), qty: null, unit: 'need' };
}
