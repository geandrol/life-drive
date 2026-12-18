import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRoadAlong, continuousSurfaceRoad } from '../src/roads.js';
const road = (y, l = 0) => ({
  p: [0, y],
  q: [100, y],
  w: 6,
  l,
  nodes: [y * 10 + 1, y * 10 + 2],
  id: y,
  t: { oneway: 'yes' },
});
test('player crosses touching asphalt without shared OSM nodes', () => {
  const a = road(0),
    b = road(5.8);
  assert.equal(pickRoadAlong(50, 3.5, a, [a, b], 50, 2.8).s, b);
});
test('median gap and independent deck remain blocked', () => {
  const a = road(0),
    b = road(8),
    c = road(5.8, 1);
  assert.equal(continuousSurfaceRoad(50, 6, a, [a, b], 50, 2.8).s, null);
  assert.equal(continuousSurfaceRoad(50, 3.5, a, [a, c], 50, 2.8).s, null);
});
test('no surface outside pavement', () => {
  const a = road(0);
  assert.equal(continuousSurfaceRoad(50, 4, a, [a], 50, 2.8).s, null);
});
