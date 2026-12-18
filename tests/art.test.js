import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roofType, placeType, collectPlaces } from '../src/art.js';
test('explicit roof material wins', () =>
  assert.equal(roofType({ 'roof:material': 'metal' }, 1), 'metal'));
test('mapped fuel classified', () => assert.equal(placeType({ amenity: 'fuel' })[0], 'fuel'));
test('unmapped names never invented', () => {
  const a = collectPlaces(
    { elements: [{ type: 'node', lat: 1, lon: 2, tags: { amenity: 'fuel' } }] },
    (p) => [p.lon, p.lat],
    () => true,
  );
  assert.equal(a[0].named, false);
  assert.equal(a[0].name, 'Posto');
});
