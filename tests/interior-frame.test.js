import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interiorFrame, fixtureContains } from '../src/interior-frame.js';
test('rotated furniture collision follows facade', () => {
  const n = [Math.SQRT1_2, Math.SQRT1_2],
    f = interiorFrame(
      {
        p: [
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
        ],
      },
      { mid: [5, 5], n },
    );
  const p = f.toWorld([2, 3]);
  assert.ok(fixtureContains({ x: 1, y: 2, w: 2, h: 2, frame: f }, ...p));
  assert.ok(Math.abs(f.toLocal(p)[0] - 2) < 1e-9);
});
