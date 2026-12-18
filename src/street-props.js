// @ts-check
import { projection } from './roads.js';
const hash = (n) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
export function propCandidates(r) {
  if (r.l !== 0 || r.t?.sidewalk === 'no' || /motorway|trunk/.test(r.t?.highway || '')) return [];
  const dx = r.q[0] - r.p[0],
    dy = r.q[1] - r.p[1],
    len = Math.hypot(dx, dy);
  if (len < 22) return [];
  const a = Math.atan2(dy, dx),
    seed = hash(Math.round(r.p[0] * 31 + r.p[1] * 67)),
    out = [];
  for (let d = 9 + (seed % 5), i = 0; d < len - 9 && i < 80; d += 24, i++) {
    const h = hash(seed + i * 97),
      side = h % 2 ? 1 : -1,
      type = ['lamp', 'lamp', 'bin', 'utility', 'sign', 'planter', 'bench'][h % 7],
      offset = r.w / 2 + (type === 'bench' || type === 'planter' ? 1.5 : 0.85);
    out.push({
      x: r.p[0] + (dx * d) / len - Math.sin(a) * offset * side,
      y: r.p[1] + (dy * d) / len + Math.cos(a) * offset * side,
      a,
      type,
      side,
      seed: h,
      radius: type === 'bench' ? 0.95 : type === 'planter' ? 0.55 : 0.28,
    });
  }
  return out;
}
export function propClear(p, roads, blocked) {
  if (blocked(p.x, p.y, p.radius)) return false;
  return !roads.some(
    (r) => r.l === 0 && projection(p.x, p.y, r).distance < r.w / 2 + p.radius + 0.1,
  );
}
export function makeStreetProps(segments, roadsAt, blocked, stops = []) {
  const cells = new Map(),
    out = [];
  const cell = (x, y) => Math.floor(x / 12) + ',' + Math.floor(y / 12);
  const add = (p) => {
    if (!propClear(p, roadsAt(p.x, p.y), blocked)) return;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (
          (cells.get(Math.floor(p.x / 12) + i + ',' + (Math.floor(p.y / 12) + j)) || []).some(
            (q) => Math.hypot(p.x - q.x, p.y - q.y) < Math.max(3, p.radius + q.radius + 1),
          )
        )
          return;
    const k = cell(p.x, p.y);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(p);
    out.push(p);
  };
  for (const s of stops) {
    if (!s.adjusted) continue;
    const roads = roadsAt(...s.p)
      .filter((r) => r.l === 0)
      .map((r) => ({ r, h: projection(...s.p, r) }))
      .sort((a, b) => a.h.distance - b.h.distance);
    const m = roads[0];
    if (!m || m.h.distance > m.r.w / 2 + 2) continue;
    const a = m.h.angle,
      n = [-Math.sin(a), Math.cos(a)],
      side = Math.sign((s.p[0] - m.h.p[0]) * n[0] + (s.p[1] - m.h.p[1]) * n[1]) || 1;
    add({
      x: s.p[0] + n[0] * side * 2.4,
      y: s.p[1] + n[1] * side * 2.4,
      a,
      type: 'shelter',
      side,
      radius: 1.5,
      seed: 0,
    });
  }
  for (const r of segments) for (const p of propCandidates(r)) add(p);
  return out;
}
function rect(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function circle(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
export function drawStreetProp(g, p, tilt = 0) {
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.a);
  const shadow = '#17231f45';
  switch (p.type) {
    case 'lamp':
    case 'utility': {
      circle(g, 0.28, 0.2, 0.32, shadow);
      circle(g, 0, 0, 0.2, '#666c65');
      g.save();
      g.rotate(-p.a);
      const h = (p.type === 'lamp' ? 5 : 6) * tilt;
      g.strokeStyle = '#626b66';
      g.lineWidth = 0.17;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -h);
      g.stroke();
      if (p.type === 'lamp') {
        g.strokeStyle = '#8c9389';
        g.beginPath();
        g.moveTo(0, -h);
        g.lineTo(0.48, -h - 0.08);
        g.stroke();
        rect(g, 0.37, -h - 0.19, 0.45, 0.23, '#e1ddbc');
      } else {
        rect(g, -0.54, -h - 0.1, 1.08, 0.18, '#686963');
        for (const x of [-0.4, 0, 0.4]) circle(g, x, -h, 0.1, '#d6d3bf');
      }
      g.restore();
      break;
    }
    case 'bin':
      rect(g, -0.3, -0.24, 0.7, 0.55, shadow);
      rect(g, -0.24, -0.24, 0.48, 0.48, p.seed % 2 ? '#406b52' : '#345e72');
      rect(g, -0.21, -0.21, 0.42, 0.11, '#a1b4a5');
      rect(g, -0.16, -0.04, 0.32, 0.05, '#263c35');
      break;
    case 'bench':
      rect(g, -0.85, -0.32, 1.8, 0.75, shadow);
      rect(g, -0.76, -0.25, 1.52, 0.5, '#674d36');
      for (let i = 0; i < 3; i++) rect(g, -0.72, -0.22 + i * 0.15, 1.44, 0.1, '#a58a60');
      rect(g, -0.68, -0.3, 0.09, 0.62, '#424b48');
      rect(g, 0.59, -0.3, 0.09, 0.62, '#424b48');
      break;
    case 'planter':
      rect(g, -0.44, -0.4, 0.95, 0.9, shadow);
      rect(g, -0.42, -0.42, 0.84, 0.84, '#9e9887');
      rect(g, -0.34, -0.34, 0.68, 0.68, '#544c37');
      for (let i = 0; i < 4; i++)
        circle(
          g,
          Math.cos(i * 1.57) * 0.17,
          Math.sin(i * 1.57) * 0.17,
          0.22,
          ['#476b43', '#63804b', '#517344', '#79915b'][i],
        );
      break;
    case 'sign':
      circle(g, 0, 0, 0.12, '#626a64');
      g.rotate(-p.a);
      rect(g, -0.055, -2 * tilt, 0.11, 2 * tilt, '#707970');
      rect(g, -0.35, -2 * tilt - 0.17, 0.7, 0.34, '#437464');
      rect(g, -0.29, -2 * tilt - 0.07, 0.58, 0.035, '#d4e0d6');
      break;
    case 'shelter':
      rect(g, -1.4, -0.55, 2.8, 1.1, shadow);
      rect(g, -1.3, -0.47, 2.6, 0.94, '#7d969a');
      rect(g, -1.22, -0.39, 2.44, 0.78, '#a3bec2');
      rect(g, -1.22, -0.39, 2.44, 0.09, '#3f565d');
      for (const x of [-1.12, 1.02]) rect(g, x, -0.38, 0.13, 0.76, '#45595d');
      rect(g, -0.75, 0.12, 1.5, 0.19, '#6d604c');
      break;
  }
  g.restore();
}
