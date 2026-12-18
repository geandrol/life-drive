import { test } from 'node:test';
import assert from 'node:assert/strict';
import { curbOffset, busLateralPosition, mergeClear } from '../src/bus-curb.js';
const road = { p: [0, 0], q: [100, 0], w: 9, t: { highway: 'secondary' } },
  base = { x: 50, y: 0, r: { angle: 0 } },
  stop = { p: [50, 5], at: 50 };
test('bus approaches right curb smoothly and returns', () => {
  assert.equal(curbOffset(base, road, stop), 3.05);
  assert.equal(busLateralPosition(base, road, stop, null, 50).y, 3.05);
  assert.equal(busLateralPosition(base, road, null, stop, 72).y, 2.25);
  assert.ok(busLateralPosition(base, road, stop, null, 36).y > 2.25);
});
test('wrong-side stop does not cross opposing lane', () =>
  assert.equal(curbOffset(base, road, { p: [50, -5] }), 2.25));
test('merge waits for approaching vehicle', () => {
  const b = { x: 50, y: 3, l: 0, r: { angle: 0 } };
  assert.equal(mergeClear(b, [{ x: 42, y: 1, l: 0 }]), false);
  assert.equal(mergeClear(b, [{ x: 25, y: 1, l: 0 }]), true);
});

test('bus corrects GTFS offset on opposite side of a two-way road', () => {
  const road = { p: [0, 0], q: [100, 0], w: 8, l: 0, t: { oneway: 'no' } };
  const b = { x: 40, y: -5, r: { angle: 0 } };
  const p = busLateralPosition(b, road, null, null, 40);
  assert.ok(p.y >= 1.35 && p.y <= 2.65);
  const q = busLateralPosition({ x: 40, y: 5, r: { angle: Math.PI } }, road, null, null, 40);
  assert.ok(q.y <= -1.35 && q.y >= -2.65);
});
