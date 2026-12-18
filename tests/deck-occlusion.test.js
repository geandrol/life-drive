import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coveredByDeck, matchBusRoad } from '../src/roads.js';
const lower = { p: [-20, 0], q: [20, 0], w: 6, l: 0, nodes: [1, 2], t: {} },
  upper = { p: [0, -20], q: [0, 20], w: 8, l: 1, nodes: [3, 4], t: {} };
test('only lower level is covered by elevated deck', () => {
  assert.equal(coveredByDeck(0, 0, 0, [lower, upper]), true);
  assert.equal(coveredByDeck(0, 0, 1, [lower, upper]), false);
  assert.equal(coveredByDeck(10, 0, 0, [lower, upper]), false);
});
test('GTFS crossing never switches to unrelated upper deck even when heading becomes ambiguous', () => {
  assert.equal(
    matchBusRoad({ x: 0, y: 0, r: { angle: Math.PI / 2 } }, [lower, upper], lower),
    lower,
  );
  assert.equal(matchBusRoad({ x: 0, y: 0, r: { angle: 0 } }, [upper, lower]), lower);
});
