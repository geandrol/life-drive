import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipToRoads, ringArea } from '../src/clip-buildings.js';

const road = { p: [0, 0], q: [100, 0], w: 8, l: 0, t: { highway: 'residential' } };

test('casa que avança sobre o asfalto é recortada na borda da via', () => {
  // casa de 10 × 10 m que entra 2 m no asfalto (borda em y = 4)
  const house = [
    [40, 2],
    [50, 2],
    [50, 12],
    [40, 12],
    [40, 2],
  ];
  const res = clipToRoads(house, [road], 0.15);
  assert.ok(res);
  const ys = res.p.map((p) => p[1]);
  assert.ok(Math.min(...ys) >= 4.15 - 1e-6, 'nada sobrou no asfalto');
  assert.ok(Math.abs(Math.abs(ringArea(res.p)) - 10 * (12 - 4.15)) < 0.1);
});

test('casa longe da rua, viela de pedestre e ponte não são recortadas', () => {
  const house = [
    [40, 10],
    [50, 10],
    [50, 20],
    [40, 20],
    [40, 10],
  ];
  assert.equal(clipToRoads(house, [road]), null);
  const over = [
    [40, -2],
    [50, -2],
    [50, 8],
    [40, 8],
    [40, -2],
  ];
  assert.equal(clipToRoads(over, [{ ...road, t: { highway: 'footway' } }]), null);
  assert.equal(clipToRoads(over, [{ ...road, l: 1 }]), null);
});

test('margem por trecho: calçada fica visível', () => {
  const house = [
    [40, 4.5],
    [50, 4.5],
    [50, 14],
    [40, 14],
    [40, 4.5],
  ];
  const res = clipToRoads(house, [road], () => 1.5);
  assert.ok(res && Math.min(...res.p.map((p) => p[1])) >= 5.5 - 1e-6);
});
