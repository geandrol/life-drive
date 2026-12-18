import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walkingVector, nearPolygon, exitPosition } from '../src/player.js';
test('diagonal walking speed is normalized', () => {
  const m = walkingVector(1, 1, 4, 0.5);
  assert.ok(Math.abs(Math.hypot(m.dx, m.dy) - 2) < 1e-9);
});
test('building interior and walls block walking', () => {
  const p = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  assert.equal(nearPolygon(5, 5, p), true);
  assert.equal(nearPolygon(-0.1, 5, p), true);
  assert.equal(nearPolygon(-2, 5, p), false);
});
test('exit uses available side and fails when blocked', () => {
  assert.ok(exitPosition({ x: 0, y: 0, a: 0 }, (x, y) => y < 0).y < 0);
  assert.equal(
    exitPosition({ x: 0, y: 0, a: 0 }, () => false),
    null,
  );
});
