import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectSignals } from '../src/signals.js';
import { collectPlaces } from '../src/art.js';
test('mapped signal without shared road node is matched to nearby surface road', () => {
  const segments = [
    { p: [0, 0], q: [30, 0], w: 8, l: 0, nodes: [1, 2], t: { highway: 'residential' } },
  ];
  const data = {
    elements: [{ type: 'node', id: 42, lat: 1, lon: 15, tags: { highway: 'traffic_signals' } }],
  };
  const s = collectSignals(
    data,
    segments,
    (p) => [p.lon, p.lat],
    () => true,
  );
  assert.equal(s.lights.size, 1);
  assert.equal(s.heads.length, 2);
  assert.ok(s.heads.every((h) => h.stopLine));
});
test('mapped facilities are recognized independently of district', () => {
  const data = {
    elements: [
      { type: 'node', lat: 1, lon: 2, tags: { amenity: 'library', name: 'Biblioteca' } },
      { type: 'node', lat: 40, lon: 50, tags: { amenity: 'car_repair', name: 'Oficina' } },
    ],
  };
  assert.equal(
    collectPlaces(
      data,
      (p) => [p.lon, p.lat],
      () => true,
    ).length,
    2,
  );
});
