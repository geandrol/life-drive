import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phase, approachGroup, collectSignals } from '../src/signals.js';
test('phases never both permit crossing', () => {
  for (let t = 0; t < 92; t += 0.1) assert.ok(!(phase(0, t) !== 'red' && phase(1, t) !== 'red'));
});
test('opposite directions share phase', () => {
  assert.equal(approachGroup(0), approachGroup(Math.PI));
  assert.notEqual(approachGroup(0), approachGroup(Math.PI / 2));
});
test('connected signal kept, far unconnected signal ignored', () => {
  const s = { nodes: [1, 2], p: [0, 0], q: [10, 0], w: 7, l: 0 };
  const data = {
    elements: [
      { type: 'node', id: 1, lat: 0, lon: 0, tags: { highway: 'traffic_signals' } },
      { type: 'node', id: 3, lat: 20, lon: 5, tags: { highway: 'traffic_signals' } },
    ],
  };
  const { lights } = collectSignals(
    data,
    [s],
    (p) => [p.lon, p.lat],
    () => true,
  );
  assert.equal(lights.size, 1);
  assert.ok(lights.has(1));
});
test('unconnected signal within 3 m of a road snaps to it', () => {
  const s = { nodes: [1, 2], p: [0, 0], q: [10, 0], w: 7, l: 0 };
  const data = {
    elements: [{ type: 'node', id: 3, lat: 2, lon: 5, tags: { highway: 'traffic_signals' } }],
  };
  assert.ok(
    collectSignals(
      data,
      [s],
      (p) => [p.lon, p.lat],
      () => true,
    ).lights.has(3),
  );
});
