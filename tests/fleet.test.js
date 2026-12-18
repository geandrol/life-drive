import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fleetColor, truckPaint, wantsPolice, LIVERIES, CAR_COLORS } from '../src/fleet.js';
import { busColor } from '../src/vehicle-art.js';

test('cores na proporção da frota brasileira: branco, prata e preto dominam', () => {
  const tally = {};
  for (let i = 0; i < 2000; i++) {
    const c = fleetColor(false, (i + 0.5) / 2000, 0.5);
    const name = CAR_COLORS.find((k) => k.tones.includes(c)).name;
    tally[name] = (tally[name] || 0) + 1;
  }
  assert.ok(tally.branco > tally.prata && tally.prata > tally.vermelho);
  assert.ok((tally.branco + tally.prata + tally.preto) / 2000 > 0.65);
  assert.ok(tally.amarelo < 20);
});

test('caminhões: empresas fictícias só nos tipos certos, ou cor lisa', () => {
  for (const l of LIVERIES)
    assert.ok(l.kinds.every((k) => ['boxtruck', 'delivery', 'tanker'].includes(k)));
  const a = truckPaint('tanker', 0.1, 0.0);
  assert.ok(a.livery && a.livery.kinds.includes('tanker'));
  assert.equal(truckPaint('boxtruck', 0.95, 0.2).livery, null);
  assert.equal(truckPaint('sedan', 0.1, 0.1).livery, null);
});

test('no máximo três viaturas ao mesmo tempo', () => {
  assert.ok(wantsPolice([], 0.01));
  assert.ok(!wantsPolice([], 0.5));
  assert.ok(!wantsPolice([{ model: 'police' }, { model: 'police' }, { model: 'police' }], 0.01));
});

test('ônibus nas cores das áreas da SPTrans', () => {
  assert.equal(busColor({ line: '4056-10' }), '#d21f2b'); // área 4, leste: vermelho
  assert.equal(busColor({ line: '3033-10' }), '#f7c600'); // área 3, nordeste: amarelo
  assert.equal(busColor({ line: '8000-10' }), '#f08a1c');
});
