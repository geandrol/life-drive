import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildingStyle,
  visibleFacades,
  drawFacades,
  drawRoofDetails,
} from '../src/building-art.js';
const p = [
    [0, 0],
    [10, 0],
    [10, 8],
    [0, 8],
  ],
  o = { id: 22, p, box: [0, 0, 10, 8], t: { building: 'house' }, roof: 'clay' };
test('stable styles distinguish homes, shops, blocks and sheds', () => {
  assert.deepEqual(buildingStyle(o), buildingStyle(o));
  assert.equal(buildingStyle(o).kind, 'home');
  assert.equal(buildingStyle({ ...o, sign: {} }).kind, 'shop');
  assert.equal(buildingStyle({ ...o, t: { 'building:levels': '4' } }).kind, 'block');
  assert.equal(buildingStyle({ ...o, t: { building: 'warehouse' } }).kind, 'shed');
});
test('facade visible regardless of winding', () => {
  assert.equal(visibleFacades(p).length, 1);
  assert.equal(visibleFacades([...p].reverse()).length, 1);
});
test('render paths balanced and roof clipped', () => {
  let depth = 0,
    clips = 0;
  const g = new Proxy(
    { save: () => depth++, restore: () => depth--, clip: () => clips++ },
    { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true) },
  );
  drawFacades(g, o, 1.3, 5, buildingStyle(o));
  drawRoofDetails(g, o, 5, buildingStyle(o));
  assert.equal(depth, 0);
  assert.ok(clips >= 2);
});
