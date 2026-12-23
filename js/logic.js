// یاسای بازاڕ، مەخزەن، یادخەرەوە، ڕۆتین و باکئەپ. هیچ DOM ـێکی تێدا نییە.
import { addDays, addMonths, daysBetween, fmt, fromKey, isKey, ku, norm, dateText, toKey, uid, weekStart } from './util.js';
import { UNITS, amountText, convert, findFood, isScalable, scaleIngredient, tidy } from './units.js';

/* ================= جۆرەکان ================= */

export const CATEGORIES = [
  { id: 'daily', label: 'خواردنی ڕۆژانە' },
  { id: 'sweet', label: 'شیرینی' },
  { id: 'dough', label: 'هەویرکاری' },
  { id: 'guest', label: 'خواردنی میوانی' },
  { id: 'salad', label: 'زەڵاتە' },
  { id: 'other', label: 'هیتر' },
];
export const categoryLabel = (id) => (CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.at(-1)).label;

export const SLOTS = [
  { id: 'b', label: 'بەیانی' },
  { id: 'l', label: 'نیوەڕۆ' },
  { id: 'd', label: 'ئێوارە' },
];

/* ================= لیستی بازاڕ ================= */

export const AISLES = [
  { id: 'fresh', label: 'سەوزە و میوە', icon: '🥬' },
  { id: 'meat', label: 'گۆشت و مریشک', icon: '🥩' },
  { id: 'dairy', label: 'شیرەمەنی و هێلکە', icon: '🥛' },
  { id: 'dry', label: 'وشکەمەنی', icon: '🌾' },
  { id: 'spice', label: 'بەهارات و چێشتخانە', icon: '🧂' },
  { id: 'sweet', label: 'شیرینی و خواردنەوە', icon: '🍯' },
  { id: 'clean', label: 'پاککەرەوە', icon: '🧼' },
  { id: 'other', label: 'هیتر', icon: '🛍️' },
];

const AISLE_WORDS = {
  fresh: 'تەماتە خەیار پیاز پەتاتە سیر باینجان کولەکە گێزەر کاهوو مەعدەنووس کەرەوز شوێت پیازەتەڕ تەرەپیاز نەعنا ڕێحانە بیبەر فلفل کەلەم قەرنابیت سپێناخ سڵق بامیە لیمۆ سێو پرتەقاڵ مۆز ترێ هەنار شووتی گندۆرە قەیسی خۆخ هەرمێ توو کیوی لالەنگی تۆلەکە کەنگر ڕێواس قارچک گەڵامێو سەوزە میوە زەنجەفیل گەنمەشامی ئاوی_لیمۆ',
  meat: 'گۆشت قیمە مریشک ماسی جگەر باسترمە سۆسیس قەل گۆشتی کەباب سجوق',
  dairy: 'شیر ماست پەنیر کەرە قەیماغ کرێم هێلکە دۆ ڕۆنی_خۆماڵی لۆر سەرتوێژ',
  dry: 'ئارد برنج ساوەر بورغل نیسک نۆک فاسۆلیا لۆبیا ماش مەعکەرۆنی شەعریە سمید نیشاستە نان سەموون شەکر خەمیرە ڕۆن زەیت گوێز بادەم فستق مێوژ کونجی خورما نارگیل شۆفان بیکینگ ڤانێلا بەزالیا بەزەلیا جەلاتین',
  spice: 'خوێ بەهارات بیبەری_ڕەش بیبەری_سوور دارچین هێل کەمون زەردەچەوە سماق زەعفەران دۆشاوی_تەماتە مەعجون سرکە گوڵاو خەردەل مایۆنێز کەچەپ قەرەنفل کاری پاپریکا',
  sweet: 'هەنگوین دۆشاو چوکلێت چکلێت کاکاو چا قاوە شەربەت ئاوی_میوە پێپسی کۆلا بسکیت مرەبا ئاو',
  clean: 'سابوون شامپۆ تایت کلۆر کلۆرێکس دەستماڵ کلینێکس ئیسفەنج زاهی فەیری دیتۆڵ پاککەرەوە حەفازە حەفازات مەعجوونی_ددان',
};
const AISLE_INDEX = Object.entries(AISLE_WORDS)
  .flatMap(([id, words]) => words.split(' ').map((w) => ({ id, words: norm(w.replace(/_/g, ' ')).split(' ') })))
  .sort((a, b) => b.words.length - a.words.length || b.words[0].length - a.words[0].length);
const ENDINGS = ['', 'ی', 'ەکە', 'یەکە'];

/** لە ناوی شتەکەوە بەشی بازاڕ دەدۆزێتەوە. ناوی درێژتر پێش دەکەوێت: «دۆشاوی تەماتە» سەوزە نییە. */
export function guessAisle(name) {
  const tokens = norm(name).split(' ');
  let best = null;
  for (const { id, words } of AISLE_INDEX) {
    for (let i = 0; i + words.length <= tokens.length; i++) {
      if (words.every((w, j) => ENDINGS.some((e) => tokens[i + j] === w + e))) {
        if (!best || words.length > best.len || (words.length === best.len && i < best.at)) best = { id, at: i, len: words.length };
        break;
      }
    }
  }
  return best?.id ?? 'other';
}

/** کۆکردنەوەی دوو بڕ؛ ئەگەر یەکەکانیان کۆ نەکرێنەوە null. */
export function addAmounts(a, b, name) {
  if (a.qty == null) return { qty: b.qty, unit: b.unit };
  if (b.qty == null) return { qty: a.qty, unit: a.unit };
  const more = convert(b.qty, b.unit, a.unit, findFood(name));
  return more == null ? null : tidy(a.qty + more, a.unit);
}

export function newShoppingItem({ name, qty = null, unit = 'need', from = '' }) {
  return { id: uid(), name: name.trim(), qty, unit, aisle: guessAisle(name), done: false, from };
}

/** شتەکان دەخاتە لیستەکەوە؛ ئەگەر هەمان شت هەبوو بڕەکان کۆ دەکاتەوە. لیستێکی نوێ دەگەڕێنێتەوە. */
export function addToShopping(list, items) {
  const next = list.map((i) => ({ ...i }));
  for (const item of items) {
    if (!item.name?.trim()) continue;
    const key = norm(item.name);
    let placed = false;
    for (const old of next) {
      if (old.done || norm(old.name) !== key) continue;
      const sum = addAmounts(old, item, item.name);
      if (!sum) continue;
      Object.assign(old, sum);
      if (item.from && !old.from.split('، ').includes(item.from)) old.from = [old.from, item.from].filter(Boolean).join('، ');
      placed = true;
      break;
    }
    if (!placed) next.push(newShoppingItem(item));
  }
  return next;
}

/** «هێلکە بۆ ڕووکەش» لە بازاڕدا هەر «هێلکە» یە. */
const shopName = (name) => name.replace(/\s+بۆ\s.+$|\s*\(.*\)\s*$/u, '').trim() || name;

/** پێکهاتەکانی خواردنێک بە بڕی گۆڕدراو، بۆ لیستی بازاڕ. have = پێشتر لە ماڵدا هەیە. */
export function recipeNeeds(recipe, factor, pantry) {
  return recipe.ingredients
    .filter((i) => i.name.trim())
    .map((ing) => {
      const name = shopName(ing.name);
      const scaled = scaleIngredient(ing, factor);
      const stock = findInPantry(pantry, name);
      const water = /^ئاوی?( شلەتین| گەرم| سارد| کولاو)?$/.test(norm(name));
      return { name, qty: scaled.qty, unit: scaled.unit, from: recipe.name, stock: stock?.level ?? null, have: water || stock?.level === 'ok' };
    });
}

export const findInPantry = (pantry, name) => pantry.find((p) => norm(p.name) === norm(name)) ?? null;

export const groupByAisle = (items) =>
  AISLES.map((aisle) => ({ aisle, items: items.filter((i) => (i.aisle || 'other') === aisle.id) })).filter((g) => g.items.length);

/** بڕی کڕین: شتی ژمێردراو بەرەو سەرەوە تەواو دەکرێت، چونکە نیو هێلکە ناکڕدرێت. */
export const buyAmount = ({ qty, unit }) => (qty == null ? '' : amountText(UNITS[unit].kind === 'count' ? Math.ceil(qty - 0.01) : qty, unit));

const itemLine = (item) => {
  const amount = buyAmount(item);
  return amount ? `${item.name}: ${amount}` : item.name;
};

/** نامەیەکی ڕێکوپێک بۆ واتسئاپ یان تێلیگرام. */
export function shoppingMessage(items, { bold = false, today = toKey(new Date()) } = {}) {
  const b = (t) => (bold ? `*${t}*` : t);
  const open = items.filter((i) => !i.done);
  const blocks = groupByAisle(open).map(({ aisle, items: list }) =>
    [`${aisle.icon} ${b(aisle.label)}`, ...list.map((i) => `▫️ ${itemLine(i)}`)].join('\n'));
  return [`🛒 ${b('لیستی بازاڕ')} (${dateText(today)})`, ...blocks, `کۆی گشتی: ${ku(open.length)} شت`].join('\n\n');
}

export const whatsappLink = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
/** تێلیگرام «url» ی دەوێت و لە پێش «text» دایدەنێت، بۆیە دێڕی یەکەم لەوێدا دەنێرین. */
export function telegramLink(text) {
  const [first, ...rest] = text.split('\n');
  return `https://t.me/share/url?url=${encodeURIComponent(first)}&text=${encodeURIComponent(rest.join('\n').trim())}`;
}

export function recipeMessage(recipe, factor = 1, { bold = false } = {}) {
  const b = (t) => (bold ? `*${t}*` : t);
  const servings = recipe.servings ? ` (بۆ ${fmt(recipe.servings * factor, 0)} کەس)` : '';
  const lines = [`🍲 ${b(recipe.name)}${servings}`, '', b('پێکهاتەکان:')];
  for (const ing of recipe.ingredients) {
    const s = scaleIngredient(ing, factor);
    lines.push(`▫️ ${isScalable(ing) ? `${amountText(s.qty, s.unit)} ${ing.name}` : `${ing.name} (${UNITS.need.label})`}`);
  }
  if (recipe.steps.length) lines.push('', b('شێوازی ئامادەکردن:'), ...recipe.steps.map((s, i) => `${ku(i + 1)}. ${s}`));
  const oven = [recipe.ovenTemp && `فڕن ${ku(recipe.ovenTemp)}°`, recipe.cookMin && `${ku(recipe.cookMin)} خولەک`].filter(Boolean).join('، ');
  if (oven) lines.push('', `⏱️ ${oven}`);
  if (recipe.notes) lines.push('', `📝 ${recipe.notes}`);
  return lines.join('\n');
}

/* ================= مەخزەن ================= */

export const LEVELS = [
  { id: 'ok', label: 'هەیە' },
  { id: 'low', label: 'کەمە' },
  { id: 'out', label: 'نەماوە' },
];
export const PLACES = [
  { id: 'pantry', label: 'مەخزەن' },
  { id: 'fridge', label: 'سەلاجە' },
  { id: 'freezer', label: 'بەفرگر' },
];
const PLACE_OF = { fresh: 'fridge', dairy: 'fridge', meat: 'freezer' };
export const guessPlace = (name) => PLACE_OF[guessAisle(name)] ?? 'pantry';

/** ئەو شتانەی تا ٧ ڕۆژی تر بەسەر دەچن (یان بەسەرچوون) و هێشتا ماون. */
export const expiring = (pantry, today) => pantry.filter((p) => p.expires && p.level !== 'out' && daysBetween(today, p.expires) <= 7);

/** دوای بازاڕکردن: کڕدراوەکان لە مەخزەندا دەبنە «هەیە». */
export function stockUp(pantry, bought) {
  const next = pantry.map((p) => ({ ...p }));
  for (const item of bought) {
    const old = findInPantry(next, item.name);
    if (old) old.level = 'ok';
    else next.push({ id: uid(), name: item.name, level: 'ok', place: guessPlace(item.name), expires: '' });
  }
  return next;
}

/* ================= ڕۆتینی پاککردنەوە ================= */

export const PERIODS = [
  { id: 'day', label: 'ڕۆژانە' },
  { id: 'week', label: 'هەفتانە' },
  { id: 'month', label: 'مانگانە' },
];
/** کلیلی ماوەی ئێستا؛ کە ماوەکە دەگۆڕێت چێکەکان خۆیان خاڵی دەبنەوە. */
export function periodKey(period, today) {
  if (period === 'day') return today;
  if (period === 'week') return weekStart(today);
  return today.slice(0, 7);
}
export const isChoreDone = (chore, today) => chore.doneIn === periodKey(chore.period, today);

/* ================= یادخەرەوە ================= */

export const REMINDER_TYPES = [
  { id: 'vaccine', label: 'کوتان', icon: 'syringe' },
  { id: 'doctor', label: 'دکتۆر', icon: 'stethoscope' },
  { id: 'medicine', label: 'دەرمان', icon: 'pill' },
  { id: 'family', label: 'بۆنەی خێزانی', icon: 'cake' },
  { id: 'other', label: 'هیتر', icon: 'bell' },
];
export const REPEATS = [
  { id: '', label: 'تەنها یەک جار' },
  { id: 'day', label: 'هەموو ڕۆژێک' },
  { id: 'week', label: 'هەموو هەفتەیەک' },
  { id: 'month', label: 'هەموو مانگێک' },
  { id: 'year', label: 'هەموو ساڵێک' },
];

const occurrence = (r, k) =>
  r.repeat === 'day' ? addDays(r.date, k) : r.repeat === 'week' ? addDays(r.date, 7 * k) : addMonths(r.date, r.repeat === 'year' ? 12 * k : k);

/** بەرواری داهاتووی یادخەرەوەیەک، یان null ئەگەر تەواو بووبێت. */
export function dueDate(r, today) {
  if (!r.repeat) return r.doneOn ? null : r.date;
  // دوا جاری ⩽ ئەمڕۆ بدۆزەوە؛ ئەگەر ئەنجام درابوو، جاری دواتر.
  let k = 0;
  if (r.date < today) {
    const days = daysBetween(r.date, today);
    k = Math.max(0, r.repeat === 'day' ? days : r.repeat === 'week' ? Math.floor(days / 7) : Math.floor(days / (r.repeat === 'year' ? 366 : 31)) - 1);
    while (occurrence(r, k + 1) <= today) k++;
  }
  while (r.doneOn && occurrence(r, k) <= r.doneOn) k++;
  return occurrence(r, k);
}

export function sortedReminders(reminders, today) {
  return reminders
    .map((r) => ({ r, due: dueDate(r, today) }))
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || (a.r.time || '99').localeCompare(b.r.time || '99'));
}
export const dueNow = (reminders, today) => sortedReminders(reminders, today).filter((x) => x.due && x.due <= today);

/* ---------- ڕۆژژمێری مۆبایل ---------- */

const RRULE = { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' };
const stamp = (key) => key.replaceAll('-', '');
const icsText = (t) => t.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** هیچ دێڕێک لە ٧٥ بایت زیاتر نەبێت (یاسای iCalendar)، بێ ئەوەی پیتێک بشکێت. */
function fold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      size = 0;
    }
    cur += ch;
    size += n;
  }
  return [...out, cur].join('\r\n ');
}

function endTime(key, time) {
  const [h, m] = time.split(':').map(Number);
  const d = fromKey(key);
  d.setHours(h, m + 30);
  const t = (n) => String(n).padStart(2, '0');
  return `${stamp(toKey(d))}T${t(d.getHours())}${t(d.getMinutes())}00`;
}

export function reminderToICS(r, date, now = new Date()) {
  const type = REMINDER_TYPES.find((t) => t.id === r.type)?.label ?? '';
  const title = [r.title, r.person].filter(Boolean).join(' - ');
  const alarm = (trigger) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, `TRIGGER:${trigger}`, 'END:VALARM'];
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mali Xatun//KU', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${r.id}@mali-xatun`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    ...(r.time
      ? [`DTSTART:${stamp(date)}T${r.time.replace(':', '')}00`, `DTEND:${endTime(date, r.time)}`]
      : [`DTSTART;VALUE=DATE:${stamp(date)}`, `DTEND;VALUE=DATE:${stamp(addDays(date, 1))}`]),
    ...(r.repeat ? [`RRULE:FREQ=${RRULE[r.repeat]}`] : []),
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText([type, r.note].filter(Boolean).join('\n'))}`,
    ...alarm(r.time ? 'PT0M' : 'PT9H'),
    ...(r.repeat === 'day' ? [] : alarm(r.time ? '-P1D' : '-PT15H')),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}

export function googleCalendarLink(r, date) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: [r.title, r.person].filter(Boolean).join(' - '),
    dates: r.time ? `${stamp(date)}T${r.time.replace(':', '')}00/${endTime(date, r.time)}` : `${stamp(date)}/${stamp(addDays(date, 1))}`,
    details: r.note || '',
  });
  if (r.repeat) params.set('recur', `RRULE:FREQ=${RRULE[r.repeat]}`);
  return `https://calendar.google.com/calendar/render?${params}`;
}

/* ================= باکئەپ ================= */

export const BACKUP_APP = 'mali-xatun';
export const BACKUP_VERSION = 1;

const str = (v, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' ? String(v) : '');
const num = (v, max = 1e6) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? v : null);
const id = (v) => (typeof v === 'string' && /^[A-Za-z0-9]{1,40}$/.test(v) ? v : uid());
const oneOf = (v, list, fallback) => (list.some((x) => x.id === v) ? v : fallback);
const date = (v) => (isKey(v) ? v : '');
const time = (v) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '');
const list = (v, f) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').map(f) : []);
const image = (v) => (typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '');
const unit = (v, qty) => (UNITS[v] ? v : qty == null ? 'need' : 'pc');

const CLEAN = {
  recipes: (r) => ({
    id: id(r.id), name: str(r.name, 200) || 'بێ ناو', category: oneOf(r.category, CATEGORIES, 'other'),
    servings: num(r.servings, 1000), prepMin: num(r.prepMin, 5000), cookMin: num(r.cookMin, 5000), ovenTemp: num(r.ovenTemp, 600),
    ingredients: list(r.ingredients, (i) => ({ id: id(i.id), name: str(i.name, 200), qty: num(i.qty), unit: unit(i.unit, num(i.qty)) })),
    mainId: str(r.mainId, 40), steps: Array.isArray(r.steps) ? r.steps.map((s) => str(s)).filter(Boolean) : [],
    notes: str(r.notes), thumb: image(r.thumb), photo: r.photo === true, fav: r.fav === true, sample: r.sample === true, updatedAt: num(r.updatedAt, 1e15) ?? 0,
  }),
  shopping: (i) => ({ id: id(i.id), name: str(i.name, 200), qty: num(i.qty), unit: unit(i.unit, num(i.qty)), aisle: oneOf(i.aisle, AISLES, 'other'), done: i.done === true, from: str(i.from, 500) }),
  pantry: (p) => ({ id: id(p.id), name: str(p.name, 200), level: oneOf(p.level, LEVELS, 'ok'), place: oneOf(p.place, PLACES, 'pantry'), expires: date(p.expires) }),
  chores: (c) => ({ id: id(c.id), text: str(c.text, 300), period: oneOf(c.period, PERIODS, 'day'), doneIn: str(c.doneIn, 10) }),
  events: (e) => ({
    id: id(e.id), name: str(e.name, 200) || 'بۆنە', date: date(e.date), guests: num(e.guests, 10000),
    menu: Array.isArray(e.menu) ? e.menu.map((m) => str(m, 40)).filter(Boolean) : [],
    items: list(e.items, (i) => ({ id: id(i.id), text: str(i.text, 300), done: i.done === true })),
  }),
  reminders: (r) => ({
    id: id(r.id), title: str(r.title, 200), type: oneOf(r.type, REMINDER_TYPES, 'other'), person: str(r.person, 100), date: date(r.date) || toKey(new Date()),
    time: time(r.time), repeat: oneOf(r.repeat, REPEATS, ''), note: str(r.note, 1000), doneOn: date(r.doneOn),
  }),
  notes: (n) => ({ id: id(n.id), title: str(n.title, 200), body: str(n.body, 50000), pinned: n.pinned === true, updatedAt: num(n.updatedAt, 1e15) ?? 0 }),
  goals: (g) => ({ id: id(g.id), text: str(g.text, 500), done: g.done === true }),
};

const cleanPlan = (plan) => {
  const out = {};
  for (const [key, day] of Object.entries(plan && typeof plan === 'object' ? plan : {})) {
    if (!isKey(key) || !day || typeof day !== 'object') continue;
    const slots = {};
    for (const { id: slot } of SLOTS) {
      const items = list(day[slot], (m) => ({ id: id(m.id), recipeId: str(m.recipeId, 40), text: str(m.text, 200), servings: num(m.servings, 1000) })).filter((m) => m.recipeId || m.text);
      if (items.length) slots[slot] = items;
    }
    if (Object.keys(slots).length) out[key] = slots;
  }
  return out;
};

export const COLLECTIONS = Object.keys(CLEAN);

/** هەر داتایەک لە دەرەوە بێت، تەنها ئەوەی ناسراوە و دروستە وەردەگیرێت. */
export function cleanData(data) {
  const out = {};
  for (const key of COLLECTIONS) out[key] = list(data?.[key], CLEAN[key]);
  out.plan = cleanPlan(data?.plan);
  return out;
}

export function readBackup(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('ئەم فایلە فایلی باکئەپ نییە یان تێکچووە.');
  }
  if (raw?.app !== BACKUP_APP || !raw.data) throw new Error('ئەم فایلە باکئەپی «ماڵی خاتوون» نییە.');
  if (raw.version > BACKUP_VERSION) throw new Error('ئەم باکئەپە لە وەشانێکی نوێترەوە هاتووە. سەرەتا ئەپەکە نوێ بکەرەوە.');
  const photos = {};
  for (const [key, value] of Object.entries(raw.photos ?? {})) if (/^[A-Za-z0-9]{1,40}$/.test(key) && image(value)) photos[key] = value;
  return { data: cleanData(raw.data), photos, exportedAt: str(raw.exportedAt, 40), cupMl: raw.data.settings?.cupMl };
}

/** تێکەڵکردن: هیچ شتێکی ئێستا ناسڕێتەوە؛ ئەگەر هەمان شت لە هەردووکیاندا بوو، نوێترەکە دەمێنێتەوە. */
export function mergeData(mine, theirs) {
  const out = {};
  const taken = [];
  for (const key of COLLECTIONS) {
    const byId = new Map(mine[key].map((x) => [x.id, x]));
    for (const item of theirs[key]) {
      const old = byId.get(item.id);
      if (!old || (item.updatedAt ?? 0) > (old.updatedAt ?? 0)) {
        byId.set(item.id, item);
        if (key === 'recipes') taken.push(item.id);
      }
    }
    out[key] = [...byId.values()];
  }
  out.plan = { ...theirs.plan };
  for (const [key, day] of Object.entries(mine.plan)) out.plan[key] = { ...out.plan[key], ...day };
  return { data: out, takenRecipes: taken };
}
