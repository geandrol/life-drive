import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propCandidates, propClear, makeStreetProps, drawStreetProp } from '../src/street-props.js';
const r = { p: [0, 0], q: [200, 0], w: 6, l: 0, t: { highway: 'residential' } };
test('stable street props outside roadway and away from ends', () => {
  const p = propCandidates(r);
  assert.ok(p.length);
  assert.deepEqual(p, propCandidates(r));
  assert.ok(p.every((o) => Math.abs(o.y) > 3 && o.x >= 9 && o.x <= 191));
  assert.deepEqual(propCandidates({ ...r, l: 1 }), []);
  assert.deepEqual(propCandidates({ ...r, t: { sidewalk: 'no' } }), []);
});
test('reject blocked sites and crossing roads', () => {
  const p = propCandidates(r)[0];
  assert.equal(
    propClear(p, [r], () => false),
    true,
  );
  assert.equal(
    propClear(p, [r], () => true),
    false,
  );
  assert.equal(
    propClear(p, [{ p: [p.x, -20], q: [p.x, 20], w: 6, l: 0 }], () => false),
    false,
  );
  assert.deepEqual(
    makeStreetProps(
      [r],
      () => [r],
      () => true,
    ),
    [],
  );
});
test('draws all props with balanced canvas state', () => {
  let n = 0;
  const g = new Proxy(
    { save: () => n++, restore: () => n-- },
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  for (const type of ['lamp', 'utility', 'bin', 'bench', 'planter', 'sign', 'shelter'])
    drawStreetProp(g, { x: 0, y: 0, a: 0.4, type, seed: 1 }, 0.268);
  assert.equal(n, 0);
});
