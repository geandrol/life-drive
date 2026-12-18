import { test } from 'node:test';
import assert from 'node:assert/strict';
import { railRoutes, railPosition, makeTrains, stepTrains, busRoad } from '../src/transit.js';
test('connected rail segments retain elevation', () => {
  const rails = [
    {
      t: { railway: 'rail' },
      p: [
        [0, 0],
        [100, 0],
      ],
      nodes: [1, 2],
      l: 0,
    },
    {
      t: { railway: 'rail' },
      p: [
        [100, 0],
        [200, 0],
      ],
      nodes: [2, 3],
      l: 1,
    },
  ];
  const r = railRoutes(rails)[0];
  assert.equal(r.length, 200);
  assert.equal(railPosition(r, 150).l, 1);
  assert.equal(railPosition(r, 150).x, 150);
  const t = makeTrains(rails);
  stepTrains(t, 0.1);
  assert.ok(t[0].d > 70);
});
test('buses avoid narrow service roads', () => {
  assert.equal(busRoad({ s: { w: 4, t: { highway: 'service' } } }), false);
  assert.equal(busRoad({ s: { w: 8, t: { highway: 'secondary' } } }), true);
});
