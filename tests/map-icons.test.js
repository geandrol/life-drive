import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapIcons } from '../src/map-icons.js';
test('map categories have distinct icons', () => {
  assert.equal(mapIcons.market, '🛒');
  assert.equal(mapIcons.bus, '🚏');
  assert.equal(mapIcons.station, '🚆');
  assert.equal(new Set(Object.values(mapIcons)).size, Object.keys(mapIcons).length);
});
