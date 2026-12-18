import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busColor, chooseModel, models } from '../src/vehicle-art.js';
test('area colors and known shared line', () => {
  assert.equal(busColor({ line: '4056-10' }), '#d21f2b');
  assert.equal(busColor({ line: '3033-10' }), '#f7c600');
  assert.notEqual(busColor({ line: '3063-10' }, 0), busColor({ line: '3063/10' }, 1));
  assert.equal(busColor({ line: '9999', routeColor: '123456' }), '#123456');
});
test('models have distinct dimensions and selection', () => {
  assert.notEqual(models.hatch[0], models.pickup[0]);
  assert.equal(chooseModel(true, 0.9), 'bike');
  assert.equal(chooseModel(true, 0.1), 'moto');
  assert.equal(chooseModel(false, 0), 'hatch');
});
import { tone, carShapes, carSprite } from '../src/car-sprites.js';
test('acabamento dos carros: tons, proporções e cache', () => {
  assert.equal(tone('#808080', 0), '#808080');
  assert.equal(tone('#808080', 1), '#ffffff');
  assert.equal(tone('#808080', -1), '#000000');
  for (const [m, s] of Object.entries(carShapes)) {
    assert.ok(models[m], m);
    const [rg, rs, re, wf] = s.glass;
    assert.ok(rg <= rs && rs < re && re < wf && wf < 1, m);
  }
  assert.equal(carSprite('sedan', 4.5, 1.8, '#356eab'), null, 'sem canvas no Node');
});
