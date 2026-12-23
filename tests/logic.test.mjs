import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addToShopping, buyAmount, cleanData, expiring, dueDate, dueNow, googleCalendarLink, guessAisle, isChoreDone, mergeData, periodKey, readBackup,
  recipeMessage, recipeNeeds, reminderToICS, shoppingMessage, stockUp, telegramLink, whatsappLink,
} from '../js/logic.js';

test('هەمان شت لە لیستی بازاڕدا کۆ دەکرێتەوە', () => {
  let list = addToShopping([], [{ name: 'ئارد', qty: 1, unit: 'kg', from: 'کلێچە' }]);
  list = addToShopping(list, [{ name: 'ئارد', qty: 500, unit: 'g', from: 'پیتزا' }, { name: 'هێلکە', qty: 4, unit: 'pc' }]);
  assert.equal(list.length, 2);
  assert.deepEqual([list[0].qty, list[0].unit, list[0].from], [1.5, 'kg', 'کلێچە، پیتزا']);
  list = addToShopping(list, [{ name: 'ئارد', qty: 4, unit: 'cup' }]); // ٤ کوپ ئارد = ٥٠٠ گرام
  assert.equal(list[0].qty, 2);
  list = addToShopping(list, [{ name: 'هێلکە', qty: 200, unit: 'g' }]); // کۆ ناکرێتەوە
  assert.equal(list.filter((i) => i.name === 'هێلکە').length, 2);
});

test('شتی کڕدراو تێکەڵ ناکرێتەوە و بێ بڕ بڕ وەردەگرێت', () => {
  const done = [{ id: 'a', name: 'شیر', qty: 1, unit: 'l', aisle: 'dairy', done: true, from: '' }];
  assert.equal(addToShopping(done, [{ name: 'شیر', qty: 1, unit: 'l' }]).length, 2);
  const list = addToShopping([{ ...done[0], done: false, qty: null, unit: 'need' }], [{ name: 'شیر', qty: 2, unit: 'l' }]);
  assert.deepEqual([list.length, list[0].qty, list[0].unit], [1, 2, 'l']);
});

test('بەشی بازاڕ', () => {
  const want = { تەماتە: 'fresh', 'گۆشتی قیمە': 'meat', هێلکە: 'dairy', 'ئاردی سپی': 'dry', 'دۆشاوی تەماتە': 'spice', 'ئاوی لیمۆ': 'fresh', سابوون: 'clean', 'بیبەری ڕەش': 'spice', مۆم: 'other', 'ڕۆنی خۆماڵی': 'dairy', کەرەوز: 'fresh' };
  for (const [name, aisle] of Object.entries(want)) assert.equal(guessAisle(name), aisle, name);
});

const recipe = {
  id: 'r1', name: 'شۆربا', servings: 4, cookMin: 30, ovenTemp: null, notes: '', mainId: '', steps: ['بیشۆ', 'بیکوڵێنە'],
  ingredients: [
    { id: '1', name: 'نیسک', qty: 2, unit: 'cup' }, { id: '2', name: 'ئاو', qty: 8, unit: 'cup' },
    { id: '3', name: 'پیاز', qty: 1, unit: 'pc' }, { id: '4', name: 'خوێ', qty: null, unit: 'need' },
  ],
};

test('پێداویستییەکان: ئەوەی لە ماڵدایە دیاری ناکرێت', () => {
  const pantry = [{ id: 'p', name: 'نیسک', level: 'ok' }, { id: 'q', name: 'پیاز', level: 'low' }];
  const needs = recipeNeeds(recipe, 2.5, pantry);
  assert.deepEqual(needs.map((n) => n.have), [true, true, false, false]);
  assert.deepEqual([needs[2].qty, needs[2].unit], [2.5, 'pc']);
  assert.equal(needs[2].from, 'شۆربا');
  const more = recipeNeeds({ name: 'x', ingredients: ['هێلکە بۆ ڕووکەش', 'ئاوی شلەتێن', 'ئاوی لیمۆ', 'گوڵاو'].map((name) => ({ name, qty: 1, unit: 'pc' })) }, 1, []);
  assert.deepEqual(more.map((n) => [n.name, n.have]), [['هێلکە', false], ['ئاوی شلەتێن', true], ['ئاوی لیمۆ', false], ['گوڵاو', false]]);
});

test('نامەی واتسئاپ و تێلیگرام', () => {
  const list = addToShopping([], [{ name: 'تەماتە', qty: 2, unit: 'kg' }, { name: 'شیر', qty: null, unit: 'need' }]);
  list.push({ ...list[0], id: 'x', name: 'خەیار', done: true });
  const msg = shoppingMessage(list, { bold: true, today: '2026-12-23' });
  assert.equal(msg, '🛒 *لیستی بازاڕ* (٢٣ی کانوونی یەکەم)\n\n🥬 *سەوزە و میوە*\n▫️ تەماتە: ٢ کیلۆ\n\n🥛 *شیرەمەنی و هێلکە*\n▫️ شیر\n\nکۆی گشتی: ٢ شت');
  assert.equal(decodeURIComponent(whatsappLink(msg).split('text=')[1]), msg);
  const tg = new URL(telegramLink(shoppingMessage(list, { today: '2026-12-23' })));
  assert.equal(tg.searchParams.get('url'), '🛒 لیستی بازاڕ (٢٣ی کانوونی یەکەم)');
  assert.ok(tg.searchParams.get('text').startsWith('🥬 سەوزە و میوە'));
  assert.match(recipeMessage(recipe, 2.5), /بۆ ١٠ کەس[\s\S]*▫️ ٥ کوپ نیسک[\s\S]*▫️ خوێ \(بەپێی پێویست\)/);
});

test('کڕدراوەکان دەچنە مەخزەنەوە', () => {
  const next = stockUp([{ id: 'p', name: 'برنج', level: 'out', place: 'pantry', expires: '' }], [{ name: 'برنج' }, { name: 'ماست' }]);
  assert.deepEqual(next.map((p) => [p.name, p.level, p.place]), [['برنج', 'ok', 'pantry'], ['ماست', 'ok', 'fridge']]);
});

test('بەسەرچوون', () => {
  const p = (name, expires, level = 'ok') => ({ name, expires, level });
  const pantry = [p('شیر', '2026-12-25'), p('ماست', '2026-12-20'), p('برنج', '2027-06-01'), p('پەنیر', '2026-12-24', 'out'), p('شەکر', '')];
  assert.deepEqual(expiring(pantry, '2026-12-23').map((x) => x.name), ['شیر', 'ماست']);
});

test('چێکی ڕۆتین لە سەرەتای ماوەی نوێدا خاڵی دەبێتەوە', () => {
  const week = { period: 'week', doneIn: periodKey('week', '2026-12-19') };
  assert.ok(isChoreDone(week, '2026-12-25'));
  assert.ok(!isChoreDone(week, '2026-12-26'));
  const month = { period: 'month', doneIn: '2026-12' };
  assert.ok(isChoreDone(month, '2026-12-31'));
  assert.ok(!isChoreDone(month, '2027-01-01'));
});

test('بەرواری داهاتووی یادخەرەوە', () => {
  const due = (r, today) => dueDate({ doneOn: '', repeat: '', ...r }, today);
  assert.equal(due({ date: '2026-12-01' }, '2026-12-23'), '2026-12-01', 'دواکەوتوو هەر دیارە');
  assert.equal(due({ date: '2026-12-01', doneOn: '2026-12-02' }, '2026-12-23'), null);
  assert.equal(due({ date: '2026-12-01', repeat: 'day' }, '2026-12-23'), '2026-12-23');
  assert.equal(due({ date: '2026-12-01', repeat: 'day', doneOn: '2026-12-23' }, '2026-12-23'), '2026-12-24');
  assert.equal(due({ date: '2026-12-01', repeat: 'week' }, '2026-12-23'), '2026-12-22');
  assert.equal(due({ date: '2026-12-01', repeat: 'week', doneOn: '2026-12-22' }, '2026-12-23'), '2026-12-29');
  assert.equal(due({ date: '2026-01-31', repeat: 'month' }, '2026-03-05'), '2026-02-28');
  assert.equal(due({ date: '2026-01-31', repeat: 'month', doneOn: '2026-02-28' }, '2026-03-05'), '2026-03-31');
  assert.equal(due({ date: '1990-05-10', repeat: 'year', doneOn: '2026-05-10' }, '2026-12-23'), '2027-05-10');
  assert.equal(due({ date: '2027-05-10', repeat: 'year' }, '2026-12-23'), '2027-05-10');
  assert.equal(dueNow([{ date: '2026-12-24', repeat: '', doneOn: '' }, { date: '2026-12-23', repeat: '', doneOn: '' }], '2026-12-23').length, 1);
});

test('فایلی ڕۆژژمێر یاسای iCalendar ڕەچاو دەکات', () => {
  const r = { id: 'abc', title: 'کوتانی شەش مانگی منداڵەکە لە بنکەی تەندروستی گەڕەک', person: 'لانە', type: 'vaccine', date: '2026-12-31', time: '23:45', repeat: 'month', note: 'کارتی کوتان؛ لەبیر مەکە, باشە;\nدێڕی دوو' };
  const ics = reminderToICS(r, r.date, new Date(Date.UTC(2026, 11, 23, 8, 0, 0)));
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  const flat = ics.replace(/\r\n /g, '');
  assert.match(flat, /DTSTART:20261231T234500\r\nDTEND:20270101T001500\r\nRRULE:FREQ=MONTHLY/);
  assert.match(flat, /DTSTAMP:20261223T080000Z/);
  assert.match(flat, /مەکە\\, باشە\\;\\nدێڕی دوو/);
  assert.equal(flat.match(/BEGIN:VALARM/g).length, 2);
  const url = new URL(googleCalendarLink({ ...r, time: '', repeat: '' }, r.date));
  assert.equal(url.searchParams.get('dates'), '20261231/20270101');
});

test('باکئەپ: گەڕانەوە، پاککردنەوەی داتای خراپ، تێکەڵکردن', () => {
  const data = cleanData({ recipes: [{ ...recipe, thumb: 'javascript:alert(1)', evil: 1 }], plan: { '2026-12-23': { l: [{ id: 'm', recipeId: 'r1' }] }, bad: { l: [] } } });
  assert.equal(data.recipes[0].thumb, '');
  assert.equal('evil' in data.recipes[0], false);
  assert.deepEqual(Object.keys(data.plan), ['2026-12-23']);
  const file = JSON.stringify({ app: 'mali-xatun', version: 1, exportedAt: 'x', data, photos: { r1: 'data:image/jpeg;base64,AAAA', bad: 'http://x' } });
  const back = readBackup(file);
  assert.deepEqual(back.data, data);
  assert.deepEqual(Object.keys(back.photos), ['r1']);
  assert.throws(() => readBackup('{'), /باکئەپ/);
  assert.throws(() => readBackup('{"app":"x"}'), /ماڵی خاتوون/);
  assert.throws(() => readBackup('{"app":"mali-xatun","version":9,"data":{}}'), /نوێتر/);

  const mine = cleanData({ recipes: [{ id: 'r1', name: 'کۆن', updatedAt: 1 }, { id: 'r2', name: 'هی من' }] });
  const theirs = cleanData({ recipes: [{ id: 'r1', name: 'نوێ', updatedAt: 2 }, { id: 'r3', name: 'زیادە' }] });
  const merged = mergeData(mine, theirs);
  assert.deepEqual(merged.data.recipes.map((r) => r.name), ['نوێ', 'هی من', 'زیادە']);
  assert.deepEqual(merged.takenRecipes, ['r1', 'r3']);
});

test('شتی ژمێردراو بۆ کڕین تەواو دەکرێت', () => {
  assert.equal(buyAmount({ qty: 2.5, unit: 'pc' }), '٣ دانە');
  assert.equal(buyAmount({ qty: 3, unit: 'pack' }), '٣ پاکەت');
  assert.equal(buyAmount({ qty: 0.5, unit: 'cup' }), 'نیو کوپ');
  assert.equal(buyAmount({ qty: null, unit: 'need' }), '');
});
