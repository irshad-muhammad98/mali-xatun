// لیستی فایلەکان و نیشانەی وەشان لە sw.js نوێ دەکاتەوە. دوای هەر گۆڕانێک: npm run stamp
// بێ ئەمە مۆبایلەکان وەشانە کۆنەکە پیشان دەدەن. «--check» تەنها دەپشکنێت.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dirs = ['css', 'fonts', 'icons', 'js', 'js/views'];
const keep = /\.(css|js|woff2|png|svg)$/;

export function stamped() {
  const files = ['index.html', 'manifest.webmanifest', ...dirs.flatMap((d) => readdirSync(root + d).filter((f) => keep.test(f)).sort().map((f) => `${d}/${f}`))];
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(root + f));
  const list = files.map((f) => `  '${f}',`).join('\n');
  const old = readFileSync(`${root}sw.js`, 'utf8');
  const next = old
    .replace(/const VERSION = '.*';/, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`)
    .replace(/const FILES = \[[\s\S]*?\];/, `const FILES = [\n${list}\n];`);
  return { old, next };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { old, next } = stamped();
  if (old === next) console.log('sw.js نوێیە');
  else {
    writeFileSync(`${root}sw.js`, next);
    console.log('sw.js نوێ کرایەوە');
  }
}
