import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  collectCalming,
  bumpAhead,
  bumpJolt,
  afterBump,
  bumpSpeed,
} from '../src/traffic-calming.js';

const road = (p, q, nodes, t = { highway: 'residential' }) => ({ p, q, w: 7, l: 0, nodes, t });
const flat = (e) => [e.lon, e.lat];

test('lombada real no nó da rua, atravessando a pista, com placa antes', () => {
  const segments = [road([0, 0], [50, 0], [1, 2]), road([50, 0], [100, 0], [2, 3])];
  const data = {
    elements: [{ type: 'node', id: 2, lat: 0, lon: 50, tags: { traffic_calming: 'hump' } }],
  };
  const { bumps, signs } = collectCalming(data, segments, flat, () => true);
  assert.equal(bumps.length, 1);
  assert.deepEqual(bumps[0].p, [50, 0]);
  assert.equal(bumps[0].kind, 'hump');
  const warn = signs.filter((s) => s.type === 'bump');
  assert.equal(warn.length, 2, 'uma placa A-18 por sentido');
  assert.ok(
    warn.some((s) => Math.abs(s.x - 25) < 0.01) && warn.some((s) => Math.abs(s.x - 75) < 0.01),
  );
});

test('ilhas (traffic_calming=island) não viram lombada', () => {
  const segments = [road([0, 0], [50, 0], [1, 2])];
  const data = {
    elements: [{ type: 'node', id: 1, lat: 0, lon: 0, tags: { traffic_calming: 'island' } }],
  };
  assert.equal(collectCalming(data, segments, flat, () => true).bumps.length, 0);
});

test('PARE com direção do OSM só para quem chega naquele sentido', () => {
  const segments = [road([0, 0], [40, 0], [1, 2]), road([40, 0], [80, 0], [2, 3])];
  const data = {
    elements: [
      { type: 'node', id: 2, lat: 0, lon: 40, tags: { highway: 'stop', direction: 'forward' } },
    ],
  };
  const stops = collectCalming(data, segments, flat, () => true).signs.filter(
    (s) => s.type === 'stop',
  );
  assert.equal(stops.length, 1);
  assert.ok(stops[0].x < 40 && Math.abs(stops[0].a) < 0.01);
});

test('placa de velocidade máxima no começo da via, à direita', () => {
  const segments = [
    road([0, 0], [100, 0], [1, 2], { highway: 'secondary', maxspeed: '40', oneway: 'yes' }),
  ];
  const lim = collectCalming({ elements: [] }, segments, flat, () => true).signs;
  assert.equal(lim.length, 1);
  assert.equal(lim[0].limit, 40);
  assert.ok(lim[0].y > 0, 'à direita de quem vai para leste (y para baixo)');
});

test('passar rápido na lombada dá tranco e segura o carro', () => {
  assert.equal(bumpJolt('hump', 2), 0);
  assert.ok(bumpJolt('hump', 14) > 0.85);
  assert.equal(afterBump('hump', 3), 3);
  const v = afterBump('hump', 14);
  assert.ok(v < 14 && v >= bumpSpeed('hump'));
  assert.ok(bumpSpeed('table') > bumpSpeed('hump'));
});

test('lombada à frente é encontrada só no sentido do movimento', () => {
  const bumps = [{ id: 1, p: [20, 0], angle: 0, w: 7, kind: 'hump' }];
  assert.equal(Math.round(bumpAhead(bumps, 0, 0, 0).dist), 20);
  assert.equal(bumpAhead(bumps, 0, 0, Math.PI), null);
  assert.equal(bumpAhead(bumps, 0, 30, 0), null);
});
