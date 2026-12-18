import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cameraProjection,
  buildingHeight,
  roofLift,
  drawBuildingWalls,
} from '../src/camera-tilt.js';
test('15 degree orthographic projection and flat fallback', () => {
  const p = cameraProjection();
  assert.ok(Math.abs(p.groundY - Math.cos(Math.PI / 12)) < 1e-10);
  assert.ok(
    Math.abs(roofLift({ t: { height: '6 m' } }, p) * p.groundY - 6 * Math.sin(Math.PI / 12)) <
      1e-10,
  );
  assert.equal(roofLift({ t: {} }, cameraProjection(0)), 0);
  assert.equal(buildingHeight({ 'building:levels': '2' }), 6);
  assert.equal(buildingHeight({ height: '999' }), 24);
});
test('visible wall independent of polygon winding', () => {
  let n = 0;
  const g = new Proxy(
    { fill: () => n++ },
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  const p = [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ];
  drawBuildingWalls(g, { p }, 1);
  assert.equal(n, 1);
  drawBuildingWalls(g, { p: [...p].reverse() }, 1);
  assert.equal(n, 2);
  drawBuildingWalls(g, { p }, 0);
  assert.equal(n, 2);
});
