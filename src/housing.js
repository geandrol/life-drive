// @ts-check
import { findDoor } from './world-interiors.js';
import { projection } from './roads.js';
export const MONTH_SECONDS = 30 * 1440,
  START_CASH = 120000;
export function housePrice(area) {
  const size = area < 65 ? 0 : area < 120 ? 1 : area < 220 ? 2 : 3;
  return {
    size: ['Pequena', 'Média', 'Grande', 'Luxo'][size],
    rent: Math.round(Math.max(600, area * 12) / 50) * 50,
    price: Math.round(Math.max(90000, area * 1800) / 1000) * 1000,
    capacity: Math.min(3, 1 + Math.floor(size / 2) + (size === 3 ? 1 : 0)),
  };
}
export function housingState(saved = {}) {
  return {
    cash: Number.isFinite(saved?.cash) ? Math.max(0, saved.cash) : START_CASH,
    time: Number.isFinite(saved?.time) ? Math.max(0, saved.time) : 0,
    contracts: saved?.contracts && typeof saved.contracts === 'object' ? saved.contracts : {},
    garage: saved?.garage || null,
  };
}
export function houseArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i],
      r = p[(i + 1) % p.length];
    a += q[0] * r[1] - r[0] * q[1];
  }
  return Math.abs(a) / 2;
}
/**
 * @param {(...args: any[]) => any} [allowed]
 */
export function selectHouses(buildings, roadsAt, allowed = () => true) {
  const out = [],
    cells = new Map();
  for (const b of buildings) {
    if (
      !['house', 'detached', 'residential', 'semidetached_house', 'terrace'].includes(
        b.t?.building,
      ) ||
      b.interiorPlace ||
      b.sign ||
      !Number.isFinite(Number(b.id)) ||
      Number(b.id) % 47 !== 0
    )
      continue;
    const p = makeHouse(b, roadsAt, allowed);
    if (!p) continue;
    const cell = Math.floor(p.p[0] / 500) + ',' + Math.floor(p.p[1] / 500);
    if ((cells.get(cell) || 0) >= 8) continue;
    cells.set(cell, (cells.get(cell) || 0) + 1);
    b.interiorPlace = p;
    out.push(p);
  }
  return out;
}
/**
 * Imóvel a partir de um prédio residencial: porta virada para uma rua térrea a até 25 m.
 * @param {(...args: any[]) => any} [allowed]
 */
export function makeHouse(b, roadsAt, allowed = () => true) {
  const area = houseArea(b.p);
  if (area < 40 || area > 450) return null;
  const door = findDoor(b, roadsAt);
  if (!door || !allowed(...door.outer)) return null;
  const road = roadsAt(...door.outer)
    .filter((r) => r.l === 0)
    .map((r) => ({ r, h: projection(...door.outer, r) }))
    .sort((a, b) => a.h.distance - b.h.distance)[0];
  if (!road || road.h.distance > 25) return null;
  return {
    id: 'house:' + b.id,
    name: 'Casa ' + housePrice(area).size.toLowerCase() + ' · ' + (road.r.t?.name || 'Residencial'),
    kind: ['house', 'Imóvel', '#e8bc72', '🏠'],
    p: door.outer,
    area,
    ...housePrice(area),
    offer: Number(b.id) % 2 ? 'rent' : 'sale',
    interior: { building: b, door },
    road: road.r,
  };
}
export function acquire(s, p) {
  if (s.contracts[p.id]) return 'Imóvel já contratado';
  const amount = p.offer === 'rent' ? p.rent : p.price;
  if (s.cash < amount) return 'Saldo insuficiente';
  s.cash -= amount;
  s.contracts[p.id] = { type: p.offer, rent: p.rent, next: s.time + MONTH_SECONDS };
  return null;
}
export function advanceHousing(s, dt) {
  s.time += Math.max(0, dt);
  const expired = [];
  for (const [id, c] of Object.entries(s.contracts)) {
    if (c.type !== 'rent') continue;
    while (s.time >= c.next) {
      if (s.cash < c.rent) {
        delete s.contracts[id];
        expired.push(id);
        break;
      }
      s.cash -= c.rent;
      c.next += MONTH_SECONDS;
    }
  }
  return expired;
}
export function storeCar(s, id, car) {
  if (!s.contracts[id] || s.garage) return false;
  s.garage = { id, car };
  return true;
}
export function retrieveCar(s, id) {
  if (s.garage?.id !== id) return null;
  const car = s.garage.car;
  s.garage = null;
  return car;
}
export function money(v) {
  return 'R$ ' + Math.round(v).toLocaleString('pt-BR');
}
