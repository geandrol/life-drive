import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitMap, panMap, zoomMap } from '../src/map-view.js';
test('fit and pan map', () => {
  const v = fitMap([0, 0, 1000, 500], 1060, 560);
  assert.deepEqual(v, { x: 500, y: 250, zoom: 1 });
  panMap(v, 100, 50);
  assert.equal(v.x, 400);
  assert.equal(v.y, 200);
});
test('zoom preserves location under cursor', () => {
  const v = { x: 100, y: 200, zoom: 1 };
  zoomMap(v, 2, 80, -40);
  assert.equal(v.x + 80 / v.zoom, 180);
  assert.equal(v.y - 40 / v.zoom, 160);
});
