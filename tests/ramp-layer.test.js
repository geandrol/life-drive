import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRoadAlong, rampTransition } from '../src/roads.js';
const low = { p: [0, 0], q: [20, 0], w: 8, l: 0, nodes: [1, 2], id: 1 },
  high = { p: [20, 0], q: [60, 0], w: 8, l: 1, nodes: [2, 3], id: 2 };
test('ascending player switches level inside painted bridge cap', () => {
  assert.equal(pickRoadAlong(17, 0, low, [low, high], 16.5, 0).s, high);
});
test('descending player transitions at connected endpoint', () => {
  assert.equal(rampTransition(21, 0, high, [low, high], 22, 0), null);
  assert.equal(rampTransition(19, 0, high, [low, high], 20, 0).s, low);
});
test('unrelated crossing never changes deck', () => {
  const cross = { p: [17, -20], q: [17, 20], w: 8, l: 1, nodes: [4, 5] };
  assert.equal(rampTransition(17, 0, low, [low, cross], 16, 0), null);
});
