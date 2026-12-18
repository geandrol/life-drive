import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weatherState, weatherTarget, stepWeather } from '../src/weather.js';
test('weather transitions and wetness dry gradually', () => {
  const w = weatherState();
  for (let i = 0; i < 100; i++) stepWeather(w, 0.2, 'rain');
  assert.ok(w.rain > 0.5 && w.wet > 0);
  const wet = w.wet;
  for (let i = 0; i < 1000; i++) stepWeather(w, 0.2, 'clear');
  assert.ok(w.rain < 0.01 && w.wet < wet);
  assert.equal(weatherTarget(100), 'rain');
});
test('storm produces bounded flashes', () => {
  const w = weatherState();
  let thunder = 0;
  for (let i = 0; i < 200; i++) {
    stepWeather(w, 0.2, 'storm');
    if (w.thunder) thunder++;
    assert.ok(w.flash >= 0 && w.flash <= 0.65);
  }
  assert.ok(thunder > 0);
});
