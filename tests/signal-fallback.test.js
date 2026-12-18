import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignStopLine, signalClearance } from '../src/signals.js';
import { matchBusRoad } from '../src/roads.js';
test('without crosswalk stop 1.5 metres before visible signal', () => {
  const h = { signalPoint: [20, 0], p: [16, 0], back: 4, angle: 0, l: 0, w: 8 };
  assignStopLine(h, []);
  assert.deepEqual(h.stopLine, [14.5, 0]);
  assert.equal(signalClearance({ x: 7, y: 0, l: 0, a: 0 }, h, 11), 2);
});
test('bus matching rejects opposite one-way road', () => {
  const a = { p: [0, 0], q: [100, 0], w: 6, l: 0, t: { oneway: '-1' } },
    b = { ...a, p: [0, 3], q: [100, 3], t: { oneway: 'yes' } };
  assert.equal(matchBusRoad({ x: 50, y: 0, r: { angle: 0 } }, [a, b]), b);
});
