import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, markup } from './source-text.js';

test('startup waits for play and map preparation, offers higher zoom', () => {
  const g = code('src/game2d.js');
  const h = markup('index.html');
  assert.ok(g.includes('if(menuOpen||loading||document.hidden)'));
  assert.ok(g.includes('loadComplete=true;returntrue'));
  assert.ok(g.includes('Math.min(24,zoom*d)'));
  assert.ok(h.includes('id="play">Jogar'));
  assert.ok(h.includes('id="loading-progress"'));
  assert.ok(!g.includes('voidloadLogos();voidload();'));
});
