import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameHour, skyAt, clockText, DAY_SECONDS } from '../src/day-night.js';
test('clock advances, wraps and supports fixed modes', () => {
  assert.equal(gameHour(0), 8);
  assert.equal(gameHour(DAY_SECONDS), 8);
  assert.equal(gameHour(0, 'night'), 23);
  assert.equal(clockText(8.5), '08:30');
});
test('daylight and night are continuous', () => {
  assert.equal(skyAt(12).dark, 0);
  assert.equal(skyAt(23).day, 0);
  assert.equal(skyAt(23).lamps, true);
  assert.equal(skyAt(12).lamps, false);
  assert.ok(skyAt(18).warm > 0.9);
  assert.equal(skyAt(23).light.alpha, 0);
});
