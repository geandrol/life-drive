import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignStopLine, signalClearance, redSignalClearance } from '../src/signals.js';
test('stop before crossing with bumper clearance for cars and buses', () => {
  const h = {
    signalPoint: [20, 0],
    p: [16, 0],
    back: 4,
    angle: 0,
    l: 0,
    w: 8,
    group: 0,
    offset: 0,
  };
  assignStopLine(h, [
    { p: [10, 0], l: 0, angle: 0 },
    { p: [18, 0], l: 1, angle: 0 },
  ]);
  assert.ok(Math.abs(h.stopLine[0] - 7.7) < 1e-8);
  const b = { x: 0, y: 2, l: 0, r: { angle: 0 } };
  assert.ok(Math.abs(signalClearance(b, h, 4.55) - 5.425) < 1e-8);
  assert.ok(Math.abs(signalClearance(b, h, 11) - 2.2) < 1e-8);
  assert.equal(redSignalClearance(b, [h], 0, 11), Infinity);
  assert.equal(redSignalClearance(b, [h], 25, 11), signalClearance(b, h, 11));
  assert.equal(signalClearance({ ...b, l: 1 }, h, 11), Infinity);
});
