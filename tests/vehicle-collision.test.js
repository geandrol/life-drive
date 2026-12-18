import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  vehicleBox,
  boxesOverlap,
  movingCollision,
  pointHitsVehicle,
  followingGap,
} from '../src/vehicle-collision.js';
const sedan = { x: 0, y: 0, a: 0, l: 0, model: 'sedan' };
test('adjacent lanes do not collide; bumpers do', () => {
  assert.equal(boxesOverlap(vehicleBox(sedan), vehicleBox({ ...sedan, y: 2 })), false);
  assert.equal(boxesOverlap(vehicleBox(sedan), vehicleBox({ ...sedan, x: 4.4 })), true);
  assert.equal(boxesOverlap(vehicleBox(sedan), vehicleBox({ ...sedan, x: 4.6 })), false);
});
test('vehicle sizes and rotation are respected', () => {
  const bus = { x: 0, y: 0, a: 0, bus: true, l: 0 };
  assert.equal(vehicleBox(bus).length, 9.9);
  assert.ok(pointHitsVehicle(4.8, 0, bus));
  assert.ok(!pointHitsVehicle(0, 2, bus));
  assert.ok(pointHitsVehicle(0, 4.8, { ...bus, a: Math.PI / 2 }));
  assert.ok(!pointHitsVehicle(5, 0, { ...bus, a: Math.PI / 2 }));
  assert.equal(boxesOverlap(vehicleBox(sedan), vehicleBox({ ...sedan, l: 1 })), false);
});
test('sweep catches passing through another vehicle; allows separating', () => {
  const other = { ...sedan, x: 8 };
  assert.equal(movingCollision(sedan, { ...sedan, x: 16 }, [other]), other);
  assert.equal(movingCollision({ ...sedan, x: 7 }, { ...sedan, x: 2 }, [other]), null);
  assert.equal(movingCollision(sedan, { ...sedan, x: 10 }, [{ ...other, y: 3 }]), null);
});
test('following uses bumper distances, not circular radius', () => {
  assert.ok(Math.abs(followingGap(sedan, { ...sedan, x: 6 }) - 1.45) < 1e-8);
  assert.equal(followingGap(sedan, { ...sedan, x: 6, y: 3 }), Infinity);
});
