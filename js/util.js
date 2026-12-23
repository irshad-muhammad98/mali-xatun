// ئامرازە گشتییەکان: ژمارە، بەروار، گەڕان. هیچ DOM ـێکی تێدا نییە، بۆیە بە تاقیکردنەوە دەپشکنرێت.

const ARABIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

/** ژمارەی لاتینی دەکات بە ژمارەی کوردی: 12 → ١٢ */
export const ku = (value) => String(value).replace(/[0-9]/g, (d) => ARABIC[d]);

/** ژمارەی کوردی/فارسی دەکات بە لاتینی: ١٢ → 12 */
export const latin = (value) =>
  String(value ?? '')
    .replace(/[٠-٩]/g, (d) => ARABIC.indexOf(d))
    .replace(/[۰-۹]/g, (d) => PERSIAN.indexOf(d));

/** ژمارە بە کەمترین خانەی پێویست دوای خاڵ. */
export function fmt(value, digits = 2) {
  if (value == null || !Number.isFinite(value)) return '';
  return ku(String(Number(value.toFixed(digits))));
}

export const uid = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
};

/* ---------- گەڕان ---------- */

/** یەکخستنی پیتەکان بۆ گەڕان و بەراورد: «رۆن» و «ڕۆن»، «برنج» و «برنج ». */
export const norm = (text) =>
  latin(text)
    .toLowerCase()
    .replace(/ه\u200c/g, 'ە')
    .replace(/[\u064B-\u065F\u0670\u0640\u200b-\u200f\u2066-\u2069]/g, '')
    .replace(/[يىێ]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ھ]/g, 'ه')
    .replace(/ة/g, 'ە')
    .replace(/ه(?=\s|$)/g, 'ە')
    .replace(/ڕ/g, 'ر')
    .replace(/ڵ/g, 'ل')
    .replace(/ۆ/g, 'و')
    .replace(/وو/g, 'و')
    .replace(/\s+/g, ' ')
    .trim();

/** هەموو وشەکانی گەڕانەکە دەبێت لە دەقەکەدا هەبن. */
export function matches(query, ...texts) {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const hay = norm(texts.join(' '));
  return words.every((w) => hay.includes(w));
}

/* ---------- خوێندنەوەی بڕ ---------- */

const GLYPHS = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8 };
const WORDS = [
  ['دوو سێیەک', 2 / 3],
  ['سێ چارەک', 3 / 4],
  ['سێیەک', 1 / 3],
  ['چارەکێک', 1 / 4],
  ['چارەک', 1 / 4],
  ['نیوە', 1 / 2],
  ['نیو', 1 / 2],
  ['یەک', 1],
  ['دوو', 2],
  ['سێ', 3],
  ['چوار', 4],
  ['پێنج', 5],
  ['شەش', 6],
  ['حەوت', 7],
  ['هەشت', 8],
  ['نۆ', 9],
  ['دە', 10],
];

function decimal(text) {
  // «1,500» هەزارە، بەڵام «1,5» یەک و نیوە.
  const plain = text.replace(/٬/g, '').replace(/^([1-9]\d{0,2}),(\d{3})$/, '$1$2');
  return Number(plain.replace(/[,،٫]/, '.'));
}

function readOne(text) {
  let m = /^(\d+)\s*\/\s*(\d+)/.exec(text);
  if (m && Number(m[2])) return [Number(m[1]) / Number(m[2]), text.slice(m[0].length)];
  m = /^\d[\d٬]*(?:[.,،٫]\d+)?/.exec(text);
  if (m) return [decimal(m[0]), text.slice(m[0].length)];
  if (GLYPHS[text[0]]) return [GLYPHS[text[0]], text.slice(1)];
  for (const [word, value] of WORDS) {
    if (text.startsWith(word) && !/^\p{L}/u.test(text.slice(word.length))) return [value, text.slice(word.length)];
  }
  return null;
}

/**
 * بڕی سەرەتای دەقێک دەخوێنێتەوە و ئەوەی دەمێنێتەوە دەگەڕێنێتەوە.
 * «٢.٥»، «٢,٥»، «1/2»، «1 1/2»، «٢½»، «٢ و نیو»، «سێ چارەک» هەموویان دەناسێت.
 */
export function readQty(input) {
  const text = latin(input).trim();
  const first = readOne(text);
  if (!first) return null;
  let [value, rest] = first;
  const join = /^\s*و\s+/.exec(rest);
  const tail = join ? rest.slice(join[0].length) : rest.trimStart();
  const second = Number.isInteger(value) ? readOne(tail) : null;
  if (second && second[0] > 0 && second[0] < 1) {
    value += second[0];
    rest = second[1];
  }
  return { value, rest: rest.trim() };
}

/** دەقی خانەیەکی ژمارە دەکات بە ژمارە؛ ئەگەر ژمارە نەبێت null. */
export function parseNumber(input) {
  const read = readQty(input);
  return read && read.rest === '' && Number.isFinite(read.value) ? read.value : null;
}

/* ---------- بەروار (هەمیشە بە کاتی ناوخۆ) ---------- */

export const DAY_NAMES = ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە'];
export const MONTH_NAMES = [
  'کانوونی دووەم', 'شوبات', 'ئازار', 'نیسان', 'ئایار', 'حوزەیران',
  'تەممووز', 'ئاب', 'ئەیلوول', 'تشرینی یەکەم', 'تشرینی دووەم', 'کانوونی یەکەم',
];

const two = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const isKey = (key) => /^\d{4}-\d{2}-\d{2}$/.test(key ?? '') && toKey(fromKey(key)) === key;
export const todayKey = () => toKey(new Date());
export const addDays = (key, n) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
export const daysBetween = (a, b) => {
  const [x, y] = [fromKey(a), fromKey(b)];
  return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 864e5);
};
/** هەفتە لە شەممەوە دەست پێ دەکات. */
export const weekStart = (key) => addDays(key, -((fromKey(key).getDay() + 1) % 7));
/** مانگ زیاد دەکات؛ ٣١ی مانگ لە مانگی کورتدا دەبێتە دوا ڕۆژی مانگەکە. */
export function addMonths(key, n) {
  const d = fromKey(key);
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0);
  last.setDate(Math.min(d.getDate(), last.getDate()));
  return toKey(last);
}

export const dayName = (key) => DAY_NAMES[fromKey(key).getDay()];
export function dateText(key, { year = false } = {}) {
  const d = fromKey(key);
  return `${ku(d.getDate())}ی ${MONTH_NAMES[d.getMonth()]}${year ? `ی ${ku(d.getFullYear())}` : ''}`;
}
/** «ئەمڕۆ»، «سبەی»، «٣ ڕۆژی تر»، «٢ ڕۆژ لەمەوبەر». */
export function relativeDay(key, today = todayKey()) {
  const n = daysBetween(today, key);
  if (n === 0) return 'ئەمڕۆ';
  if (n === 1) return 'سبەی';
  if (n === -1) return 'دوێنێ';
  return n > 0 ? `${ku(n)} ڕۆژی تر` : `${ku(-n)} ڕۆژ لەمەوبەر`;
}

export function timeText(hhmm) {
  if (!/^\d{2}:\d{2}$/.test(hhmm ?? '')) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const part = h < 4 ? 'شەو' : h < 12 ? 'بەیانی' : h < 15 ? 'نیوەڕۆ' : h < 19 ? 'ئێوارە' : 'شەو';
  return `${ku(h % 12 || 12)}:${ku(two(m))}ی ${part}`;
}

export function minutesText(min) {
  if (!min) return '';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return [h && `${ku(h)} کاتژمێر`, m && `${ku(m)} خولەک`].filter(Boolean).join(' و ');
}

/** کورتکراوە بۆ کارتەکان: «٧٨ خولەک»، «٣ کاتژمێر» */
export const shortMinutes = (min) => (min <= 90 ? `${ku(min)} خولەک` : `${fmt(Math.round(min / 30) / 2, 1)} کاتژمێر`);

/** 125 چرکە → ٢:٠٥ */
export const clockText = (sec) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  return ku(`${h ? `${h}:` : ''}${h ? two(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${two(s % 60)}`);
};
