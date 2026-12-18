import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findDoor, makeWorldRoom, worldWalkable } from '../src/world-interiors.js';
test('door faces street and interior follows building polygon', () => {
  const b = {
      p: [
        [0, 0],
        [16, 0],
        [16, 12],
        [0, 12],
        [0, 0],
      ],
      box: [0, 0, 16, 12],
    },
    road = { p: [-10, 17], q: [30, 17], w: 6, l: 0 },
    door = findDoor(b, () => [road]);
  assert.ok(door);
  assert.equal(door.mid[1], 12);
  const r = makeWorldRoom({ kind: ['market'], name: 'Mercado', interior: { building: b, door } });
  assert.ok(worldWalkable(r, ...door.inner));
  assert.equal(worldWalkable(r, -1, 5), false);
  assert.ok(r.fixtures.length);
  for (const f of r.fixtures) {
    const center = f.frame
      ? f.frame.toWorld([f.x + f.w / 2, f.y + f.h / 2])
      : [f.x + f.w / 2, f.y + f.h / 2];
    assert.equal(worldWalkable(r, ...center), false, f.type);
  }
});
