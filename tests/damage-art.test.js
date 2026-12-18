import { test } from 'node:test';
import assert from 'node:assert/strict';
import { damageStage, damageProfile, paintVehicleDamage } from '../src/vehicle-damage-art.js';
import { vehicleCondition, impactDamage, impactZone, repairVehicle } from '../src/damage.js';
import { models } from '../src/vehicle-art.js';
test('every nonzero damage shows immediately and stages progress', () => {
  assert.deepEqual([100, 99, 75, 50, 25, 0].map(damageStage), [0, 1, 2, 3, 4, 5]);
  const s = vehicleCondition();
  impactDamage(s, 3, 'left');
  assert.equal(damageStage(s.health), 1);
  assert.ok(damageProfile(s).areas.left > damageProfile(s).areas.front);
  repairVehicle(s, 100);
  assert.equal(damageStage(s.health), 0);
  assert.ok(Object.values(s.hits).every((n) => n === 0));
});
test('localized hit follows vehicle orientation and old saves migrate', () => {
  assert.equal(impactZone(0, 1, 0), 'front');
  assert.equal(impactZone(0, -1, 0), 'rear');
  assert.equal(impactZone(Math.PI / 2, 1, 0), 'left');
  assert.equal(impactZone(0, 0, 1), 'right');
  assert.equal(vehicleCondition({ health: 60 }).hits.front, 40);
});
test('damage renderer accepts every vehicle model and bus at every stage', () => {
  const noop = () => {},
    gradient = { addColorStop: noop },
    g = new Proxy(
      { createRadialGradient: () => gradient },
      { get: (o, k) => o[k] ?? noop, set: (o, k, v) => ((o[k] = v), true) },
    );
  for (const [m, [L, W]] of Object.entries({ ...models, bus: [11, 2.6] }))
    for (const health of [100, 99, 75, 50, 25, 0])
      assert.doesNotThrow(() => paintVehicleDamage(g, L, W, m, vehicleCondition({ health }), 1));
});
