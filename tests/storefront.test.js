import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeSubtype, storeStyle, STORE_STYLES } from '../src/storefront.js';
import { placeType } from '../src/art.js';
import { signage } from '../src/urban.js';

const place = (tags) => {
  const kind = placeType(tags);
  return {
    kind,
    sub: placeSubtype(tags, tags.name || ''),
    name: tags.name || kind[1],
    named: !!tags.name,
  };
};

test('subtype comes from OSM tags', () => {
  assert.equal(placeSubtype({ shop: 'bakery' }), 'bakery');
  assert.equal(placeSubtype({ shop: 'butcher' }), 'butcher');
  assert.equal(placeSubtype({ amenity: 'fast_food' }), null, 'lanchonete já é do tipo alimentação');
  assert.equal(placeSubtype({ amenity: 'pub' }), 'bar');
  assert.equal(placeSubtype({ amenity: 'hospital' }), 'hospital');
  assert.equal(placeSubtype({ amenity: 'clinic' }), null, 'clínica já é do tipo saúde');
  assert.equal(placeSubtype({ amenity: 'pharmacy' }), null);
  assert.equal(placeSubtype({ shop: 'yes' }), null);
});

test('subtype falls back to the name when tags are generic', () => {
  assert.equal(placeSubtype({ shop: 'yes' }, 'Padaria São Carlos'), 'bakery');
  assert.equal(placeSubtype({}, 'Açougue do Zé'), 'butcher');
  assert.equal(placeSubtype({}, 'Pizzaria Bella'), 'pizza');
  assert.equal(placeSubtype({}, 'Salão da Rose'), 'hairdresser');
  assert.equal(placeSubtype({}, 'Depósito de Material de Construção'), 'hardware');
  assert.equal(placeSubtype({}, 'Loja Qualquer'), null);
});

test('every style is complete and awnings are valid', () => {
  for (const [k, s] of Object.entries(STORE_STYLES)) {
    assert.ok(s.label && s.bg && s.fg && s.symbol, k);
    assert.ok(s.awning === null || s.awning === 'glass' || s.awning.length === 2, k);
  }
});

test('a bakery looks like a bakery, not a generic shop', () => {
  const p = place({ shop: 'bakery', name: 'Padaria Sao Carlos' });
  assert.equal(p.kind[0], 'shop');
  assert.equal(storeStyle(p).label, 'Padaria');
  const sign = signage(p);
  assert.equal(sign.name, 'Padaria Sao Carlos');
  assert.equal(sign.symbol, 'bread');
  // sem nome: usa o nome do tipo, não um nome fictício de loja
  assert.equal(signage(place({ shop: 'bakery' })).name, 'Padaria');
});

test('main kinds keep their identity and unnamed shops get a fictional name', () => {
  assert.equal(storeStyle(place({ amenity: 'pharmacy' })).symbol, 'plus');
  assert.equal(storeStyle(place({ amenity: 'place_of_worship', name: 'Igreja' })).roof, 'cross');
  assert.equal(storeStyle(place({ amenity: 'hospital', name: 'Hospital' })).roof, 'helipad');
  const unnamed = signage(place({ amenity: 'pharmacy' }));
  assert.equal(unnamed.fiction, true);
  assert.notEqual(unnamed.name, 'Farmácia');
});
