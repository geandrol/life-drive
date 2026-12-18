import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchBusRoad } from '../src/roads.js';
import { curbOffset } from '../src/bus-curb.js';
import { vehicleBox, boxesOverlap } from '../src/vehicle-collision.js';
const deck = {
    p: [0, 0],
    q: [100, 0],
    w: 8,
    l: 1,
    nodes: [1, 2],
    t: { oneway: 'yes', lanes: '2' },
  },
  below = { p: [50, -30], q: [50, 30], w: 8, l: 0, nodes: [3, 4], t: {} };
test('GTFS keeps elevated deck even directly over surface road', () => {
  const base = { x: 50, y: 0.5, r: { angle: 0 } };
  assert.equal(matchBusRoad(base, [below, deck], deck), deck);
  assert.equal(matchBusRoad(base, [below, deck]), deck);
  assert.ok(curbOffset(base, deck) > 0);
});
test('nonphysical off-map player does not block bus spawn', () => {
  assert.equal(
    boxesOverlap(
      vehicleBox({ x: 0, y: 0, bus: true, l: 0 }),
      vehicleBox({ x: Infinity, y: Infinity, l: 0 }),
    ),
    false,
  );
});
