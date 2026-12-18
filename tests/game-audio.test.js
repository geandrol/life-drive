import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spatialSound, enginePitch, audioMix, GameAudio } from '../src/game-audio.js';
test('distance and stereo panning', () => {
  assert.equal(spatialSound(0, 0).gain, 1);
  assert.equal(spatialSound(65, 0).gain, 0);
  assert.ok(spatialSound(-20, 0).pan < 0);
  assert.ok(spatialSound(20, 0).pan > 0);
  assert.ok(spatialSound(10, 0).gain > spatialSound(30, 0).gain);
});
test('engine and ambient sound follow game state', () => {
  const s = { mode: 'drive', speed: 10, fuel: 25, health: 100, rain: 1 };
  assert.ok(enginePitch(15, 1) > enginePitch(0, 0));
  assert.ok(audioMix(s).engine > 0);
  assert.equal(audioMix({ ...s, fuel: 0 }).engine, 0);
  assert.equal(audioMix({ ...s, refueling: true }).engine, 0);
  assert.ok(audioMix({ ...s, mode: 'interior' }).rain < audioMix(s).rain);
});
test('safe before browser user gesture', () => {
  const a = new GameAudio();
  a.update({});
  a.silence();
  a.event('crash');
  a.toggle(false);
  assert.equal(a.enabled, false);
});
