import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBoundary } from '../src/boundary.js';
import { crossesExit } from '../src/roads.js';
test('combined boundary allows internal district crossing, preserves external limit', () => {
  const geometry = [
    [0, 0],
    [20, 0],
    [20, 10],
    [0, 10],
    [0, 0],
  ].map(([lon, lat]) => ({ lon, lat }));
  const b = makeBoundary(
    {
      coverage: ['Guaianases', 'Lajeado'],
      elements: [{ id: 3049443, type: 'relation', members: [{ role: 'outer', ref: 1, geometry }] }],
    },
    (p) => [p.lon, p.lat],
  );
  assert.ok(b.inside(5, 5) && b.inside(15, 5));
  assert.equal(crossesExit(b, [5, 5], [15, 5]).length, 0);
  assert.equal(crossesExit(b, [15, 5], [25, 5]).length, 1);
  assert.equal(b.coverage.length, 2);
});
