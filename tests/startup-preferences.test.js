import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameAudio } from '../src/game-audio.js';
import { code, markup } from './source-text.js';

test('initial player volume and camera zoom match UI defaults', () => {
  const html = markup('index.html');
  const game = code('src/game2d.js');
  assert.equal(new GameAudio().volumes.player, 0.35);
  assert.match(html, /id="audio-player"[^>]*value="35"/);
  assert.ok(game.includes('v=0,zoom=14,last='));
  assert.ok(html.includes('id="zoom-value">14.0×'));
});
