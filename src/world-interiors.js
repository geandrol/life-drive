// @ts-check
import { layoutEstablishment, paintEstablishment } from './establishment-art.js';
import { layoutRoom, paintFixture, paintFloor, paintDecor } from './interior-layouts.js';
import { storeStyle } from './storefront.js';
import { interiorFrame, fixtureContains } from './interior-frame.js';
import { pharmacyLayout, paintPharmacyFixture } from './pharmacy.js';
import { pointInPolygon, nearPolygon } from './player.js';
import { projection } from './roads.js';
const supported = new Set([
  'market',
  'pharmacy',
  'fuel',
  'repair',
  'food',
  'bank',
  'shop',
  'health',
  'church',
  'school',
]);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function inside(p, b) {
  return pointInPolygon(...p, b.p);
}
function clearance(p, b) {
  let d = Infinity;
  for (let i = 1; i < b.p.length; i++)
    d = Math.min(d, projection(...p, { p: b.p[i - 1], q: b.p[i] }).distance);
  return d;
}
export function attachInteriors(places, tiles, roadsAt) {
  const used = new Set();
  for (const place of places) {
    if (!supported.has(place.kind[0])) continue;
    const [x, y] = place.p,
      bs = (tiles.get(Math.floor(x / 250) + ',' + Math.floor(y / 250)) || [])
        .filter((b) => b.kind === 'building' && !b.canopy && inside(place.p, b) && !used.has(b))
        .sort(
          (a, b) =>
            (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) -
            (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]),
        );
    for (const b of bs) {
      const door = findDoor(b, roadsAt);
      if (!door) continue;
      place.interior = { building: b, door };
      b.interiorPlace = place;
      used.add(b);
      break;
    }
  }
}
export function findDoor(b, roadsAt) {
  let best = null;
  for (let i = 1; i < b.p.length; i++) {
    const p = b.p[i - 1],
      q = b.p[i],
      len = gap(p, q);
    if (len < 2) continue;
    const ux = (q[0] - p[0]) / len,
      uy = (q[1] - p[1]) / len;
    for (const f of [0.25, 0.5, 0.75]) {
      const mid = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      for (const sign of [-1, 1]) {
        const n = [-uy * sign, ux * sign],
          inner = [mid[0] - n[0] * 0.95, mid[1] - n[1] * 0.95],
          outer = [mid[0] + n[0] * 0.95, mid[1] + n[1] * 0.95];
        if (!inside(inner, b) || inside(outer, b) || clearance(inner, b) < 0.45) continue;
        const roads = roadsAt(...outer);
        let score = Infinity;
        for (const r of roads) {
          if (r.l !== 0) continue;
          const h = projection(...outer, r),
            dist = h.distance - r.w / 2;
          if (dist < -0.2 || dist > 35) continue;
          const toward = (h.p[0] - outer[0]) * n[0] + (h.p[1] - outer[1]) * n[1];
          if (toward < 0) continue;
          score = Math.min(score, dist + gap(mid, inner) * 0.1);
        }
        if (Number.isFinite(score) && (!best || score < best.score))
          best = { mid, inner, outer, n, angle: Math.atan2(uy, ux), score };
      }
    }
  }
  return best;
}
export function makeWorldRoom(place) {
  if (!place?.interior) return null;
  const { building: b, door } = place.interior,
    k = place.kind[0],
    fixtures = [],
    [x0, y0, x1, y1] = b.box;
  const W = x1 - x0,
    H = y1 - y0,
    frame = interiorFrame(b, door);
  const put = (x, y, w, h, type) => {
    const local = true,
      pts = [
        [x - 0.45, y - 0.45],
        [x + w + 0.45, y - 0.45],
        [x - 0.45, y + h + 0.45],
        [x + w + 0.45, y + h + 0.45],
        [x + w / 2, y + h / 2],
      ];
    const world = local ? pts.map(frame.toWorld) : pts,
      center = world[4];
    if (
      w <= 0 ||
      h <= 0 ||
      !world.every((p) => inside(p, b) && clearance(p, b) > 0.15) ||
      Math.hypot(center[0] - door.inner[0], center[1] - door.inner[1]) <
        Math.hypot(w, h) / 2 + 1.35 ||
      fixtures.some(
        (f) =>
          x < f.x + f.w + 0.75 && x + w + 0.75 > f.x && y < f.y + f.h + 0.75 && y + h + 0.75 > f.y,
      )
    )
      return false;
    fixtures.push({ x, y, w, h, type, frame: local ? frame : null });
    return true;
  };
  const grid = (w, h, sx, sy, type) => {
    for (let y = y0 + 1.2; y + h < y1 - 1; y += sy)
      for (let x = x0 + 1.2; x + w < x1 - 1; x += sx) {
        if (fixtures.length >= 90) return;
        put(x, y, w, h, type);
      }
  };
  let style;
  if (k === 'pharmacy') style = pharmacyLayout(place, put, frame);
  else if (k === 'house') style = layoutEstablishment(place, put, frame);
  else {
    // Interior pelo tipo/subtipo (padaria, açougue, banco, igreja…), em interior-layouts.js.
    let hash = 0;
    for (const c of place.name || '') hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
    const look = storeStyle(place);
    style = {
      ...layoutRoom(look.interior || k, put, frame, (hash >>> 0) % 3),
      accent: look.bg === '#ffffff' ? look.fg : look.bg,
      frame,
    };
  }
  return {
    place,
    building: b,
    door,
    fixtures,
    style,
    x: door.inner[0],
    y: door.inner[1],
    angle: Math.atan2(-door.n[1], -door.n[0]),
  };
}
export function worldWalkable(room, x, y) {
  return (
    inside([x, y], room.building) &&
    clearance([x, y], room.building) > 0.32 &&
    !room.fixtures.some((f) => fixtureContains(f, x, y))
  );
}
export function drawDoor(g, door, zoom, label = 'ENTRADA · E') {
  g.save();
  g.translate(...door.mid);
  g.rotate(door.angle);
  g.fillStyle = '#61d58a';
  g.fillRect(-0.85, -0.22, 1.7, 0.44);
  g.restore();
  if (zoom >= 3) {
    g.save();
    g.translate(...door.outer);
    g.scale(1 / zoom, 1 / zoom);
    g.font = 'bold 10px system-ui';
    g.textAlign = 'center';
    const w = g.measureText(label).width + 12;
    g.fillStyle = '#143d2eeb';
    g.fillRect(-w / 2, -19, w, 15);
    g.fillStyle = '#b6ffd0';
    g.fillText(label, 0, -8);
    g.restore();
  }
}
function paintRoom(g, r, zoom) {
  const b = r.building,
    k = r.place.kind[0];
  g.save();
  g.beginPath();
  b.p.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
  g.fillStyle =
    r.style?.floor ||
    (k === 'repair' ? '#a4a6a3' : k === 'food' || k === 'church' ? '#b88e64' : '#e3ded0');
  g.fill();
  g.save();
  g.clip();
  if (r.style?.floorKind && r.style.frame) {
    paintFloor(g, b.box, r.style.floorKind, r.style.frame.angle);
    for (const d of r.style.decor || []) {
      g.save();
      g.translate(...r.style.frame.toWorld([0, 0]));
      g.rotate(r.style.frame.angle);
      g.translate(d.x, d.y);
      paintDecor(g, d);
      g.restore();
    }
  } else {
    g.strokeStyle = '#88857935';
    g.lineWidth = 0.045;
    for (let x = Math.floor(b.box[0]); x < b.box[2]; x++)
      for (let y = Math.floor(b.box[1]); y < b.box[3]; y++) g.strokeRect(x, y, 1, 1);
  }
  for (const f of r.fixtures) {
    if (r.style && f.frame) {
      g.save();
      g.translate(...f.frame.toWorld([0, 0]));
      g.rotate(f.frame.angle);
      if (k === 'pharmacy') paintPharmacyFixture(g, f, r.style, zoom);
      else {
        g.save();
        g.translate(f.x, f.y);
        const done = paintFixture(g, f, r.style);
        g.restore();
        if (!done) paintEstablishment(g, f, r.style);
      }
      g.restore();
      continue;
    }
    const { x, y, w, h, type: t } = f;
    g.fillStyle = '#28332b30';
    g.fillRect(x + 0.13, y + 0.16, w, h);
    g.fillStyle =
      {
        table: '#9d704a',
        lift: '#42647e',
        bed: '#e9f1ed',
        medicine: '#d7e6eb',
        shelf: '#857256',
        clothes: '#6b8199',
        pew: '#936340',
        desk: '#a78158',
        atm: '#3b596a',
        kitchen: '#b2b9bd',
        tools: '#525e69',
        altar: '#a9794f',
      }[t] || '#456e61';
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#333c3c';
    g.lineWidth = 0.055;
    g.strokeRect(x, y, w, h);
    if (['shelf', 'medicine', 'clothes'].includes(t)) {
      for (let j = 0.12; j < h - 0.12; j += 0.32) {
        for (let i = 0.1; i < w - 0.08; i += 0.25) {
          g.fillStyle = ['#e2af54', '#c56b60', '#83a5c7', '#dfe2df', '#76a57b'][
            Math.floor((i * 17 + j * 31) % 5)
          ];
          g.fillRect(x + i, y + j, 0.17, 0.23);
        }
      }
    } else if (t === 'table') {
      g.fillStyle = '#633f2b';
      for (const a of [-1, 1]) {
        g.fillRect(x + w / 2 - 0.22, y + (a < 0 ? -0.34 : h), 0.44, 0.3);
      }
      g.fillStyle = '#eee6d4';
      g.beginPath();
      g.arc(x + w / 2, y + h / 2, 0.23, 0, 7);
      g.fill();
    } else if (t === 'lift') {
      g.fillStyle = '#30383d';
      g.fillRect(x + 0.2, y + 0.3, 0.25, h - 0.6);
      g.fillRect(x + w - 0.45, y + 0.3, 0.25, h - 0.6);
      g.fillStyle = '#e7bd4d';
      g.fillRect(x + 0.3, y + h / 2, w - 0.6, 0.15);
    } else if (t === 'bed') {
      g.fillStyle = '#a1c1ce';
      g.fillRect(x + 0.12, y + 0.55, w - 0.24, h - 0.65);
      g.fillStyle = '#fff';
      g.fillRect(x + 0.15, y + 0.12, w - 0.3, 0.4);
    } else {
      g.fillStyle = '#e0d5ba';
      g.fillRect(x + 0.12, y + 0.12, Math.max(0.1, w - 0.24), 0.16);
    }
  }
  g.restore();
  g.strokeStyle = '#535b55';
  g.lineWidth = 0.35;
  g.stroke();
  g.restore();
}
export function drawWorldRoom(g, r, zoom) {
  const [x0, y0, x1, y1] = r.building.box;
  if (!r.image && typeof document !== 'undefined') {
    const scale = Math.min(32, 2048 / Math.max(1, x1 - x0, y1 - y0));
    const c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0) * scale) + 4;
    c.height = Math.ceil((y1 - y0) * scale) + 4;
    const q = c.getContext('2d');
    q.scale(scale, scale);
    q.translate(-x0, -y0);
    paintRoom(q, r, 16);
    r.image = { c, scale };
  }
  if (r.image) {
    g.drawImage(
      r.image.c,
      x0,
      y0,
      r.image.c.width / r.image.scale,
      r.image.c.height / r.image.scale,
    );
  } else paintRoom(g, r, zoom);
  drawDoor(g, r.door, zoom, 'SAÍDA · E');
}
