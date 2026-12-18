import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fuelState,
  consumeFuel,
  fillFuel,
  fuelStatus,
  nearestFuel,
  canRefuel,
} from '../src/fuel.js';
test('fuel consumption increases with grade and throttle', () => {
  const a = fuelState(),
    b = fuelState();
  consumeFuel(a, { distance: 1000, dt: 60, speed: 12 });
  consumeFuel(b, { distance: 1000, dt: 60, speed: 12, throttle: 1, slope: 0.12 });
  assert.ok(b.liters < a.liters && a.liters < 25);
});
test('tank clamps, reserve and empty', () => {
  const f = fuelState({ liters: 1 });
  assert.equal(fuelStatus(f), 'low');
  consumeFuel(f, { distance: 1e6 });
  assert.equal(fuelStatus(f), 'empty');
  fillFuel(f, 100);
  assert.equal(f.liters, 50);
  assert.equal(fuelStatus(f), 'normal');
  assert.equal(fuelState({ liters: -1 }).liters, 0);
  assert.equal(fuelState({ liters: '25' }).liters, 25);
});
test('refueling requires stationary car on surface near a fuel station', () => {
  const s = nearestFuel(
    [
      { kind: ['fuel'], p: [10, 0] },
      { kind: ['shop'], p: [0, 0] },
    ],
    0,
    0,
    24,
  );
  assert.equal(s.distance, 10);
  assert.ok(canRefuel('drive', 0, 0, s));
  assert.ok(!canRefuel('walk', 0, 0, s));
  assert.ok(!canRefuel('drive', 1, 0, s));
  assert.ok(!canRefuel('drive', 0, 1, s));
  assert.equal(nearestFuel([{ kind: ['fuel'], p: [30, 0] }], 0, 0, 24), null);
});
