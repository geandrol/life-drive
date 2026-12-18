import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playerSpeed } from '../src/terrain.js';

test('no toque: X acelera e o analógico só esterça', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /id="pad-x"[\s\S]*id="x-label"/);
  const game = readFileSync('src/game2d.js', 'utf8');
  const drive = game.slice(
    game.indexOf('let throttle = Math.max('),
    game.indexOf('steer = Math.max('),
  );
  assert.ok(
    drive.includes('padGas') && !drive.includes('stick.y'),
    'aceleração não vem do analógico',
  );
});

test('segurar o freio parado engata a ré', () => {
  let v = 0;
  for (let i = 0; i < 60; i++) v = playerSpeed(v, -1, false, 1 / 30, 0);
  assert.ok(v < -1);
});
