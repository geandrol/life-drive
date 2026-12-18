import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPRITE_FOR_MODEL, recolorPixels, hexRgb, spriteImage } from '../src/vehicle-sprites.js';
import { models } from '../src/vehicle-art.js';

test('folha de sprites: todos os modelos mapeados existem e o JSON é coerente', () => {
  const meta = JSON.parse(readFileSync('public/sprites/vehicles.json', 'utf8'));
  assert.equal(meta.format, 'life-drive-sprites');
  assert.ok(meta.credit.includes('macrovector'));
  for (const [model, name] of Object.entries(SPRITE_FOR_MODEL)) {
    assert.ok(models[model], 'modelo ' + model);
    assert.ok(meta.sprites[name], 'sprite ' + name);
  }
  for (const s of Object.values(meta.sprites)) {
    assert.ok(s.w > 0 && s.h > 0 && s.length > 0 && s.width > 0);
    assert.ok(['white', 'hue', 'none'].includes(s.paint));
  }
  assert.ok(meta.sprites.bus && meta.sprites.train_head && meta.sprites.train_tail);
});

test('recolorir lataria branca mantém vidros escuros', () => {
  const px = [240, 240, 240, 255, 20, 22, 24, 255];
  recolorPixels(px, 'white', '#b7463b');
  assert.ok(px[0] > px[1] + 60, 'lataria ficou vermelha');
  assert.deepEqual(px.slice(4), [20, 22, 24, 255], 'vidro intacto');
});

test('recolorir lataria colorida troca a matiz e preserva o neutro', () => {
  const px = [230, 30, 30, 255, 220, 40, 40, 255, 128, 128, 128, 255];
  recolorPixels(px, 'hue', '#356eab');
  assert.ok(px[2] > px[0], 'vermelho virou azul');
  assert.deepEqual(px.slice(8), [128, 128, 128, 255]);
  assert.deepEqual(hexRgb('#ff8000'), [255, 128, 0]);
});

test('sem folha carregada (ou sem canvas) cai no desenho vetorial', () => {
  assert.equal(spriteImage('car', '#ffffff'), null);
});
