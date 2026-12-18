import { test } from 'node:test';
import assert from 'node:assert/strict';
import { radarIcons } from '../src/gps.js';
import { secondaryAction } from '../src/gamepad.js';
test('B brakes only while driving', () => {
  assert.equal(secondaryAction('drive'), 'brake');
  for (const mode of ['walk', 'interior', 'ride']) assert.equal(secondaryAction(mode), 'cancel');
});
test('radar icons clipped to local circle, upright coordinates rotate with heading', () => {
  const o = {
    x: 0,
    y: 0,
    a: 0,
    z: 1,
    r: 100,
    places: [
      { p: [40, 0], kind: ['fuel'] },
      { p: [300, 0], kind: ['market'] },
      { p: [41, 0], kind: ['shop'] },
    ],
    stations: [{ p: [-50, 0] }],
    stops: [{ p: [0, 60] }],
    parked: { x: 0, y: -60 },
  };
  const icons = radarIcons(o);
  assert.ok(
    icons.some((i) => i.type === 'fuel' && Math.abs(i.p[0]) < 1e-8 && Math.abs(i.p[1] + 40) < 1e-8),
  );
  assert.ok(icons.some((i) => i.type === 'station'));
  assert.ok(icons.some((i) => i.type === 'bus'));
  assert.ok(icons.some((i) => i.type === 'car'));
  assert.ok(!icons.some((i) => i.type === 'market' || i.type === 'shop'));
  assert.ok(!radarIcons({ ...o, target: [40, 0] }).some((i) => i.type === 'fuel'));
});
