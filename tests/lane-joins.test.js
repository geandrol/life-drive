import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lanePosition, roadJoinPatches } from '../src/roads.js';
import { vehicleBox } from '../src/vehicle-collision.js';
const r = { p: [0, 0], q: [20, 0], nodes: [1, 2], w: 8, l: 0, t: { oneway: 'no' } },
  s = { p: [20, 0], q: [30, 10], nodes: [2, 3], w: 8, l: 1, t: { oneway: 'no' } };
const a = { p: r.p, q: r.q, s: r, len: 20, angle: 0 },
  b = { p: s.p, q: s.q, s, len: Math.sqrt(200), angle: Math.PI / 4 };
test('lane offsets meet continuously at a connected curve and deck seam', () => {
  const x = lanePosition(a, a.len, null, b),
    y = lanePosition(b, 0, a, null);
  assert.ok(Math.hypot(x.x - y.x, x.y - y.y) < 1e-8);
  assert.ok(lanePosition(a, 10).y > 0);
  assert.ok(lanePosition({ ...a, p: a.q, q: a.p, angle: Math.PI }, 10).y < 0);
  assert.equal(roadJoinPatches([r, s]).length, 1);
  assert.equal(roadJoinPatches([r, { ...s, nodes: [8, 9] }]).length, 0);
});
test('large hitboxes reduced but remain rectangular', () => {
  assert.equal(vehicleBox({ bus: true }).length, 9.9);
  assert.ok(Math.abs(vehicleBox({ bus: true }).width - 2.288) < 1e-8);
  assert.equal(vehicleBox({ model: 'sedan' }).length, 4.55);
  assert.ok(vehicleBox({ model: 'semi' }).length < 13.5);
});
