import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { engineAssets, sampleRateFor, carBlend } from '../src/recorded-engines.js';
import { engineProfile, engineFrame } from '../src/engine-sound.js';
test('local engine samples and dynamic pitch', () => {
  for (const kind of ['car', 'moto', 'truck', 'bus']) {
    assert.ok(existsSync(new URL('../public/assets/audio/' + engineAssets[kind], import.meta.url)));
    assert.ok(
      sampleRateFor(kind, engineFrame(kind, 12, 1), engineProfile(kind)) >
        sampleRateFor(kind, engineFrame(kind, 0, 0), engineProfile(kind)),
    );
  }
  assert.equal(new Set(['car', 'moto', 'truck', 'bus'].map((k) => engineAssets[k])).size, 4);
});
test('car layers crossfade and keep truck separate', () => {
  const p = engineProfile('car');
  for (const f of [engineFrame('car', 0, 0), engineFrame('car', 12, 1)]) {
    const layers = carBlend('car', f, p);
    assert.ok(Math.abs(layers.reduce((s, l) => s + l.gain * l.gain, 0) - 1) < 1e-6);
    for (const l of layers)
      assert.ok(existsSync(new URL('../public/assets/audio/' + l.name, import.meta.url)));
  }
  assert.equal(engineAssets.truck, 'diesel-van.ogg');
});
