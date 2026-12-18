import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phase, collectSignals, syncJunctions } from '../src/signals.js';
import { canCross } from '../src/pedestrians.js';
import { inclineLevel, terrainZoom } from '../src/incline.js';
import { pitchShade } from '../src/vehicle-art.js';

const road = (id, p, q, nodes, t = { highway: 'secondary' }) => ({
  id,
  p,
  q,
  w: 8,
  l: 0,
  nodes,
  t,
});
const flat = (p) => [p.lon, p.lat];

test('semáforos do mesmo cruzamento ficam sincronizados e coordenados', () => {
  // Cruzamento em +: o OSM marca um nó em cada aproximação, a 12 m do centro.
  const segments = [
    road(1, [-60, 0], [-12, 0], [10, 11]),
    road(2, [-12, 0], [12, 0], [11, 12]),
    road(3, [12, 0], [60, 0], [12, 13]),
    road(4, [0, -60], [0, -12], [20, 21]),
    road(5, [0, -12], [0, 12], [21, 22]),
  ];
  const data = {
    elements: [
      { type: 'node', id: 11, lat: 0, lon: -12, tags: { highway: 'traffic_signals' } },
      { type: 'node', id: 12, lat: 0, lon: 12, tags: { highway: 'traffic_signals' } },
      { type: 'node', id: 21, lat: -12, lon: 0, tags: { highway: 'traffic_signals' } },
    ],
  };
  const s = collectSignals(data, segments, flat, () => true);
  const lights = [...s.lights.values()];
  assert.equal(lights.length, 3);
  assert.equal(new Set(lights.map((o) => o.offset)).size, 1, 'um só ciclo');
  const ew = s.heads.filter((h) => Math.abs(Math.cos(h.angle)) > 0.9),
    ns = s.heads.filter((h) => Math.abs(Math.sin(h.angle)) > 0.9);
  assert.ok(ew.length && ns.length);
  for (let t = 0; t < 46; t += 0.5)
    for (const a of ew)
      for (const b of ns)
        assert.ok(
          !(phase(a.group, t, a.offset) === 'green' && phase(b.group, t, b.offset) === 'green'),
          'vias perpendiculares nunca verdes juntas',
        );
});

test('semáforos distantes continuam independentes', () => {
  const a = { id: 1, p: [0, 0], l: 0, axis: 0, offset: 1 },
    b = { id: 2, p: [300, 0], l: 0, axis: 1, offset: 2 };
  assert.equal(syncJunctions([a, b]).length, 2);
  assert.equal(b.offset, 2);
});

test('travessia semaforizada no meio da quadra vira semáforo de pedestre', () => {
  const segments = [road(1, [0, 0], [40, 0], [1, 2]), road(2, [40, 0], [80, 0], [2, 3])];
  const data = {
    elements: [
      {
        type: 'node',
        id: 2,
        lat: 0,
        lon: 40,
        tags: { highway: 'crossing', crossing: 'traffic_signals' },
      },
    ],
  };
  const s = collectSignals(data, segments, flat, () => true);
  assert.equal(s.crossings.length, 1);
  const [light] = s.lights.values();
  assert.ok(light.ped);
  assert.equal(s.heads.length, 2);
  assert.ok(s.heads.every((h) => h.group === 2));
  // carros: verde a maior parte do ciclo; pedestres só atravessam com os carros no vermelho
  const t0 = -light.offset;
  assert.equal(phase(2, t0 + 5, light.offset), 'green');
  assert.equal(phase(2, t0 + 40, light.offset), 'red');
  assert.equal(canCross({ light, angle: Math.PI / 2 }, t0 + 5), false);
  assert.equal(canCross({ light, angle: Math.PI / 2 }, t0 + 40), true);
});

test('travessia semaforizada junto a um cruzamento não cria semáforo extra', () => {
  const segments = [road(1, [0, 0], [20, 0], [1, 2]), road(2, [20, 0], [60, 0], [2, 3])];
  const data = {
    elements: [
      { type: 'node', id: 2, lat: 0, lon: 20, tags: { highway: 'traffic_signals' } },
      {
        type: 'node',
        id: 9,
        lat: 0,
        lon: 30,
        tags: { highway: 'crossing', crossing: 'traffic_signals' },
      },
    ],
  };
  const s = collectSignals(data, segments, flat, () => true);
  assert.equal([...s.lights.values()].filter((o) => o.ped).length, 0);
});

test('semáforo de rua da divisa vale mesmo poucos metros fora do distrito', () => {
  const segments = [road(1, [0, 0], [20, 0], [1, 2]), road(2, [20, 0], [60, 0], [2, 3])];
  const data = {
    elements: [{ type: 'node', id: 2, lat: 0, lon: 20, tags: { highway: 'traffic_signals' } }],
  };
  const s = collectSignals(data, segments, flat, () => false);
  assert.equal(s.lights.size, 1);
});

test('ladeira: indicador do painel, zoom da câmera e carro inclinado', () => {
  assert.equal(inclineLevel(0.01), 'flat');
  assert.equal(inclineLevel(-0.05), 'mild');
  assert.equal(inclineLevel(0.1), 'steep');
  assert.equal(inclineLevel(0.15), 'very');
  assert.equal(terrainZoom(800, 800), 1);
  assert.ok(terrainZoom(810, 800) > 1.1, 'subindo, o chão se aproxima');
  assert.ok(terrainZoom(790, 800) < 0.9, 'descendo, a câmera se afasta');
  assert.equal(terrainZoom(1000, 800), 1.16);
  // Na subida a frente do carro fica clara e a traseira escura.
  const stops = [];
  const g = {
    createLinearGradient: (x0, y0, x1) => ({
      x0,
      x1,
      addColorStop: (o, c) => stops.push([o, c]),
    }),
    beginPath() {},
    roundRect() {},
    fill() {},
  };
  pitchShade(g, 4, 2, 0.15);
  assert.ok(stops[0][1].startsWith('rgba(10') && stops[2][1].startsWith('rgba(255'));
  stops.length = 0;
  pitchShade(g, 4, 2, 0.01);
  assert.equal(stops.length, 0, 'plano: sem sombreamento');
});
