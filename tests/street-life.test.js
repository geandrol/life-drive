import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crowdFactor, makePeople, updateIdlers } from '../src/pedestrians.js';
import { isOpen, STORE_STYLES, frontGeometry } from '../src/storefront.js';

test('streets are busiest at rush hour, nearly empty at dawn, emptier in the rain', () => {
  assert.ok(crowdFactor(8) > crowdFactor(13));
  assert.ok(crowdFactor(18) > crowdFactor(13));
  assert.ok(crowdFactor(3) < 0.3);
  assert.ok(crowdFactor(18, 1) < crowdFactor(18, 0) * 0.6);
});

test('opening hours depend on the kind of place', () => {
  assert.ok(isOpen(STORE_STYLES.bakery, 6.5));
  assert.ok(!isOpen(STORE_STYLES.shop, 6.5));
  assert.ok(isOpen(STORE_STYLES.bar, 23) && isOpen(STORE_STYLES.bar, 1));
  assert.ok(!isOpen(STORE_STYLES.bar, 12));
  assert.ok(isOpen(STORE_STYLES.fuel, 3));
  assert.ok(!isOpen(STORE_STYLES.bank, 17));
});

// Padaria num prédio 12 × 10 com a porta na parede de baixo (y = 0), virada para a rua.
const building = {
  p: [
    [0, 0],
    [12, 0],
    [12, -10],
    [0, -10],
    [0, 0],
  ],
};
const door = { mid: [6, 0], n: [0, 1], angle: 0, score: 4, inner: [6, -0.95], outer: [6, 0.95] };
const bakery = {
  name: 'Padaria Teste',
  kind: ['shop'],
  sub: 'bakery',
  p: [6, -5],
  interior: { building, door },
};

test('outdoor tables come with four seats each, on the street side', () => {
  const f = frontGeometry(building, door, STORE_STYLES.bakery);
  assert.ok(f.tables.length >= 2);
  for (const t of f.tables) {
    assert.equal(t.seats.length, 4);
    assert.ok(t.p[1] > 2, 'mesa fora do prédio, na calçada');
  }
  assert.equal(
    frontGeometry(building, { ...door, score: 1 }, STORE_STYLES.bakery).tables.length,
    0,
  );
});

test('open places get people at the door and at the tables; stable while nothing changes', () => {
  const state = makePeople();
  const front = frontGeometry(building, door, STORE_STYLES.bakery);
  const info = () => ({ open: true, front });
  updateIdlers(state, [bakery], 6, 5, 8, 0, info);
  assert.ok(state.idle.length > 0);
  assert.ok(state.idle.some((p) => p.seated));
  assert.ok(
    state.idle.every((p) => p.y > 0),
    'ninguém dentro do prédio',
  );
  const first = state.idle;
  updateIdlers(state, [bakery], 6, 5, 8.5, 0, info);
  assert.equal(state.idle, first, 'mesmas pessoas no mesmo bloco de horas');
});

test('rain clears the tables; closed places and far places have nobody', () => {
  const state = makePeople();
  const front = frontGeometry(building, door, STORE_STYLES.bakery);
  updateIdlers(state, [bakery], 6, 5, 8, 1, () => ({ open: true, front }));
  assert.ok(!state.idle.some((p) => p.seated));
  updateIdlers(state, [bakery], 6, 5, 23, 0, () => ({ open: false, front }));
  assert.equal(state.idle.length, 0);
  updateIdlers(state, [bakery], 600, 500, 9, 0, () => ({ open: true, front }));
  assert.equal(state.idle.length, 0);
});
