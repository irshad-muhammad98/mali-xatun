// تاقیکردنەوەی ڕاستەقینە لە وێبگەڕێکدا بە قەبارەی مۆبایل: npm run e2e (پێویستی بە Playwright هەیە)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = 8199;
const URL_ = `http://localhost:${PORT}/`;
const root = fileURLToPath(new URL('..', import.meta.url));
let server;
const serve = () => new Promise((resolve) => {
  server = spawn(process.execPath, ['tools/serve.mjs'], { cwd: root, env: { ...process.env, PORT } });
  server.stdout.once('data', resolve);
});

await serve();
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
await context.grantPermissions(['screen-wake-lock', 'clipboard-read', 'clipboard-write']).catch(() => {});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

const open = async (hash) => {
  await page.goto(URL_ + hash);
  await page.waitForSelector('main > *');
};
const amounts = () => page.locator('.ingredient .amount').allInnerTexts();
const step = async (name, run) => {
  try {
    await run();
    console.log(`✓ ${name}`);
  } catch (error) {
    console.log(`✗ ${name}\n${error.stack}`);
    await page.screenshot({ path: `${tmpdir()}/mali-xatun-e2e.png` });
    process.exitCode = 1;
  }
};

await step('تۆمارکردنی خواردنێکی نوێ لەگەڵ وێنە', async () => {
  await open('#edit-new');
  await page.fill('.edit-form input[type=text]', 'کلێچەی دایکم');
  await page.click('.segmented >> text=شیرینی');
  await page.setInputFiles('#photo-file', `${root}icons/icon-512.png`);
  await page.waitForSelector('.photo-pick img');
  await page.click('text=نووسینی خێرا');
  await page.fill('dialog textarea', '١ کیلۆ ئارد\n٤ هێلکە\n٤٠٠ گرام شەکر\n٢ کوپ شیر\nکەمێک خوێ');
  await page.click('dialog .primary');
  await page.fill('.field-grid input >> nth=0', '٤');
  await page.fill('.edit-form textarea >> nth=0', '١. هەمووی تێکەڵ بکە\n٢. بیبرژێنە');
  await page.click('.action-bar .primary');
  await page.waitForSelector('.scaler');
  assert.deepEqual(await amounts(), ['١ کیلۆ', '٤ دانە', '٤٠٠ گرام', '٢ کوپ', 'بەپێی پێویست']);
  assert.deepEqual(await page.locator('.steps li').allInnerTexts(), ['هەمووی تێکەڵ بکە', 'بیبرژێنە']);
  assert.ok((await page.getAttribute('.hero img', 'src')).startsWith('data:image/jpeg'));
});

const recipeUrl = () => page.url().split('/').pop();
let mine;
await step('ژمێرەر: بەپێی پێکهاتە و بەپێی کەس', async () => {
  mine = recipeUrl();
  await page.fill('.scaler-inputs input', '٢.٥');
  assert.deepEqual(await amounts(), ['٢.٥ کیلۆ', '١٠ دانە', '١ کیلۆ', '٥ کوپ', 'بەپێی پێویست']);
  await page.selectOption('.scaler-inputs select >> nth=1', 'g');
  await page.fill('.scaler-inputs input', '500');
  assert.deepEqual(await amounts(), ['٥٠٠ گرام', '٢ دانە', '٢٠٠ گرام', '١ کوپ', 'بەپێی پێویست']);
  await page.click('text=بەپێی کەس');
  await page.fill('.stepper input', '١٠');
  assert.deepEqual(await amounts(), ['٢.٥ کیلۆ', '١٠ دانە', '١ کیلۆ', '٥ کوپ', 'بەپێی پێویست']);
  await page.click('text=بە گرام');
  assert.equal((await amounts())[3], '≈ ١.٢٣ کیلۆ');
  await page.click('text=بە گرام');
});

await step('دۆخی چێشتخانە: نیشانەکان دوای داخستنی ئەپەکەش دەمێننەوە', async () => {
  await page.click('text=دۆخی چێشتخانە');
  await page.waitForSelector('.cook-list');
  await page.click('.cook-list .check >> nth=0');
  await page.click('.cook-list .check >> nth=2');
  await page.reload();
  await page.waitForSelector('.cook-list');
  assert.equal(await page.locator('.cook-list :checked').count(), 2);
  assert.match(await page.innerText('.cook-list li >> nth=0'), /٢.٥ کیلۆ/);
  assert.match(await page.innerText('.cook-progress'), /٢ لە ٥/);
});

await step('لیستی بازاڕ: کۆکردنەوە و ناردن', async () => {
  await open(mine);
  assert.equal((await amounts())[0], '٢.٥ کیلۆ');
  await page.click('.action-bar >> text=بۆ بازاڕ');
  await page.click('dialog .needs .check >> nth=1');
  await page.click('dialog .primary');
  await open('#shop');
  await page.fill('#quick-add', 'نیو کیلۆ ئارد');
  await page.keyboard.press('Enter');
  const text = decodeURIComponent((await page.getAttribute('a.whatsapp', 'href')).split('text=')[1]);
  assert.match(text, /▫️ ئارد: ٣ کیلۆ/);
  assert.doesNotMatch(text, /هێلکە:/);
  assert.match(await page.getAttribute('a.telegram', 'href'), /^https:\/\/t\.me\/share\/url\?url=.+&text=.+/);
});

await step('کڕدراو دەچێتە مەخزەن', async () => {
  await page.click('.shop-row .check >> nth=0');
  await page.click('.bought >> text=پاککردنەوە');
  await page.click('text=بیانخە مەخزەنەوە');
  await open('#pantry');
  assert.equal(await page.locator('.stock-row').count(), 1);
});

await step('پلان، پێشنیار، و پێداویستی هەفتە', async () => {
  await open('#plan');
  await page.click('.is-today .add-meal >> nth=1');
  await page.click('dialog .pick:has-text("یاپراخ")');
  assert.equal(await page.locator('.is-today .meal').innerText(), 'یاپراخ');
  await page.click('[aria-label="پێداویستی هەفتەکە بۆ بازاڕ"]');
  assert.ok((await page.locator('dialog .needs li').count()) > 10);
  await page.click('dialog [aria-label="داخستن"]');
});

await step('میوانی: بڕەکان بۆ ٢٠ میوان', async () => {
  await open('#events');
  await page.click('text=بۆنەی نوێ');
  await page.fill('dialog .stepper input', '٢٠');
  await page.click('dialog .primary');
  await page.waitForSelector('.event-when');
  await page.click('.btn:has-text("خواردن")');
  await page.click('dialog .pick:has-text("یاپراخ")');
  await page.click('.pick:has-text("یاپراخ")');
  await page.waitForSelector('.scaler');
  assert.equal((await amounts())[0], '٢ کیلۆ');
});

await step('یادخەرەوەی هەموو ڕۆژێک', async () => {
  await open('#family');
  await page.click('text=یادخەرەوەی نوێ');
  await page.click('dialog >> text=دەرمان');
  await page.fill('dialog input[type=text] >> nth=0', 'ڤیتامین D');
  await page.click('dialog .primary');
  const [ics] = await Promise.all([page.waitForEvent('download'), page.click('text=ڕۆژژمێری ئایفۆن')]);
  assert.match(readFileSync(await ics.path(), 'utf8'), /RRULE:FREQ=DAILY/);
  await page.click('text=پێویست ناکات');
  await page.click('.reminder .check');
  await page.waitForSelector('h2:has-text("داهاتوو")');
  assert.match(await page.innerText('.reminder'), /سبەی/);
});

await step('ڕەشنووس لەبیر ناچێت', async () => {
  await open('#edit-new');
  await page.fill('.edit-form input[type=text]', 'نیوەچڵ');
  await page.waitForTimeout(700);
  await page.reload();
  await page.waitForSelector('.banner');
  assert.equal(await page.inputValue('.edit-form input[type=text]'), 'نیوەچڵ');
  await page.click('.banner button');
  await page.waitForFunction(() => document.querySelector('.edit-form input').value === '');
});

const file = `${tmpdir()}/mali-xatun-backup.json`;
await step('باکئەپ، سڕینەوەی هەموو شتێک، و گەڕاندنەوە', async () => {
  await open('#setup');
  const [saved] = await Promise.all([page.waitForEvent('download'), page.click('text=وەرگرتنی باکئەپ')]);
  await saved.saveAs(file);
  const backup = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(backup.data.recipes.length, 10);
  assert.equal(Object.keys(backup.photos).length, 1);
  await page.click('text=سڕینەوەی هەموو داتاکان');
  await page.click('dialog >> text=هەمووی بسڕەوە');
  await page.waitForSelector('text=دەفتەرەکەت بەتاڵە');
  await open('#setup');
  await page.setInputFiles('#backup-file', file);
  await page.click('dialog >> text=هەمووی بە باکئەپەکە بگۆڕە');
  await page.click('dialog >> text=بیگۆڕە >> nth=-1');
  await page.waitForSelector('.recipe-card');
  assert.equal(await page.locator('.recipe-card').count(), 10);
  await open(mine);
  assert.deepEqual((await amounts())[0], '١ کیلۆ');
  assert.ok((await page.getAttribute('.hero img', 'src')).length > 1000);
  writeFileSync(`${file}.bad`, '{"hello":1}');
  await open('#setup');
  await page.setInputFiles('#backup-file', `${file}.bad`);
  await page.waitForSelector('.toast:has-text("ماڵی خاتوون")');
});

await step('سڕینەوەی خواردن و گەڕاندنەوەی', async () => {
  await open('#recipes');
  await page.click('.recipe-card:has-text("کلێچەی دایکم")');
  await page.click('[aria-label="زیاتر"]');
  await page.click('dialog .danger');
  await page.waitForSelector('.recipe-grid');
  assert.equal(await page.locator('.recipe-card').count(), 9);
  await page.click('.toast button');
  await page.waitForFunction(() => document.querySelectorAll('.recipe-card').length === 10);
});

await step('گەڕان بە پێکهاتە', async () => {
  await page.fill('.search input', 'نيسك');
  assert.deepEqual(await page.locator('.recipe-card h3').allInnerTexts(), ['شۆربای نیسک']);
  await page.fill('.search input', '');
});

await step('بێ ئینتەرنێت کار دەکات', async () => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  server.kill();
  await context.setOffline(true);
  await page.goto(`${URL_}#shop`);
  await page.reload();
  await page.waitForSelector('.tab-head');
  await page.goto(`${URL_}${mine}`);
  await page.waitForSelector('.scaler');
  assert.ok(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('17px Vazirmatn', 'کوردی'))));
  await context.setOffline(false);
  await serve();
});

await step('هیچ لاپەڕەیەک لە ٣٢٠ پیکسڵدا بە لادا ناڕوات', async () => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const view of ['recipes', mine.slice(1), 'edit-new', 'convert', 'plan', 'shop', 'pantry', 'home', 'events', 'family', 'notes', 'goals', 'setup']) {
    await open(`#${view}`);
    const [content, width] = await page.evaluate(() => [Math.max(document.documentElement.scrollWidth, document.querySelector('main').scrollWidth), innerWidth]);
    assert.ok(content <= width, `${view}: ${content}`);
  }
});

await step('هیچ هەڵەیەک لە کۆنسۆڵدا نییە', async () => assert.deepEqual(errors, []));
await browser.close();
server.kill();
