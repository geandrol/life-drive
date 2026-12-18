import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineKind, engineFrame, engineProfile, mixTraffic } from '../src/engine-sound.js';
test('vehicle models map to distinct engine profiles', () => {
  for (const [v, k] of [
    [{ model: 'sedan' }, 'car'],
    [{ model: 'sport' }, 'sport'],
    [{ model: 'suv' }, 'suv'],
    [{ model: 'moto' }, 'moto'],
    [{ model: 'semi' }, 'truck'],
    [{ bus: true }, 'bus'],
    [{ train: true }, 'train'],
  ])
    assert.equal(engineKind(v), k);
  assert.notDeepEqual(engineProfile('car').harmonics, engineProfile('moto').harmonics);
  assert.ok(engineFrame('car', 0).freq < engineFrame('moto', 0).freq);
  assert.ok(engineFrame('car', 12, 1).freq > engineFrame('car', 0).freq);
});
test('traffic budget protects player engine and interior ambience', () => {
  const s = Array.from({ length: 8 }, (_, i) => ({ x: i, y: 0, model: 'sedan' }));
  const sum = (a) => a.reduce((s, n) => s + n.gain, 0);
  assert.ok(sum(mixTraffic(s, 0, 0, 'drive', true)) <= 0.0750001);
  assert.ok(sum(mixTraffic(s, 0, 0, 'walk', false)) > sum(mixTraffic(s, 0, 0, 'drive', true)));
  assert.ok(sum(mixTraffic(s, 0, 0, 'interior', false)) <= 0.0180001);
  assert.equal(mixTraffic([{ x: 100, y: 0 }], 0, 0, 'drive', true).length, 0);
});
