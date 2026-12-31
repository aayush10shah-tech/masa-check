import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { byCode, code, isCode, search, packsWithFolic } from '../find.js';
const read = (f) => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)));
const products = read('products.json'), stats = read('stats.json');

test('the same pack is found from UPC-A, EAN-13 and GTIN-14', () => {
  const p = products.find((x) => x.f && x.c.length === 11);
  for (const s of [p.c.padStart(12, '0'), p.c.padStart(13, '0'), p.c.padStart(14, '0'), p.c.padStart(12, '0').replace(/(.{3})/g, '$1 ')]) assert.equal(byCode(products, s), p);
  assert.equal(byCode(products, '12345'), undefined);
  assert.equal(code('0 46000-81101 7'), '46000811017');
  assert.ok(isCode('046000811017') && !isCode('maseca'));
});
test('search works in both languages', () => {
  assert.equal(search(products, 'maseca')[0].b, 'Maseca');
  assert.ok(search(products, 'mission corn tortillas').every((p) => p.b === 'Mission' && p.k === 'tortilla'));
  assert.ok(search(products, 'tortillas de maíz').length > 5);
  assert.deepEqual(search(products, 'zzzz'), []);
});
test('suggested packs all list folic acid and are sold to shoppers', () => {
  for (const k of ['flour', 'tortilla', 'tostada', 'blend']) {
    const s = packsWithFolic(products, k); assert.ok(s.length >= 3);
    assert.ok(s.every((p) => p.f && !p.s && p.k !== 'wheat'));
  }
  assert.equal(packsWithFolic(products, 'flour')[0].k, 'flour');
});
test('the counts in stats.json match the product list', () => {
  for (const [k, v] of Object.entries(stats.kinds)) {
    const s = products.filter((p) => p.k === k);
    assert.deepEqual([s.length, s.filter((p) => p.f).length], [v.n, v.folic], k);
  }
  assert.equal(new Set(products.map((p) => p.c)).size, products.length);
  assert.ok(stats.changed.every((c) => c.now && c.before_date < c.now_date));
});
