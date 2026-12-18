import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRoadAlong, connectedJunctionRoad } from '../src/roads.js';
const road = (p, q, nodes, l = 0) => ({ p, q, nodes, l, w: 4, t: { highway: 'residential' } });
test('connected short segments do not block junction movement', () => {
  const a = road([-10, 0], [0, 0], [1, 2]),
    b = road([0, 0], [0.5, 0], [2, 3]),
    c = road([0.5, 0], [0.5, 15], [3, 4]);
  assert.equal(connectedJunctionRoad(0.5, 3, a, [a, b, c], 0.1, 1).s, c);
});
test('unconnected roads and different decks remain separated', () => {
  const a = road([-10, 0], [0, 0], [1, 2]),
    b = road([0, 0], [0, 15], [8, 9], 1),
    c = road([0.6, 0], [0.6, 15], [8, 9]);
  assert.equal(connectedJunctionRoad(0, 3, a, [a, b], 0, 1).s, null);
  assert.equal(connectedJunctionRoad(0.6, 3, a, [a, c], 0, 1).s, null);
});
test('direct T junction accessible from connected street', () => {
  const a = road([-20, 0], [0, 0], [1, 2]),
    b = road([0, 0], [0, 20], [2, 3]);
  assert.equal(pickRoadAlong(0, 3, a, [a, b], 0, 1.8).s, b);
});
