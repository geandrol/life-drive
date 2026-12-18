import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, markup } from './source-text.js';

test('slideshow uses compositor opacity and map preparation yields', () => {
  const g = code('src/game2d.js');
  const h = markup('index.html');
  assert.ok(g.includes('asyncfunctioningest'));
  assert.ok(g.includes('awaitingest(data)'));
  assert.ok(g.includes('awaityieldLoading'));
  assert.ok(h.includes('animation:loading-cycle25s'));
  assert.ok(g.includes('i*5-25'));
});
