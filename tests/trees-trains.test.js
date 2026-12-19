import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lineColor, makeTrains } from '../src/transit.js';

test('trens nas cores oficiais das linhas', () => {
  assert.equal(lineColor('Linha 11 - Coral'), '#f04e23');
  assert.equal(lineColor('Linha 12 - Safira'), '#083e89');
  assert.equal(lineColor('ramal sem nome'), null);
  const rail = {
    t: { railway: 'rail', name: 'Linha 11 - Coral' },
    p: [
      [0, 0],
      [400, 0],
    ],
    l: 0,
  };
  const [train] = makeTrains([rail]);
  assert.equal(train.line, 'Linha 11 - Coral');
  assert.equal(train.color, '#f04e23');
});

test('árvores e arbustos seguram o carro e o personagem', () => {
  const game = readFileSync('src/game2d.js', 'utf8');
  assert.match(
    game,
    /PLANT_SOLID = \{ broadleaf: [\d.]+, flowering: [\d.]+, palm: [\d.]+, shrub: [\d.]+ \}/,
  );
  assert.match(game, /vehicleHitsPlant\(X, Y, a, pv\.model\)\) return \{ blocked: 'tree' \}/);
  assert.match(game, /if \(plantAt2\(X, Y, body\)\) return true;/);
});
