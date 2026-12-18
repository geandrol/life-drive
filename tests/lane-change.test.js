import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bypassOptions, laneClear, updateLaneChange, blockedFor } from '../src/lane-change.js';
import { followingGap } from '../src/vehicle-collision.js';
import { laneOffset } from '../src/roads.js';

const arc = (t, w) => ({ s: { t, w, l: 0 }, p: [0, 0], q: [300, 0], angle: 0, len: 300 });
const place = (b) => {
  const off = laneOffset(b.r.s.t, b.r.s.w) + (b.shift || 0);
  b.x = b.d;
  b.y = off;
};
// Simula o trânsito numa reta: segue o da frente, troca de faixa e passa.
function drive(road, others, seconds = 30) {
  const b = { r: road, d: 0, speed: 8, model: 'sedan', l: 0, stuck: 0 };
  place(b);
  let maxShift = 0;
  for (let i = 0; i < seconds * 30; i++) {
    const dt = 1 / 30;
    let target = 11,
      blocker = null;
    for (const t of others) {
      const gap = followingGap({ ...b, a: 0 }, t);
      if (!Number.isFinite(gap)) continue;
      if (gap < 4 || !blocker || gap < blocker.gap) blocker = { t, gap };
      target = Math.min(target, Math.max(0, (gap - 1.2) * 0.8));
    }
    const changing = updateLaneChange(b, dt, blocker, others, false);
    if (changing && b.bypass && blocker && blocker.gap > 1.5) target = Math.max(target, 2);
    b.speed += Math.max(-7 * dt, Math.min(3 * dt, target - b.speed));
    b.stuck = b.speed < 0.4 ? b.stuck + dt : 0;
    b.d += b.speed * dt;
    place(b);
    maxShift = Math.min(maxShift, b.shift);
  }
  return { b, maxShift };
}

test('rua de mão única com duas faixas: desvia do carro parado e volta para a faixa', () => {
  const road = arc({ highway: 'secondary', oneway: 'yes', lanes: '2' }, 7);
  const parked = { x: 60, y: laneOffset(road.s.t, 7), a: 0, model: 'sedan', speed: 0, l: 0 };
  const { b, maxShift } = drive(road, [parked]);
  assert.ok(maxShift < -2.5, 'foi para a faixa da esquerda');
  assert.ok(b.d > 150, 'passou o obstáculo e seguiu');
  assert.ok(Math.abs(b.shift) < 0.2, 'voltou para a sua faixa');
});

test('mão dupla: ultrapassa pela contramão só se estiver livre', () => {
  const road = arc({ highway: 'residential' }, 8);
  const parked = { x: 60, y: laneOffset(road.s.t, 8), a: 0, model: 'sedan', speed: 0, l: 0 };
  const free = drive(road, [parked]);
  assert.ok(free.b.d > 150, 'contramão livre: passou');
  // carro vindo na contramão, parado no corredor: não sai da faixa
  const oncoming = {
    x: 85,
    y: -laneOffset(road.s.t, 8),
    a: Math.PI,
    model: 'sedan',
    speed: 0,
    l: 0,
  };
  const blocked = drive(road, [parked, oncoming], 10);
  assert.ok(blocked.b.d < 60, 'esperou atrás do obstáculo');
});

test('rua estreita de uma faixa sem espaço: não inventa desvio', () => {
  assert.deepEqual(bypassOptions(arc({ highway: 'residential', oneway: 'yes' }, 3), 1.8), []);
});

test('fila de semáforo e ônibus no ponto não são obstáculo', () => {
  assert.equal(blockedFor({ r: {}, stuck: 0 }), false);
  assert.equal(blockedFor({ r: {}, stuck: 3 }), true);
  assert.equal(blockedFor({ route: {}, speed: 0 }), false);
  assert.equal(blockedFor({ speed: 0, model: 'sedan' }), true);
  const road = arc({ highway: 'secondary', oneway: 'yes', lanes: '2' }, 7);
  const b = { r: road, d: 0, x: 0, y: 1.75, speed: 0, model: 'sedan', l: 0, shift: 0 };
  assert.ok(laneClear(b, -3.5, []));
});
