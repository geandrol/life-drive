import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickVector, contextAction } from '../src/gamepad.js';
test('stick dead zone and radial clamp', () => {
  assert.deepEqual(stickVector(2, 0, 50), { x: 0, y: 0 });
  const v = stickVector(100, 100, 50);
  assert.ok(Math.abs(Math.hypot(v.x, v.y) - 1) < 1e-9);
});
test('contextual actions', () => {
  assert.equal(contextAction({ mode: 'drive', fuel: true }), 'fuel');
  assert.equal(contextAction({ mode: 'drive', repair: true }), 'repair');
  assert.equal(contextAction({ mode: 'walk', board: true }), 'board');
  assert.equal(contextAction({ mode: 'ride' }), 'request');
  assert.equal(contextAction({ mode: 'drive', refueling: true }), 'stopFuel');
});
