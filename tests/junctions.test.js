import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compatible,
  createJunctions,
  holdsJunction,
  releaseJunctions,
  requestJunction,
} from '../src/junctions.js';

// Cruzamento em "+" no nó N. y cresce para baixo: ângulo 0 = leste, π/2 = sul.
const arc = (angle, len = 40) => ({ angle, len, to: 'N' });
const fromWest = arc(0), // chega andando para leste
  fromEast = arc(Math.PI),
  fromNorth = arc(Math.PI / 2), // chega andando para sul
  toEast = arc(0),
  toWest = arc(Math.PI),
  toSouth = arc(Math.PI / 2),
  toNorth = arc(-Math.PI / 2);
const car = (r, nextArc) => ({ r, nextArc, d: r.len - 3 });

test('retos em sentidos opostos entram juntos', () => {
  assert.equal(
    compatible({ entry: fromWest, exit: toEast }, { entry: fromEast, exit: toWest }),
    true,
  );
});

test('ruas transversais se cruzam e não entram juntas', () => {
  assert.equal(
    compatible({ entry: fromWest, exit: toEast }, { entry: fromNorth, exit: toSouth }),
    false,
  );
});

test('mesma saída é conflito; mesma entrada é fila', () => {
  assert.equal(
    compatible({ entry: fromWest, exit: toSouth }, { entry: fromEast, exit: toSouth }),
    false,
  );
  assert.equal(
    compatible({ entry: fromWest, exit: toEast }, { entry: fromWest, exit: toNorth }),
    true,
  );
});

test('quem tem a vez segura o cruzamento até sair dele', () => {
  const j = createJunctions(),
    a = car(fromWest, toEast),
    b = car(fromNorth, toSouth);
  assert.equal(
    requestJunction(j, a, 0, () => false),
    true,
  );
  assert.equal(holdsJunction(j, a, 'N'), true);
  assert.equal(
    requestJunction(j, b, 0.1, () => false),
    false,
  );
  // a atravessa e anda além do começo da saída: libera
  a.r = toEast;
  a.d = 10;
  releaseJunctions(j, new Set([a, b]), 1);
  assert.equal(holdsJunction(j, a, 'N'), false);
  assert.equal(
    requestJunction(j, b, 1.1, () => false),
    true,
  );
});

test('não entra com fila parada na saída e libera quem some ou demora', () => {
  const j = createJunctions(),
    a = car(fromWest, toEast);
  assert.equal(
    requestJunction(j, a, 0, () => true),
    false,
  );
  assert.equal(
    requestJunction(j, a, 0, () => false),
    true,
  );
  releaseJunctions(j, new Set([a]), 16);
  assert.equal(holdsJunction(j, a, 'N'), false);
  requestJunction(j, a, 20, () => false);
  releaseJunctions(j, new Set(), 21);
  assert.equal(j.size, 0);
});
