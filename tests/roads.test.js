import { test } from 'node:test';
import assert from 'node:assert/strict';
import { directions, roadWidth, driveable, pickRoad, crossesExit } from '../src/roads.js';
import { collectSignals } from '../src/signals.js';
test('two-way default and explicit reverse', () => {
  assert.deepEqual(directions({ highway: 'residential' }), [1, -1]);
  assert.deepEqual(directions({ oneway: '-1' }), [-1]);
  assert.deepEqual(directions({ junction: 'roundabout', oneway: 'no' }), [1, -1]);
  assert.ok(roadWidth({ highway: 'residential', lanes: '1' }) >= 6);
});
test('specific vehicle access overrides generic restriction', () => {
  assert.equal(driveable({ highway: 'residential', access: 'no', motor_vehicle: 'yes' }), true);
  assert.equal(driveable({ highway: 'residential', motorcar: 'no' }), false);
});
const a = { p: [0, 0], q: [10, 0], nodes: [1, 2], id: 1, w: 7, l: 0, t: {} },
  b = { p: [10, 0], q: [10, 10], nodes: [2, 3], id: 2, w: 7, l: 0, t: {} },
  bridge = { ...b, nodes: [8, 9], l: 1 };
test('turn at connected road and reject unconnected bridge', () => {
  assert.equal(pickRoad(10, 2, a, [a, b]).s, b);
  assert.equal(pickRoad(10, 2, a, [a, bridge]).s, a);
});
test('signal positions follow actual approach not cardinal direction', () => {
  const data = {
    elements: [{ type: 'node', id: 2, lat: 0, lon: 10, tags: { highway: 'traffic_signals' } }],
  };
  const r = collectSignals(
    data,
    [a, b],
    (p) => [p.lon, p.lat],
    () => true,
  );
  assert.equal(r.heads.length, 2);
  assert.ok(r.heads.some((h) => h.p[0] === 6 && h.p[1] === 0));
  assert.ok(r.stopByArc.has('1:2'));
});
test('boundary touches do not create barriers', () => {
  const b = { crossings: () => [{ x: 0, y: 0 }], inside: (x, y) => y >= 0 };
  assert.equal(crossesExit(b, [-2, 0], [2, 0]).length, 0);
  assert.equal(crossesExit(b, [0, -2], [0, 2]).length, 1);
});
