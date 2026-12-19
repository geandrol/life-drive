import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isWaterway, isWaterArea, waterWidth, waterAt, concreteBanks } from '../src/water.js';

test('rios e córregos na superfície; galerias ficam de fora', () => {
  assert.ok(isWaterway({ waterway: 'river', name: 'Rio Itaquera' }));
  assert.ok(isWaterway({ waterway: 'stream' }));
  assert.ok(!isWaterway({ waterway: 'stream', tunnel: 'culvert' }));
  assert.ok(!isWaterway({ highway: 'residential' }));
  assert.ok(isWaterArea({ natural: 'water' }));
  assert.equal(waterWidth({ waterway: 'river' }), 9);
  assert.equal(waterWidth({ waterway: 'stream', width: '5' }), 5);
  assert.ok(concreteBanks({ waterway: 'river' }) && !concreteBanks({ waterway: 'stream' }));
});

test('não dá para atravessar a água (só pela ponte)', () => {
  const river = {
    kind: 'water',
    w: 9,
    p: [
      [0, 0],
      [100, 0],
    ],
    box: [0, 0, 100, 0],
  };
  assert.ok(waterAt([river], 50, 3));
  assert.equal(waterAt([river], 50, 8), null);
  assert.ok(waterAt([river], 50, 4.8, 0.5), 'corpo de quem anda conta');
  const lake = {
    kind: 'water',
    area: true,
    p: [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
    box: [0, 0, 10, 10],
  };
  assert.ok(waterAt([lake], 5, 5));
  assert.equal(waterAt([lake], 15, 5), null);
});
