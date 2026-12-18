import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plantAt, parkPlants, clearPlant, drawPlant } from '../src/vegetation-art.js';
const park = {
  p: [
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
  ],
  box: [0, 0, 100, 100],
};
test('stable varied plants inside park', () => {
  const a = parkPlants(park, park.box);
  assert.ok(a.length > 10);
  assert.ok(new Set(a.map((p) => p.type)).size >= 4);
  assert.deepEqual(a, parkPlants(park, park.box));
  assert.ok(
    a.every((p) => p.x - p.r >= 0 && p.x + p.r <= 100 && p.y - p.r >= 0 && p.y + p.r <= 100),
  );
  assert.deepEqual(
    parkPlants(park, park.box, () => false),
    [],
  );
});
test('plants avoid roads and protected objects', () => {
  const p = plantAt(0, 0);
  assert.equal(clearPlant(p, [], [], [], [], [], []), true);
  assert.equal(
    clearPlant(p, [{ p: [p.x - 10, p.y], q: [p.x + 10, p.y], w: 6, l: 0 }], [], [], [], [], []),
    false,
  );
  assert.equal(clearPlant(p, [], [], [], [], [[p.x, p.y]], []), false);
});
test('renderer preserves canvas state', () => {
  let n = 0;
  const g = new Proxy(
    { save: () => n++, restore: () => n-- },
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  for (const type of ['broadleaf', 'palm', 'flowering', 'shrub', 'flowers'])
    drawPlant(g, { x: 0, y: 0, r: 2, seed: 4, type }, 1, 0.268, 5);
  assert.equal(n, 0);
});
