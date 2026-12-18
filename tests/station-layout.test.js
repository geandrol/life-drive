import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createServiceZones,
  lotClear,
  zoneAt,
  serviceRoad,
  pumpBlocked,
  stationPalette,
} from '../src/service-zones.js';
const r = { p: [0, 0], q: [100, 0], w: 8, l: 0 },
  cross = { p: [40, -30], q: [40, 30], w: 7, l: 0 };
test('station lot avoids all roads including intersecting ones', () => {
  const zones = createServiceZones(
    [{ kind: ['fuel'], p: [40, 14], brand: 'Shell' }],
    [r, cross],
    () => true,
  );
  assert.equal(zones.length, 1);
  const z = zones[0];
  assert.ok(lotClear(z.center, z.angle, z.u, z.v, [r, cross]));
  assert.ok(zoneAt(zones, ...z.center, 'fuel'));
  assert.equal(serviceRoad(zones, ...z.center), z.road);
  assert.ok(pumpBlocked(zones, ...z.pump));
  assert.equal(zoneAt(zones, 40, 0, 'fuel'), null);
  assert.equal(stationPalette(z.place).accent, '#c92c32');
});
test('reject footprint intersecting other street even if centre is clear', () => {
  assert.equal(lotClear([40, 12], 0, 6, 4, [r, cross]), false);
  assert.equal(lotClear([65, 12], 0, 6, 4, [r, cross]), true);
  assert.equal(createServiceZones([{ kind: ['fuel'], p: [40, 12] }], [r], () => false).length, 0);
});
test('driveway is narrow and lot remains separated from main road', () => {
  const [z] = createServiceZones([{ kind: ['fuel'], p: [50, 15] }], [r], () => true);
  assert.ok(z);
  assert.ok(z.driveHalf < z.u);
  const point = (u, v) => [
    z.center[0] + Math.cos(z.angle) * u - Math.sin(z.angle) * v,
    z.center[1] + Math.sin(z.angle) * u + Math.cos(z.angle) * v,
  ];
  assert.equal(serviceRoad([z], ...point(0, (-z.side * (z.v + z.access)) / 2)), r);
  assert.equal(serviceRoad([z], ...point(z.u - 0.3, (-z.side * (z.v + z.access)) / 2)), null);
  assert.ok(lotClear(z.center, z.angle, z.u, z.v, [r], 0.65));
});
