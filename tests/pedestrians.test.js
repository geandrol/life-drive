import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sidewalk, walkingPaths } from '../src/pedestrians.js';
const s = { p: [0, 0], q: [30, 0], w: 8, l: 0, t: { highway: 'residential' } };
test('sidewalk is outside asphalt', () => {
  assert.equal(sidewalk(s, 1).p[1], 4.55);
  assert.equal(sidewalk(s, -1).p[1], -4.55);
});
test('no pedestrians on motorways or forbidden sidewalks', () => {
  assert.equal(
    walkingPaths(
      [
        { ...s, t: { highway: 'motorway' } },
        { ...s, t: { highway: 'residential', sidewalk: 'no' } },
      ],
      [],
      () => true,
    ).length,
    0,
  );
});
test('paths retain level and marked crossing', () => {
  const p = walkingPaths([{ ...s, l: 1 }], [{ p: [15, 0], angle: 0, w: 8, l: 1 }], () => true);
  assert.equal(p.length, 3);
  assert.ok(p.every((x) => x.l === 1));
  assert.equal(p[2].cross, true);
});
