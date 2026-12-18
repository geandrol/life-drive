import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeTerrain, altitude, grade } from '../src/terrain.js';
const t = makeTerrain({
  schema: 1,
  x0: 0,
  y0: 0,
  step: 10,
  width: 3,
  height: 3,
  values: [700, 710, 720, 700, 710, 720, 700, 710, 720],
});
test('bilinear altitude and direction', () => {
  assert.equal(altitude(t, 5, 5), 705);
  assert.equal(altitude(t, 20, 20), 720);
  assert.equal(altitude(t, -1, 5), null);
  assert.equal(grade(t, 10, 10, 0), 1);
  assert.equal(grade(t, 10, 10, Math.PI), -1);
  assert.equal(grade(t, 10, 10, 0, 1), null);
});

import { playerSpeed, slopeTarget, walkingSpeed, gravityOnSlope } from '../src/terrain.js';
test('ascending slows car and descending accelerates', () => {
  assert.ok(playerSpeed(8, 1, false, 0.1, 0.15) < playerSpeed(8, 1, false, 0.1, 0));
  assert.ok(playerSpeed(8, 1, false, 0.1, -0.15) > playerSpeed(8, 1, false, 0.1, 0));
  assert.equal(playerSpeed(0, 0, true, 0.1, -0.3), 0);
});
test('missing terrain is neutral and bus uphill slower', () => {
  assert.equal(gravityOnSlope(null), 0);
  assert.equal(slopeTarget(9, null, 'bus'), 9);
  assert.ok(slopeTarget(9, 0.15, 'bus') < slopeTarget(9, 0.15, 'car'));
  assert.ok(walkingSpeed(1.5, 0.15) < 1.5);
});

import { hillshade, contourSegments } from '../src/relief.js';
test('flat terrain has neutral lighting', () => assert.ok(Math.abs(hillshade(0, 0)) < 1e-9));
test('contours interpolate elevation crossings', () => {
  const t = { x0: 0, y0: 0, step: 10, width: 2, height: 2, values: [705, 715, 705, 715] };
  const lines = contourSegments(t);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].h, 710);
  assert.equal(lines[0].a[0], 5);
  assert.equal(lines[0].b[0], 5);
});
