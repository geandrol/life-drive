import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pharmacyStyle, pharmacyStyles } from '../src/pharmacy.js';
import { findDoor, makeWorldRoom, worldWalkable } from '../src/world-interiors.js';
test('pharmacy has stable themes and shop fixtures', () => {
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
    door = findDoor(b, () => [{ p: [-10, 17], q: [30, 17], w: 6, l: 0 }]),
    p = { name: 'Farmácia A', kind: ['pharmacy'], p: [8, 6], interior: { building: b, door } };
  const r = makeWorldRoom(p);
  assert.equal(r.style, pharmacyStyle(p));
  assert.ok(r.fixtures.some((f) => f.type === 'rx-counter'));
  assert.ok(r.fixtures.some((f) => f.type === 'rx-shelf' || f.type === 'hygiene'));
  assert.ok(worldWalkable(r, ...door.inner));
  assert.equal(pharmacyStyles.length, 4);
  assert.ok(
    new Set(
      Array.from({ length: 20 }, (_, i) => pharmacyStyle({ ...p, name: 'Farmácia ' + i }).name),
    ).size > 1,
  );
});
