import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStop, rideOptions, ridePosition } from '../src/player-transit.js';
test('board only stopped bus at nearby point', () => {
  const s = { id: 'a', p: [0, 0], name: 'A' },
    b = {
      bus: true,
      x: 0,
      y: 0,
      l: 0,
      r: { angle: 0 },
      wait: 12,
      atStop: true,
      next: 1,
      route: { line: '123', destination: 'B', halt: [s] },
    };
  assert.equal(openStop(b), s);
  assert.equal(rideOptions([b], [], 0, 0).length, 1);
  assert.equal(rideOptions([b], [], 50, 0).length, 0);
  b.wait = 0;
  assert.equal(rideOptions([b], [], 0, 0).length, 0);
  assert.equal(ridePosition(b).x, 0);
});
