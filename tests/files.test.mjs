import test from 'node:test';
import assert from 'node:assert/strict';
import { stamped } from '../tools/stamp.mjs';

test('sw.js لەگەڵ فایلەکان یەک دەگرێتەوە (ئەگەر نا: npm run stamp)', () => {
  const { old, next } = stamped();
  assert.equal(old, next);
});
