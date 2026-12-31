import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { within1, findFolic, readLabel } from '../reader.js';
const products = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url)));

test('one letter apart, and no further', () => {
  assert.ok(within1('folic', 'folic') && within1('fo1ic', 'folic') && within1('foic', 'folic') && within1('follic', 'folic'));
  assert.ok(!within1('malic', 'folic') && !within1('sorbic', 'folic') && !within1('acetic', 'folic'));
});
test('reads folic acid in English and Spanish, with common misreadings', () => {
  for (const t of ['CORN TREATED WITH HYDRATED LIME, FOLIC ACID.', 'Maíz tratado con cal hidratada, ácido fólico', 'corn, lime, FO1IC ACID', 'corn, lime, tolic acid', 'corn, lime, folic acld', 'folic\nacid', 'RIBOFLAVIN, FOLICACID)'])
    assert.equal(findFolic(t).hits.length, 1, t);
});
test('other acids on real labels are not folic acid', () => {
  for (const a of ['fumaric', 'phosphoric', 'propionic', 'sorbic', 'malic', 'citric', 'benzoic', 'lactic', 'ascorbic', 'acetic', 'stearic', 'formic', 'tartaric', 'nicotinic'])
    assert.equal(findFolic(`Corn, water, ${a} acid (to preserve freshness)`).hits.length, 0, a);
});
test('a "not a significant source" line is not a yes, but an ingredient after it is', () => {
  assert.equal(readLabel('Not a significant source of folic acid. Ingredients: corn, water, lime').verdict, 'no');
  assert.equal(readLabel('Not a significant source of vitamin D. Ingredients: corn, water, lime, folic acid').verdict, 'yes');
  assert.equal(readLabel('Ingredients: corn, lime. No folic acid').verdict, 'no');
});
test('folate alone is unsure, because corn has some of its own', () => {
  assert.deepEqual([readLabel('Nutrition Facts Folate 20mcg DFE Iron 1mg').verdict, readLabel('Nutrition Facts Folate 20mcg DFE Iron 1mg').why], ['unsure', 'folate']);
});
test('a poor or partial reading never becomes a no', () => {
  assert.equal(readLabel('').why, 'blank');
  assert.equal(readLabel('Ingredients: corn, water, lime', 55).why, 'blurry');
  assert.equal(readLabel('Keep refrigerated after opening best before').why, 'nolist');
  assert.equal(readLabel('INGREDIENTS: CORN MASA').why, 'partial');
});
test('agrees with the USDA rule on every product in the list', () => {
  const wrong = products.filter((p) => (findFolic(p.i).hits.length > 0) !== !!p.f);
  // Records with letters lost in the source ("CIDO FLICO") also carry the English words.
  assert.deepEqual(wrong.map((p) => p.i), []);
});
test('hits point at the words to highlight', () => {
  const t = 'Maíz, cal, ácido fólico.'; const [[a, b]] = findFolic(t).hits;
  assert.equal(t.slice(a, b), 'ácido fólico');
});
