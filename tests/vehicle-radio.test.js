import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VehicleRadio, shuffledTracks } from '../src/vehicle-radio.js';
import { scanStations } from '../tools/radio-catalog.mjs';
test('shuffle plays every track before repeating', () => {
  const a = shuffledTracks(10, 0, () => 0.4);
  assert.equal(new Set(a).size, 10);
  assert.notEqual(a[0], 0);
  assert.deepEqual(shuffledTracks(1, 0), [0]);
});
test('catalog keeps jingles separate from songs', () => {
  const root = mkdtempSync(join(tmpdir(), 'radio-'));
  try {
    mkdirSync(join(root, 'Rock Leste', 'vinhetas'), { recursive: true });
    writeFileSync(join(root, 'Rock Leste', 'a.opus'), '');
    writeFileSync(join(root, 'Rock Leste', 'vinhetas', 'v.opus'), '');
    const [s] = scanStations(root);
    assert.equal(s.tracks.length, 1);
    assert.equal(s.jingles.length, 1);
    assert.equal(s.jingles[0].url, '/musicas/Rock%20Leste/vinhetas/v.opus');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
test('alternating jingles are shuffled independently without immediate repeats', () => {
  const audio = {
    addEventListener() {},
    pause() {},
    play() {
      return Promise.resolve();
    },
    paused: true,
  };
  const radio = new VehicleRadio(audio, () => {});
  radio.stations = [
    {
      name: 'Rock',
      tracks: [{ url: 'a' }, { url: 'b' }],
      jingles: [{ url: 'x' }, { url: 'y' }, { url: 'z' }],
    },
  ];
  const seen = [];
  for (let i = 0; i < 6; i++) {
    radio.next();
    seen.push(radio.state().jingle);
    assert.ok(radio.state().jingle >= 0);
    radio.next();
    assert.equal(radio.state().jingle, -1);
  }
  assert.equal(new Set(seen.slice(0, 3)).size, 3);
  assert.equal(new Set(seen.slice(3)).size, 3);
  assert.notEqual(seen[2], seen[3]);
});
