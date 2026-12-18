import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeStop } from '../src/stop-placement.js';
const road = { p: [0, 0], q: [100, 0], l: 0, w: 8, t: { highway: 'secondary' } },
  base = { x: 40, y: 0, r: { angle: 0 } };
test('stop is placed at sidewalk in service direction', () => {
  assert.deepEqual(placeStop([40, 0], base, [road]).p, [40, 4.55]);
  assert.equal(
    placeStop([40, 0], base, [road], () => false),
    null,
  );
});
test('opposing one way is rejected', () =>
  assert.equal(placeStop([40, 0], base, [{ ...road, t: { oneway: '-1' } }]), null));
