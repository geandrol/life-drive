import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busColor, chooseModel, models } from '../src/vehicle-art.js';
test('area colors and known shared line', () => {
  assert.equal(busColor({ line: '4056-10' }), '#c52635');
  assert.equal(busColor({ line: '3033-10' }), '#eec12a');
  assert.notEqual(busColor({ line: '3063-10' }, 0), busColor({ line: '3063/10' }, 1));
  assert.equal(busColor({ line: '9999', routeColor: '123456' }), '#123456');
});
test('models have distinct dimensions and selection', () => {
  assert.notEqual(models.hatch[0], models.pickup[0]);
  assert.equal(chooseModel(true, 0.9), 'scooter');
  assert.equal(chooseModel(false, 0), 'hatch');
});
