import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exchangePassengers } from '../src/passengers.js';
import { makeTrains, stepTrains } from '../src/transit.js';
test('only passengers with a later stop board and alight', () => {
  const a = { id: 'a', p: [0, 0] },
    b = { id: 'b', p: [100, 0] },
    state = { people: [{ stop: 'a' }] },
    v = {};
  assert.equal(exchangePassengers(v, a, [b], state, { edges: [] }, 40, () => 0).boarded, 1);
  assert.equal(exchangePassengers(v, b, [], state, { edges: [] }).alighted, 1);
  assert.equal(v.passengers.length, 0);
});
test('train pauses at mapped station', () => {
  const ts = makeTrains(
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
    [{ id: 's', p: [150, 0] }],
  );
  let count = 0;
  for (let i = 0; i < 1000 && !count; i++) stepTrains(ts, 0.1, () => count++);
  assert.equal(count, 1);
  assert.equal(ts[0].d, 150);
  assert.equal(ts[0].wait, 22);
});
