import { test } from 'node:test';
import assert from 'node:assert/strict';
import { damageMarker, drawDamageMarker } from '../src/damage-marker.js';
import { vehicleCondition, impactDamage, repairVehicle } from '../src/damage.js';
test('marker tracks damage and repair without misleading rounding', () => {
  const s = vehicleCondition();
  assert.equal(damageMarker(s).label, '100%');
  impactDamage(s, 3);
  assert.equal(damageMarker(s).label, '99%');
  assert.equal(damageMarker({ health: 0.1 }).label, '1%');
  repairVehicle(s, 100);
  assert.equal(damageMarker(s).label, '100%');
  assert.equal(damageMarker({ health: 0 }).label, '0%');
  assert.equal(damageMarker(null), null);
});
test('marker renders owned vehicle and only damaged traffic', () => {
  let calls = 0;
  const g = new Proxy(
    { fillText: () => calls++ },
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  drawDamageMarker(g, 0, 0, 5, { health: 100 });
  assert.equal(calls, 0);
  drawDamageMarker(g, 0, 0, 5, { health: 100 }, { owned: true });
  drawDamageMarker(g, 0, 0, 5, { health: 50 });
  assert.equal(calls, 2);
});
