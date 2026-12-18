import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeMap, decodeMap, stripUnused, MAP_FORMAT } from '../src/map-format.js';

const sample = {
  version: 0.6,
  generator: 'teste',
  coverage: ['Guaianases'],
  elements: [
    {
      type: 'node',
      id: 10,
      lat: -23.5424962,
      lon: -46.4167483,
      tags: { highway: 'traffic_signals' },
    },
    {
      type: 'way',
      id: 500,
      bounds: { minlat: -23.55, minlon: -46.42, maxlat: -23.54, maxlon: -46.41 },
      nodes: [10, 11, 9],
      geometry: [
        { lat: -23.5424962, lon: -46.4167483 },
        { lat: -23.5419663, lon: -46.4176452 },
        { lat: -23.5401, lon: -46.41 },
      ],
      tags: { highway: 'residential', name: 'Rua A' },
    },
    {
      type: 'way',
      id: 120,
      nodes: [1, 2, 3, 1],
      geometry: [
        { lat: -23.5, lon: -46.4 },
        { lat: -23.5001, lon: -46.4 },
        { lat: -23.5001, lon: -46.4001 },
        { lat: -23.5, lon: -46.4 },
      ],
      tags: { building: 'yes', height: '6' },
    },
    {
      type: 'way',
      id: 121,
      nodes: [4, 5],
      geometry: [
        { lat: -23.51, lon: -46.41 },
        { lat: -23.52, lon: -46.42 },
      ],
      tags: { building: 'yes', height: '6' },
    },
    {
      type: 'way',
      id: 900,
      nodes: [7, 8],
      geometry: [
        { lat: -23.6, lon: -46.5 },
        { lat: -23.61, lon: -46.51 },
      ],
    },
    {
      type: 'relation',
      id: 3,
      bounds: { minlat: 0, minlon: 0, maxlat: 1, maxlon: 1 },
      members: [],
      tags: { type: 'route' },
    },
  ],
};

test('round trip keeps every element, in order, with exact coordinates', () => {
  const decoded = decodeMap(JSON.parse(JSON.stringify(encodeMap(sample))));
  assert.deepEqual(decoded, stripUnused(sample));
  assert.deepEqual(
    decoded.elements.map((e) => e.type + e.id),
    sample.elements.map((e) => e.type + e.id),
  );
  assert.equal(decoded.elements[1].geometry[1].lat, -23.5419663);
});

test('drops only bounds and building node lists', () => {
  const decoded = decodeMap(encodeMap(sample));
  assert.ok(decoded.elements.every((e) => !('bounds' in e)));
  assert.deepEqual(decoded.elements[1].nodes, [10, 11, 9]);
  assert.equal(decoded.elements[2].nodes, undefined);
  assert.equal(decoded.elements[1].tags.name, 'Rua A');
});

test('shared tag sets are deduplicated but decoded as independent objects', () => {
  const compact = encodeMap(sample);
  assert.equal(compact.format, MAP_FORMAT);
  assert.equal(compact.tags.length, 2);
  const decoded = decodeMap(compact);
  decoded.elements[2].tags.height = '99';
  assert.equal(decoded.elements[3].tags.height, '6');
});

test('plain Overpass data passes through and unknown formats fail', () => {
  assert.equal(decodeMap(sample), sample);
  assert.throws(() => decodeMap({ format: 'outro' }));
  assert.throws(() => decodeMap({ ...encodeMap(sample), version: 99 }));
});

test('published map is in compact format with roads and buildings', () => {
  const compact = JSON.parse(
    readFileSync(new URL('../public/maps/guaianases.map.json', import.meta.url), 'utf8'),
  );
  assert.equal(compact.format, MAP_FORMAT);
  const data = decodeMap(compact);
  const ways = data.elements.filter((e) => e.type === 'way');
  assert.ok(ways.filter((e) => e.tags?.highway).length > 1000);
  assert.ok(ways.filter((e) => e.tags?.building).length > 50000);
  assert.deepEqual(data.coverage, ['Guaianases', 'Lajeado']);
});
