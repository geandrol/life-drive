import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sunlight,
  shadowOffset,
  drawBuildingShadows,
  drawObjectShadow,
  drawPoleShadow,
  drawAmbientLight,
} from '../src/lighting.js';
test('shadow scales with height and elevation', () => {
  const l = sunlight(),
    a = shadowOffset(3, l),
    b = shadowOffset(6, l);
  assert.deepEqual(
    b,
    a.map((x) => x * 2),
  );
  assert.ok(Math.hypot(...shadowOffset(6, sunlight(125, 25))) > Math.hypot(...b));
  assert.ok(shadowOffset(0, l).every((n) => n === 0));
});
test('render helpers preserve canvas state', () => {
  let n = 0,
    fills = 0;
  const g = new Proxy(
    {
      save: () => n++,
      restore: () => n--,
      fill: () => fills++,
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  drawBuildingShadows(g, [
    {
      p: [
        [0, 0],
        [5, 0],
        [5, 5],
        [0, 5],
      ],
      t: { height: '6' },
    },
  ]);
  drawObjectShadow(g, 0, 0, 1, 4, 2, 1.4);
  drawPoleShadow(g, { x: 0, y: 0, type: 'lamp' });
  drawAmbientLight(g, 100, 100);
  assert.equal(n, 0);
  assert.ok(fills >= 2);
});
