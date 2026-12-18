import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServiceZones, zoneAt, serviceRoad, pumpBlocked } from '../src/service-zones.js';
import { vehicleCondition, impactDamage, powerFactor, repairVehicle } from '../src/damage.js';
test('service bay permits access and pump blocks', () => {
  const r = { p: [0, 0], q: [100, 0], w: 8, l: 0 },
    z = createServiceZones([{ kind: ['fuel'], p: [40, 12] }], [r], () => true);
  assert.equal(z.length, 1);
  assert.ok(zoneAt(z, ...z[0].center, 'fuel'));
  assert.equal(serviceRoad(z, ...z[0].center), r);
  assert.ok(pumpBlocked(z, ...z[0].pump));
  assert.equal(createServiceZones([{ kind: ['fuel'], p: [40, 12] }], [r], () => false).length, 0);
});
test('impact and repair', () => {
  const s = vehicleCondition();
  assert.equal(impactDamage(s, 1), 0);
  assert.ok(impactDamage(s, 12) > 0);
  assert.ok(powerFactor(s) < 1);
  repairVehicle(s, 100);
  assert.equal(s.health, 100);
  impactDamage(s, 100);
  assert.equal(powerFactor(s), 0);
});
