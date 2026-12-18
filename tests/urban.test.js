import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signage, attachSigns } from '../src/urban.js';
test('commercial brand is fictional', () => {
  const s = signage({ kind: ['fuel'], name: 'Marca real' });
  assert.equal(s.name, 'ViaCheia');
  assert.equal(s.fiction, true);
});
test('roof sign only fits containing footprint', () => {
  const b = {
    kind: 'building',
    box: [0, 0, 20, 10],
    p: [
      [0, 0],
      [20, 0],
      [20, 10],
      [0, 10],
    ],
  };
  const o = { p: [10, 5], kind: ['market'], name: 'Mercado' };
  attachSigns([o], new Map([['0,0', [b]]]));
  assert.equal(b.sign.name, 'BairroMax');
  assert.equal(o.roofSign, true);
});

test('real mapped brand takes precedence', () => {
  const s = signage({
    kind: ['market'],
    name: 'Loja local',
    brand: 'Marca cadastrada',
    named: true,
  });
  assert.equal(s.name, 'Marca cadastrada');
  assert.equal(s.fiction, false);
});
test('real mapped name retained without brand', () =>
  assert.equal(
    signage({ kind: ['food'], name: 'Restaurante local', named: true }).name,
    'Restaurante local',
  ));
