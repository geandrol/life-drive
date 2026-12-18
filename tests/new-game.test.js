import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vehicleCondition } from '../src/damage.js';
import { fuelState } from '../src/fuel.js';
import { code } from './source-text.js';

const source = code('src/game2d.js');

test('fresh session starts intact with 25 L', () => {
  const c = vehicleCondition();
  assert.equal(c.health, 100);
  assert.ok(Object.values(c.hits).every((v) => v === 0));
  assert.equal(fuelState().liters, 25);
  assert.ok(!source.includes('condition=vehicleCondition(JSON.parse'));
  assert.ok(!source.includes('fuel=fuelState(JSON.parse'));
});

test('explicit restart resets condition and fuel; reposition does not', () => {
  const reset = source.slice(
    source.indexOf('functionreset()'),
    source.indexOf('functionnewGame()'),
  );
  const start = source.slice(
    source.indexOf('functionnewGame()'),
    source.indexOf('functionobstacles()'),
  );
  assert.ok(reset.length > 0 && start.length > 0);
  assert.ok(!reset.includes('condition=vehicleCondition()'));
  assert.ok(start.includes('condition=vehicleCondition();fuel=fuelState()'));
  assert.ok(source.includes("$('reset').onclick=newGame"));
});
