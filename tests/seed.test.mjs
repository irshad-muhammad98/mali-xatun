import test from 'node:test';
import assert from 'node:assert/strict';
import { seedData } from '../js/seed.js';
import { cleanData } from '../js/logic.js';
import { mainIngredient } from '../js/units.js';

test('نموونەکان دروستن و لە باکئەپدا وەک خۆیان دەمێننەوە', () => {
  const seed = seedData();
  const clean = cleanData(JSON.parse(JSON.stringify(seed)));
  assert.deepEqual(clean.recipes, seed.recipes);
  assert.deepEqual(clean.chores, seed.chores);
  for (const r of seed.recipes) {
    assert.equal(mainIngredient(r).id, r.mainId, r.name);
    for (const i of r.ingredients) assert.ok(i.qty || i.name === 'خوێ', `${r.name}: ${i.name}`);
  }
});
