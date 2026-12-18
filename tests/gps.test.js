import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGPS, findGPS, mapClick, routeDistance } from '../src/gps.js';
const r = (p, q, a, b, t = {}) => ({ p, q, nodes: [a, b], t, l: 0 });
test('route follows connected streets, respects one way', () => {
  const g = buildGPS([r([0, 0], [100, 0], 1, 2, { oneway: 'yes' }), r([100, 0], [100, 100], 2, 3)]);
  const route = findGPS(g, [20, 0], [100, 80], 0);
  assert.equal(route.distance, 160);
  assert.ok(route.points.some((p) => p[0] === 100 && p[1] === 0));
  assert.equal(findGPS(g, [80, 0], [20, 0], 0), null);
});
test('disconnected roads do not produce imaginary route', () => {
  const g = buildGPS([r([0, 0], [100, 0], 1, 2), r([50, -50], [50, 50], 3, 4)]);
  assert.equal(findGPS(g, [10, 0], [50, 40], 0), null);
});
test('map click and remaining distance', () => {
  assert.deepEqual(mapClick({ x: 50, y: 80, zoom: 2 }, 200, 100, 120, 60), [60, 85]);
  assert.equal(
    routeDistance(
      [
        [0, 0],
        [100, 0],
      ],
      30,
      5,
    ).remaining,
    70,
  );
});
