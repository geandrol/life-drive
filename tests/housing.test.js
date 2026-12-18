import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  housePrice,
  housingState,
  acquire,
  advanceHousing,
  storeCar,
  retrieveCar,
  MONTH_SECONDS,
} from '../src/housing.js';
test('prices scale and rent charges monthly while purchased property persists', () => {
  assert.ok(housePrice(150).price > housePrice(50).price);
  const s = housingState({ cash: 200000 });
  assert.equal(acquire(s, { id: 'r', offer: 'rent', rent: 600 }), null);
  assert.equal(acquire(s, { id: 'b', offer: 'sale', price: 90000 }), null);
  advanceHousing(s, MONTH_SECONDS);
  assert.equal(s.cash, 108800);
  assert.ok(s.contracts.b);
  assert.equal(acquire(s, { id: 'b', offer: 'sale', price: 90000 }), 'Imóvel já contratado');
});
test('garage stores the single player vehicle without duplication', () => {
  const s = housingState();
  assert.equal(storeCar(s, 'h', {}), false);
  acquire(s, { id: 'h', offer: 'rent', rent: 600 });
  assert.equal(storeCar(s, 'h', { liters: 12 }), true);
  assert.equal(storeCar(s, 'h', {}), false);
  assert.deepEqual(retrieveCar(s, 'h'), { liters: 12 });
  assert.equal(retrieveCar(s, 'h'), null);
});
