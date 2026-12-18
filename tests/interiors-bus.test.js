import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interiorFor, interiorWalkable } from '../src/interiors.js';
import { turnSpeed, busStep, smoothHeading, followLimit } from '../src/bus-motion.js';
test('interior fixture collision and exit', () => {
  const r = interiorFor({ kind: ['market'], name: 'Mercado' });
  assert.equal(interiorWalkable(r, 3.5, 4), false);
  assert.equal(interiorWalkable(r, 8, 10.8), true);
  assert.equal(interiorFor({ kind: ['station'] }), null);
});
test('bus brakes and slows on curves', () => {
  assert.ok(turnSpeed(Math.PI / 2) < 9);
  assert.ok(busStep(5, 0, 0.1) < 5);
  assert.ok(busStep(0, 9, 0.1, 0.2) < busStep(0, 9, 0.1, 0));
  assert.ok(Math.abs(smoothHeading(0, Math.PI / 2, 0.1)) <= 0.11 + 1e-9);
});
test('bus follows safely', () => {
  const b = { x: 0, y: 0, l: 0, r: { angle: 0 } };
  assert.equal(followLimit(b, { x: 7, y: 0, l: 0 }), 0);
  assert.equal(followLimit(b, { x: 7, y: 4, l: 0 }), Infinity);
});
