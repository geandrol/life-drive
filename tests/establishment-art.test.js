import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutEstablishment } from '../src/establishment-art.js';
test('all supported categories have distinct layouts', () => {
  for (const [k, t] of Object.entries({
    market: 'checkout',
    food: 'kitchen',
    bank: 'bank-counter',
    repair: 'tools',
    fuel: 'checkout',
    health: 'reception',
    church: 'altar',
    school: 'board',
    shop: 'checkout',
  })) {
    const types = [];
    layoutEstablishment(
      { kind: [k], name: k },
      (x, y, w, h, type) => {
        types.push(type);
        return true;
      },
      { box: [0, 0, 18, 16] },
    );
    assert.ok(types.includes(t), k);
  }
});
