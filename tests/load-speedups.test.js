import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeBoundary } from '../src/boundary.js';
import { pointInPolygon, nearPolygon, nearBox } from '../src/player.js';

// Gerador determinístico para os testes serem reproduzíveis.
const rng = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

test('banded boundary.inside matches the full point-in-polygon scan', () => {
  const data = JSON.parse(
    readFileSync(new URL('../public/maps/boundary-osm.json', import.meta.url), 'utf8'),
  );
  const boundary = makeBoundary(data, (p) => [p.lon * 100000, p.lat * 100000]);
  const xs = boundary.ring.map((p) => p[0]),
    ys = boundary.ring.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const rand = rng(7);
  const points = [];
  for (let i = 0; i < 20000; i++)
    points.push([x0 - 50 + rand() * (x1 - x0 + 100), y0 - 50 + rand() * (y1 - y0 + 100)]);
  // Casos de borda: y exatamente na altura de vértices e nos limites das faixas.
  for (const p of boundary.ring.slice(0, 500)) points.push([p[0] + 0.5, p[1]], [p[0] - 0.5, p[1]]);
  for (let y = y0; y <= y1; y += 25) points.push([(x0 + x1) / 2, y]);
  let insideCount = 0;
  for (const [x, y] of points) {
    const expected = pointInPolygon(x, y, boundary.ring);
    assert.equal(boundary.inside(x, y), expected, `ponto ${x},${y}`);
    if (expected) insideCount++;
  }
  assert.ok(insideCount > 1000 && insideCount < points.length - 1000);
  assert.equal(boundary.inside(NaN, NaN), false);
});

test('nearBox never rejects a point that nearPolygon accepts', () => {
  const rand = rng(11);
  for (let k = 0; k < 300; k++) {
    const cx = rand() * 100,
      cy = rand() * 100,
      n = 3 + Math.floor(rand() * 6);
    const poly = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        r = 2 + rand() * 8;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    const box = [
      Math.min(...poly.map((p) => p[0])),
      Math.min(...poly.map((p) => p[1])),
      Math.max(...poly.map((p) => p[0])),
      Math.max(...poly.map((p) => p[1])),
    ];
    for (let i = 0; i < 200; i++) {
      const x = cx - 15 + rand() * 30,
        y = cy - 15 + rand() * 30,
        r = [0.25, 0.3, 0.35, 0.4, 1.2][i % 5];
      if (nearPolygon(x, y, poly, r)) assert.ok(nearBox(box, x, y, r));
    }
  }
});
