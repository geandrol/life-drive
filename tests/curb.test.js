import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sidewalkAt,
  curbBump,
  sidewalkDrag,
  pedestrianInTheWay,
  hasSidewalk,
  SIDEWALK_WIDTH,
  SIDEWALK_MAX_SPEED,
} from '../src/curb.js';
import { scrapeDamage, vehicleCondition } from '../src/damage.js';

// Rua residencial de 7 m ao longo do eixo x; as calçadas ficam em |y| entre 3,5 e 4,6 m.
const street = { p: [0, 0], q: [100, 0], w: 7, l: 0, t: { highway: 'residential' } };
const highway = { p: [0, 40], q: [100, 40], w: 12, l: 0, t: { highway: 'trunk' } };
const noWalk = {
  p: [0, 80],
  q: [100, 80],
  w: 7,
  l: 0,
  t: { highway: 'residential', sidewalk: 'no' },
};
const bridge = { p: [0, 120], q: [100, 120], w: 7, l: 1, t: { highway: 'residential' } };
const roads = [street, highway, noWalk, bridge];

test('sidewalk band starts just past the asphalt and is SIDEWALK_WIDTH wide', () => {
  assert.equal(sidewalkAt(50, 3.6, roads), null, 'ainda no asfalto (folga de 0,2 m)');
  assert.equal(sidewalkAt(50, 3.9, roads).s, street);
  assert.equal(sidewalkAt(50, -(3.5 + SIDEWALK_WIDTH - 0.05), roads).s, street);
  assert.equal(sidewalkAt(50, 3.5 + SIDEWALK_WIDTH + 0.1, roads), null, 'grama além da calçada');
});

test('no sidewalk on trunk roads, roads tagged without one, or upper levels', () => {
  assert.ok(hasSidewalk(street));
  assert.ok(!hasSidewalk(highway) && !hasSidewalk(noWalk) && !hasSidewalk(bridge));
  assert.equal(sidewalkAt(50, 40 + 6.5, roads), null);
  assert.equal(sidewalkAt(50, 80 + 4, roads), null);
  assert.equal(sidewalkAt(50, 120 + 4, roads, 1), null);
});

test('a point on another road asphalt is not sidewalk', () => {
  const cross = { p: [50, -50], q: [50, 50], w: 7, l: 0, t: { highway: 'residential' } };
  assert.equal(sidewalkAt(51, 4, [street, cross]), null);
});

test('curb bump slows the car; light scratch only above walking speed', () => {
  const slow = curbBump(1.5);
  assert.equal(slow.damage, 0);
  assert.ok(slow.speed < 1.5 && slow.speed > 1);
  const city = curbBump(10);
  assert.ok(city.speed < 6 && city.damage > 0.5 && city.damage < 1.5);
  assert.ok(curbBump(40).damage <= 2.5, 'sempre leve');
  assert.ok(curbBump(-10).speed < 0, 'mantém o sentido na ré');
  const down = curbBump(5, false);
  assert.equal(down.damage, 0);
  assert.ok(down.speed < 5);
});

test('sidewalk drag brings speed down to the sidewalk limit smoothly', () => {
  let v = 15;
  const first = sidewalkDrag(v, 0.016);
  assert.ok(first < 15 && first > SIDEWALK_MAX_SPEED, 'sem parada brusca');
  for (let i = 0; i < 200; i++) v = sidewalkDrag(v, 0.016);
  assert.ok(Math.abs(v - SIDEWALK_MAX_SPEED) < 0.1);
  assert.equal(sidewalkDrag(4, 0.016), 4);
  assert.ok(sidewalkDrag(-15, 0.5) < 0);
});

test('pedestrians block the car on the sidewalk', () => {
  const people = [{ x: 10, y: 4, l: 0 }];
  assert.ok(pedestrianInTheWay(10.5, 4, people));
  assert.ok(!pedestrianInTheWay(14, 4, people));
  assert.ok(!pedestrianInTheWay(10.5, 4, people, 1));
});

test('scrape damage is a light, direct loss', () => {
  const c = vehicleCondition();
  assert.equal(scrapeDamage(c, 1.2), 1.2);
  assert.equal(c.health, 98.8);
  assert.equal(c.hits.front, 1.2);
  const almost = vehicleCondition({ health: 0.5 });
  assert.equal(scrapeDamage(almost, 2), 0.5);
});

test('surface: asphalt, then sidewalk, then open ground', async () => {
  const { surfaceAt } = await import('../src/curb.js');
  assert.equal(surfaceAt(50, 2, roads).kind, 'road');
  assert.equal(surfaceAt(50, 3.5 + SIDEWALK_WIDTH / 2, roads).kind, 'sidewalk');
  const grass = surfaceAt(50, 3.5 + SIDEWALK_WIDTH + 2, roads);
  assert.equal(grass.kind, 'ground');
  assert.equal(grass.s, null);
  // rua sem calçada: depois do asfalto já é terreno
  assert.equal(surfaceAt(50, 80 + 4, roads).kind, 'ground');
  // asfalto de outra via conta como rua, mesmo vindo da grama
  assert.equal(surfaceAt(50, 40 + 3, roads).s, highway);
});

test('the sidewalk is about two metres wide', () => {
  assert.ok(SIDEWALK_WIDTH >= 1.8 && SIDEWALK_WIDTH <= 2.5);
});

test('surface changes: curb from the road scratches, the rest only jolts', async () => {
  const { surfaceBump } = await import('../src/curb.js');
  for (const to of ['sidewalk', 'ground']) {
    const up = surfaceBump(10, 'road', to);
    assert.ok(up.speed < 6 && up.damage > 0.5 && up.damage <= 2.5, to);
  }
  for (const [a, b] of [
    ['sidewalk', 'ground'],
    ['ground', 'sidewalk'],
    ['ground', 'road'],
    ['sidewalk', 'road'],
  ]) {
    const j = surfaceBump(10, a, b);
    assert.equal(j.damage, 0, `${a}→${b}`);
    assert.ok(j.speed < 10 && j.speed > 8);
  }
  assert.deepEqual(surfaceBump(10, 'ground', 'ground'), { speed: 10, damage: 0 });
});
