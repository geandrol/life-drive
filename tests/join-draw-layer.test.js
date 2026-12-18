import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roadJoinPatches, joinDrawLayer } from '../src/roads.js';

// Rua térrea (camada 0) de x=-50 a x=0 que continua como viaduto (camada 1) de x=0 a x=60.
const ground = { p: [-50, 0], q: [0, 0], w: 7, l: 0, t: {}, nodes: [1, 2] };
const bridge = { p: [0, 0], q: [60, 0], w: 8, l: 1, t: { bridge: 'yes' }, nodes: [2, 3] };
// Rua térrea que passa por baixo do viaduto, sem ligação com ele.
const under = { p: [30, -40], q: [30, 40], w: 7, l: 0, t: {}, nodes: [7, 8] };
const joins = roadJoinPatches([ground, bridge, under]);

test('join patch records lower level and upper width', () => {
  assert.equal(joins.length, 1);
  assert.equal(joins[0].l, 1);
  assert.equal(joins[0].from, 0);
  assert.equal(joins[0].wUp, 8);
});

test('vehicle on the ground road near the bridge join is drawn on the bridge layer', () => {
  for (const back of [0, 1, 3, 5, 6.5])
    assert.equal(joinDrawLayer(-back, 0, 0, joins), 1, `${back} m`);
  // ônibus é mais longo: sobe a uma distância maior
  assert.equal(joinDrawLayer(-9, 0, 0, joins, 5.5), 1);
});

test('vehicles away from the join, or under the bridge, keep their own layer', () => {
  assert.equal(joinDrawLayer(-15, 0, 0, joins), 0);
  assert.equal(joinDrawLayer(30, 0, 0, joins), 0, 'carro na rua de baixo, sob o viaduto');
  assert.equal(joinDrawLayer(1, 0, 1, joins), 1, 'carro já no viaduto');
  assert.equal(joinDrawLayer(0, 0, 0, []), 0);
});
