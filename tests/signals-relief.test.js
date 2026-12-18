import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phase, collectSignals, syncJunctions } from '../src/signals.js';
import { canCross } from '../src/pedestrians.js';
import { chevrons, inclineLevel, buildSlopeMarks } from '../src/slope-marks.js';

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

test('setas de ladeira seguem a inclinação e apontam para o alto', () => {
  assert.equal(chevrons(0.05), 0);
  assert.equal(chevrons(-0.09), 1);
  assert.equal(chevrons(0.13), 2);
  assert.equal(chevrons(0.2), 3);
  assert.equal(inclineLevel(0.01), 'flat');
  assert.equal(inclineLevel(-0.05), 'mild');
  assert.equal(inclineLevel(0.1), 'steep');
  assert.equal(inclineLevel(0.15), 'very');
  // Rampa de 10 % subindo para leste (x crescente).
  const terrain = { x0: -100, y0: -100, step: 10, width: 41, height: 41, values: [] };
  for (let j = 0; j < 41; j++) for (let i = 0; i < 41; i++) terrain.values.push(800 + i);
  const marks = buildSlopeMarks(
    [
      road(1, [100, 0], [0, 0], [1, 2], { highway: 'residential' }),
      road(2, [0, 50], [100, 50], [3, 4], { highway: 'service', service: 'driveway' }),
    ],
    terrain,
  );
  assert.ok(marks.length > 3);
  assert.ok(
    marks.every((m) => m.n === 1 && Math.cos(m.angle) > 0.99),
    'para leste, morro acima',
  );
  assert.ok(
    marks.every((m) => m.y === 0),
    'acessos de serviço sem setas',
  );
});
