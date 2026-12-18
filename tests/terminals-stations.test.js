import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busOnly } from '../src/roads.js';
import { collectStations } from '../src/passengers.js';

test('pistas exclusivas de terminal de ônibus', () => {
  assert.ok(busOnly({ highway: 'service', psv: 'yes', oneway: 'yes' }));
  assert.ok(busOnly({ highway: 'service', psv: 'yes', motor_vehicle: 'no' }));
  assert.ok(busOnly({ highway: 'busway' }));
  assert.ok(busOnly({ highway: 'residential', bus: 'designated', access: 'no' }));
  assert.ok(!busOnly({ highway: 'service', service: 'parking_aisle' }));
  assert.ok(!busOnly({ highway: 'secondary', name: 'Rua Salvador Gianetti' }));
  assert.ok(!busOnly(undefined));
});

test('estação mapeada só como prédio (CPTM Guaianases) vira estação de trem', () => {
  const data = {
    elements: [
      {
        type: 'way',
        id: 153363214,
        tags: { building: 'train_station', name: 'Guaianases', train: 'yes' },
        geometry: [
          { lat: 0, lon: 0 },
          { lat: 0, lon: 10 },
          { lat: 10, lon: 10 },
          { lat: 10, lon: 0 },
        ],
      },
    ],
  };
  const s = collectStations(
    data,
    (p) => [p.lon, p.lat],
    () => true,
  );
  assert.equal(s.length, 1);
  assert.equal(s[0].name, 'Guaianases');
});
