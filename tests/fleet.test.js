import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseModel,
  models,
  modelAllowed,
  vehicleGap,
  reservedWaterModels,
} from '../src/vehicle-art.js';
test('heavy trucks only use wide main roads', () => {
  assert.equal(modelAllowed('semi', { w: 6, t: { highway: 'residential' } }), false);
  assert.equal(modelAllowed('semi', { w: 12, t: { highway: 'primary' } }), true);
  assert.equal(chooseModel(false, 0.999, { w: 12, t: { highway: 'primary' } }), 'semi');
  assert.ok(
    vehicleGap({ model: 'semi' }, { model: 'sedan' }) >
      vehicleGap({ model: 'sedan' }, { model: 'sedan' }),
  );
  assert.ok(Object.keys(models).length >= 20);
});
test('water models reserved separately', () => {
  assert.equal(reservedWaterModels.length, 5);
  assert.ok(reservedWaterModels.every((m) => !(m in models)));
});
