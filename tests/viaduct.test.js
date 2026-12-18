import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRoadAlong } from '../src/roads.js';
import { movingCollision } from '../src/vehicle-collision.js';
const ground = { p: [0, 0], q: [10, 0], nodes: [1, 2], id: 1, w: 6, l: 0 },
  ramp = { p: [10, 0], q: [30, 0], nodes: [2, 3], id: 2, w: 6, l: 1 },
  cross = { p: [20, -20], q: [20, 20], nodes: [4, 5], id: 3, w: 8, l: 0 };
test('connected deck entry and exit, no jump at unrelated crossing', () => {
  assert.equal(pickRoadAlong(10.5, 0, ground, [ground, ramp], 9.5, 0).s, ramp);
  assert.equal(pickRoadAlong(9.5, 0, ramp, [ground, ramp], 10.5, 0).s, ground);
  assert.equal(pickRoadAlong(20, 0, ramp, [ramp, cross], 19.5, 0).s, ramp);
  assert.equal(pickRoadAlong(20, 0, cross, [ramp, cross], 20, -0.5).s, cross);
});
test('vehicles on different decks do not collide', () => {
  const a = { x: 0, y: 0, a: 0, l: 0 };
  assert.equal(movingCollision(a, { ...a, x: 1 }, [{ x: 1, y: 0, a: 0, l: 1 }]), null);
  assert.ok(movingCollision(a, { ...a, x: 1, l: 1 }, [{ x: 1, y: 0, a: 0, l: 1 }]));
});
