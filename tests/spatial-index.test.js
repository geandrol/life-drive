import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pointIndex, nearby, pixelRatio, adaptiveRatio } from '../src/spatial-index.js';
test('indexed queries equal full scan including negative coordinates', () => {
  const a = Array.from({ length: 2000 }, (_, i) => ({
    p: [(i % 83) * 17 - 600, Math.floor(i / 83) * 23 - 350],
  }));
  const idx = pointIndex(a, (o) => o.p, 64);
  for (const [x, y, r] of [
    [0, 0, 45],
    [-500, -300, 200],
    [500, 100, 650],
  ])
    assert.deepEqual(
      new Set(nearby(idx, x, y, r)),
      new Set(a.filter((o) => Math.abs(o.p[0] - x) <= r && Math.abs(o.p[1] - y) <= r)),
    );
});
test('adaptive resolution bounded, native resolution respected', () => {
  assert.equal(pixelRatio(3, 'low'), 1);
  assert.equal(pixelRatio(1, 'high'), 1);
  assert.equal(pixelRatio(3, 'auto', 1.5), 1.5);
  assert.equal(adaptiveRatio(1, 40), 1);
  assert.equal(adaptiveRatio(1.75, 8), 1.75);
});
