import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roadStyle, roadDetails, clearRoadDecoration, roadSurface } from '../src/road-art.js';
const road = {
  p: [
    [0, 0],
    [200, 0],
  ],
  w: 8,
  l: 0,
  t: { highway: 'residential' },
};
test('styles respect surface and sidewalk tags', () => {
  assert.equal(roadStyle(road).surface, 'asphalt');
  assert.equal(roadStyle({ ...road, t: { surface: 'gravel' } }).surface, 'earth');
  assert.equal(roadStyle({ ...road, l: 1 }).sidewalk, false);
  assert.equal(roadStyle({ ...road, t: { sidewalk: 'no' } }).sidewalk, false);
});
test('details stable, within road width, away from endpoints', () => {
  const a = roadDetails(road);
  assert.ok(a.length > 0);
  assert.deepEqual(a, roadDetails(road));
  assert.ok(a.every((d) => d.x >= 8 && d.x <= 192 && Math.abs(d.y) < 4));
  assert.ok(a.every((d) => d.type !== 'parking'));
});
test('crossing, other road and service zone exclude decoration', () => {
  const d = roadDetails(road)[0];
  assert.equal(clearRoadDecoration(d, road, [], [], []), true);
  assert.equal(clearRoadDecoration(d, road, [], [{ l: 0, p: [d.x, d.y] }], []), false);
  assert.equal(clearRoadDecoration(d, road, [], [], [{ center: [d.x, d.y] }]), false);
  assert.equal(
    clearRoadDecoration(d, road, [{ p: [d.x, -20], q: [d.x, 20], w: 6, l: 0 }], [], []),
    false,
  );
});
