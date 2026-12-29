import test from 'node:test';
import assert from 'node:assert/strict';
import {
  carModel3d,
  CAR_MODELS_3D,
  dashes,
  height3d,
  openRing,
  ribbon,
  roofColor,
  signedArea,
  wallColor,
} from '../src/world3d-shapes.js';
import { models } from '../src/vehicle-art.js';

test('altura vem do mapa quando existe e é estimada pelo tipo quando não', () => {
  assert.equal(height3d({ height: '12' }), 12);
  assert.equal(height3d({ 'building:levels': '4' }), 4 * 2.9 + 0.4);
  for (let s = 0; s < 12; s++) {
    const h = height3d({ building: 'house' }, s);
    assert.ok(h >= 3 && h <= 9, 'casa de 1 a 3 lajes');
  }
  assert.ok(height3d({ building: 'apartments' }, 3) > 12);
});

test('cores de parede e telhado são cores CSS válidas e estáveis', () => {
  for (let s = 0; s < 30; s++) {
    assert.match(wallColor({ building: 'yes' }, s), /^#[0-9a-f]{6}$/);
    assert.equal(wallColor({ building: 'yes' }, s), wallColor({ building: 'yes' }, s));
  }
  assert.match(roofColor('clay', 1), /^#[0-9a-f]{6}$/);
});

test('faixa de rua tem a largura pedida dos dois lados', () => {
  const { left, right } = ribbon(
    [
      [0, 0],
      [10, 0],
      [10, 10],
    ],
    3,
  );
  assert.equal(left.length, 3);
  assert.deepEqual(
    left[0].map((n) => +n.toFixed(6)),
    [0, 3],
  );
  assert.deepEqual(
    right[0].map((n) => +n.toFixed(6)),
    [0, -3],
  );
  // na curva de 90°, a emenda fica a 3·√2 do centro
  assert.ok(Math.abs(Math.hypot(left[1][0] - 10, left[1][1]) - 3 * Math.SQRT2) < 1e-6);
});

test('traços da faixa central seguem o ritmo 3 m pintado, 4 m vazio', () => {
  const d = dashes(
    [
      [0, 0],
      [20, 0],
    ],
    3,
    4,
  );
  assert.equal(d.length, 3);
  assert.deepEqual(d[1], [
    [7, 0],
    [10, 0],
  ]);
});

test('contorno: área com sinal e anel aberto', () => {
  const sq = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
    [0, 0],
  ];
  assert.equal(openRing(sq).length, 4);
  assert.equal(signedArea(openRing(sq)), 1);
});

test('todo carro do jogo tem modelo 3D; motos e bicicletas ficam como forma simples', () => {
  for (const m of Object.keys(models)) {
    if (['moto', 'scooter', 'cruiser', 'sportbike', 'trail', 'bike'].includes(m))
      assert.equal(carModel3d(m), null);
    else assert.ok(CAR_MODELS_3D.includes(carModel3d(m)), m);
  }
});
