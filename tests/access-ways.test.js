import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roadWidth, isAccessWay } from '../src/roads.js';
import { roadStyle } from '../src/road-art.js';
import { isCanopy } from '../src/art.js';
import { createServiceZones, canopyZone, ownLanes } from '../src/service-zones.js';

const seg = (p, q, t) => ({ p, q, t, w: roadWidth(t), l: 0, nodes: [1, 2] });

test('service ways are narrow accesses, not streets', () => {
  assert.ok(isAccessWay({ highway: 'service' }));
  assert.ok(!isAccessWay({ highway: 'residential' }));
  assert.equal(roadWidth({ highway: 'service', service: 'driveway' }), 3);
  assert.equal(roadWidth({ highway: 'service', service: 'parking_aisle' }), 4.2);
  assert.equal(roadWidth({ highway: 'service' }), 4);
  assert.ok(roadWidth({ highway: 'residential' }) > 6, 'ruas continuam iguais');
  assert.equal(roadWidth({ highway: 'service', width: '6' }), 6, 'largura do mapa vale');
});

test('accesses have no sidewalk or centre line, and driveways look like concrete', () => {
  const drive = roadStyle({ p: [[0, 0]], l: 0, t: { highway: 'service', service: 'driveway' } });
  assert.equal(drive.sidewalk, false);
  assert.equal(drive.access, true);
  assert.equal(drive.surface, 'cement');
  const street = roadStyle({ p: [[0, 0]], l: 0, t: { highway: 'residential' } });
  assert.equal(street.sidewalk, true);
  assert.equal(street.access, false);
});

test('canopies: roofs over pumps or carports, not the convenience store', () => {
  assert.ok(isCanopy({ building: 'roof' }));
  assert.ok(isCanopy({ building: 'carport' }));
  assert.ok(isCanopy({ amenity: 'fuel', building: 'yes' }));
  assert.ok(!isCanopy({ amenity: 'fuel', building: 'yes', shop: 'convenience' }));
  assert.ok(!isCanopy({ building: 'yes' }));
});

// Posto: área 30 × 20 m ao lado de uma rua, com uma pista interna passando no meio.
const street = seg([-50, -6], [80, -6], { highway: 'primary' });
const lane = seg([2, 0], [28, 0], { highway: 'service' });
lane.p = [2, 8];
lane.q = [28, 8];
const shape = [
  [0, 0],
  [30, 0],
  [30, 20],
  [0, 20],
  [0, 0],
];
const station = { kind: ['fuel'], p: [15, 10], shape, name: 'Posto' };
const free = () => true;

test('pump area goes along the real inner lane, inside the station area', () => {
  assert.deepEqual(ownLanes(station, [street, lane]), [lane]);
  const [z] = createServiceZones([station], [street, lane], free);
  assert.ok(z, 'tem área de bombas');
  assert.equal(z.road, lane);
  assert.ok(z.center[0] > 0 && z.center[0] < 30 && z.center[1] > 0 && z.center[1] < 20);
});

test('with a canopy, the pumps go under it', () => {
  const roof = {
    p: [
      [8, 4],
      [22, 4],
      [22, 12],
      [8, 12],
      [8, 4],
    ],
    box: [8, 4, 22, 12],
  };
  const [z] = createServiceZones([station], [street, lane], free, [roof]);
  assert.equal(z.canopy, roof);
  assert.ok(Math.abs(z.center[0] - 15) < 0.01 && Math.abs(z.center[1] - 8) < 0.01);
  assert.ok(z.u <= 6.6 && z.v <= 3.7, 'cabe embaixo da cobertura');
  assert.equal(
    canopyZone(
      station,
      {
        p: [
          [0, 0],
          [3, 0],
          [3, 2],
          [0, 2],
          [0, 0],
        ],
      },
      [street],
    ),
    null,
  );
});

test('no station is left without pumps: falls back to the lane itself', () => {
  // prédios em volta impedem a área ao lado da pista; sobra a própria pista
  const crowded = (x, y) => Math.abs(y - 8) < 2.3;
  const [z] = createServiceZones([station], [street, lane], crowded);
  assert.ok(z, 'tem área de bombas');
  assert.equal(z.road, lane);
});
