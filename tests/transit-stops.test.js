import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeClear } from '../src/bus-curb.js';
import { makeTrains, stepTrains } from '../src/transit.js';
import { collectStations } from '../src/passengers.js';
test('stationary following car does not deadlock bus', () => {
  const b = { x: 50, y: 3, l: 0, r: { angle: 0 } };
  assert.equal(mergeClear(b, [{ x: 42, y: 1, l: 0, speed: 0 }]), true);
  assert.equal(mergeClear(b, [{ x: 42, y: 1, l: 0, speed: 4 }]), false);
});
test('station near route start is served', () => {
  const t = makeTrains(
    [
      {
        t: { railway: 'rail' },
        p: [
          [0, 0],
          [500, 0],
        ],
        nodes: [1, 2],
        l: 0,
      },
    ],
    [{ id: 's', name: 'Estação', p: [20, 0] }],
  );
  let n = 0;
  stepTrains(t, 0.1, () => n++);
  assert.equal(n, 1);
  assert.equal(t[0].wait, 22);
});
test('station relation geometry recognized', () => {
  const s = collectStations(
    {
      elements: [
        {
          id: 1,
          tags: { railway: 'station' },
          members: [
            {
              geometry: [
                { lat: 1, lon: 2 },
                { lat: 1, lon: 4 },
              ],
            },
          ],
        },
      ],
    },
    (p) => [p.lon, p.lat],
    () => true,
  );
  assert.deepEqual(s[0].p, [3, 1]);
});
