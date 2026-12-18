import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutRoom } from '../src/interior-layouts.js';
import { STORE_STYLES } from '../src/storefront.js';

// Sala retangular W × H; porta no meio da parede y = 0. Mesmas regras de makeWorldRoom:
// folga até a parede, distância entre peças e espaço livre na frente da porta.
function room(kind, W = 14, H = 18) {
  const fixtures = [];
  const put = (x, y, w, h, type) => {
    if (w <= 0 || h <= 0) return false;
    if (x - 0.45 < 0.15 || y - 0.45 < 0.15 || x + w + 0.45 > W - 0.15 || y + h + 0.45 > H - 0.15)
      return false;
    if (Math.hypot(x + w / 2 - W / 2, y + h / 2 - 0.95) < Math.hypot(w, h) / 2 + 1.35) return false;
    if (
      fixtures.some(
        (f) =>
          x < f.x + f.w + 0.75 && x + w + 0.75 > f.x && y < f.y + f.h + 0.75 && y + h + 0.75 > f.y,
      )
    )
      return false;
    fixtures.push({ x, y, w, h, type });
    return true;
  };
  const style = layoutRoom(kind, put, { box: [0, 0, W, H] });
  return { fixtures, style, types: new Set(fixtures.map((f) => f.type)) };
}

test('each establishment interior has its signature pieces', () => {
  const expect = {
    market: ['checkout', 'gondola', 'fridge'],
    bakery: ['bread-counter', 'oven', 'cafe-table'],
    butcher: ['meat-counter', 'cold-room', 'hooks'],
    hardware: ['counter', 'rack', 'pallet'],
    clothes: ['checkout', 'rack', 'fitting'],
    salon: ['salon-chair', 'wash'],
    bar: ['bar-counter', 'bar-table'],
    food: ['kitchen-line', 'dining', 'checkout'],
    bank: ['teller', 'atm', 'chairs'],
    church: ['altar', 'pew'],
    school: ['board', 'desk'],
    health: ['reception', 'chairs', 'exam'],
    library: ['bookshelf', 'reading'],
    furniture: ['checkout', 'sofa-display'],
    office: ['counter', 'office-desk'],
  };
  for (const [kind, pieces] of Object.entries(expect)) {
    const { types } = room(kind);
    for (const p of pieces) assert.ok(types.has(p), `${kind} sem ${p}: ${[...types]}`);
  }
});

test('bank has a few ATMs, not dozens', () => {
  const n = room('bank', 20, 24).fixtures.filter((f) => f.type === 'atm').length;
  assert.ok(n >= 1 && n <= 3, String(n));
});

test('church pews leave a central aisle with a carpet', () => {
  const { fixtures, style } = room('church');
  const pews = fixtures.filter((f) => f.type === 'pew');
  assert.ok(pews.length >= 8);
  assert.ok(
    pews.every((p) => p.x + p.w <= 7 - 0.8 || p.x >= 7 + 0.8),
    'corredor livre',
  );
  assert.equal(style.decor[0].type, 'carpet');
});

test('every interior style used by storefronts has a floor', () => {
  for (const s of Object.values(STORE_STYLES)) {
    if (!s.interior || s.interior === 'pharmacy' || s.interior === 'house') continue;
    const { style, fixtures } = room(s.interior);
    assert.ok(style.floor && style.floorKind, s.interior);
    assert.ok(fixtures.length > 3, `${s.interior}: ${fixtures.length}`);
  }
});

test('huge rooms are not left empty', () => {
  const { fixtures } = room('butcher', 40, 50);
  const area = fixtures.reduce((a, f) => a + f.w * f.h, 0);
  assert.ok(area > 40 * 50 * 0.1);
});
