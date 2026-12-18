import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  walkingPaths,
  buildWalkGraph,
  planWalk,
  canCross,
  pedestrianLimit,
} from '../src/pedestrians.js';
test('connected same-side sidewalks yield long routes without reversals', () => {
  const s = Array.from({ length: 8 }, (_, i) => ({
    p: [i * 25, 0],
    q: [(i + 1) * 25, 0],
    w: 7,
    l: 0,
    t: { highway: 'residential' },
    nodes: [i, i + 1],
  }));
  const g = buildWalkGraph(
    walkingPaths(s, [], () => true),
    () => true,
  );
  const p = planWalk(g.nodes[0], 100, 450, () => 0.5);
  assert.ok(p.total >= 100);
  assert.equal(new Set(p.route.map((x) => x.to.id)).size, p.route.length);
});
test('crossing phase blocks pedestrian when conflicting traffic green', () => {
  assert.equal(canCross({ angle: 0, light: { axis: 0, offset: 0 } }, 5), false);
  assert.equal(canCross({ angle: 0, light: { axis: 0, offset: 0 } }, 25), true);
});
test('vehicle brakes for active crossing', () =>
  assert.ok(pedestrianLimit({ x: 0, y: 0, l: 0 }, [{ x: 4, y: 0, l: 0, crossing: true }], 0) < 3));

test('coincident sidewalk endpoints remain connected without crossing the street', () => {
  const s = [
    { p: [0, 0], q: [25, 0], w: 7, l: 0, t: { highway: 'residential' }, nodes: [1, 2] },
    { p: [25, 0], q: [50, 0], w: 7, l: 0, t: { highway: 'residential' }, nodes: [2, 3] },
  ];
  const g = buildWalkGraph(
    walkingPaths(s, [], () => true),
    () => true,
  );
  const r = planWalk(g.nodes[0], 100, 450, () => 0.5);
  assert.ok(r.total >= 50);
  assert.ok(r.route.every((x) => x.from.p[1] === x.to.p[1]));
});
