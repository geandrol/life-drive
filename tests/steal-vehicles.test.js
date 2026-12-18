import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handling, withArticle, vehicleName } from '../src/handling.js';
import { playerSpeed } from '../src/terrain.js';
import { makeRider } from '../src/riders.js';
import { engineKind } from '../src/engine-sound.js';
import { models, isTwoWheel } from '../src/vehicle-art.js';
import { SPRITE_FOR_MODEL } from '../src/vehicle-sprites.js';

test('cada veículo tem seu jeito de andar', () => {
  assert.equal(handling('sedan').top, 23, 'o carro do jogador continua igual');
  assert.ok(handling('sportbike').accel > handling('sedan').accel);
  assert.ok(handling('semi').top < handling('sedan').top && handling('semi').steer < 1.2);
  assert.ok(handling('bike').top < 10);
  for (const m of Object.keys(models)) assert.ok(handling(m).accel > 0, m);
});

test('velocidade do jogador respeita o limite do veículo', () => {
  let v = 0;
  for (let i = 0; i < 600; i++) v = playerSpeed(v, 1, false, 1 / 30, 0, handling('bike'));
  assert.ok(v <= 9.001 && v > 8);
  v = 0;
  for (let i = 0; i < 600; i++) v = playerSpeed(v, 1, false, 1 / 30, 0);
  assert.ok(v <= 23.001 && v > 20, 'sem perfil, o sedã de sempre');
});

test('pilotos: homens e mulheres, estáveis por veículo, motoboy só em moto comum', () => {
  const riders = Array.from({ length: 400 }, (_, i) => makeRider(i, 'moto'));
  const women = riders.filter((r) => r.female).length;
  assert.ok(women > 120 && women < 220);
  assert.ok(riders.some((r) => r.box) && riders.some((r) => r.longHair));
  assert.deepEqual(makeRider(7, 'moto'), makeRider(7, 'moto'));
  assert.ok(Array.from({ length: 200 }, (_, i) => makeRider(i, 'sportbike')).every((r) => !r.box));
  assert.ok(Array.from({ length: 200 }, (_, i) => makeRider(i, 'bike')).some((r) => !r.helmet));
});

test('motos e bicicleta com sprite; bicicleta sem motor', () => {
  for (const m of ['moto', 'sportbike', 'cruiser', 'trail', 'scooter', 'bike']) {
    assert.ok(isTwoWheel(m) && SPRITE_FOR_MODEL[m], m);
  }
  assert.equal(engineKind({ model: 'bike' }), 'bike');
  assert.equal(engineKind({ model: 'moto' }), 'moto');
  assert.equal(withArticle('moto'), 'uma moto');
  assert.equal(withArticle('tanker'), 'um caminhão-tanque');
  assert.equal(vehicleName('police'), 'viatura');
});
