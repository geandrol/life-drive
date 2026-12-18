// @ts-check
import { shadowOffset } from './lighting.js';
import { pointInPolygon, nearPolygon, nearBox } from './player.js';
import { projection } from './roads.js';
const hash = (n) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
export function plantAt(ix, iy, spacing = 9) {
  const seed = hash(Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663));
  const x = ix * spacing + ((seed % 101) / 100 - 0.5) * spacing * 0.65,
    y = iy * spacing + ((hash(seed + 7) % 101) / 100 - 0.5) * spacing * 0.65;
  const type = ['broadleaf', 'broadleaf', 'palm', 'flowering', 'shrub', 'flowers'][seed % 6];
  return {
    x,
    y,
    seed,
    type,
    r:
      type === 'flowers'
        ? 0.65
        : type === 'shrub'
          ? 1.1
          : 1.5 + ((hash(seed + 11) % 100) / 100) * 1.4,
  };
}
/**
 * @param {(...args: any[]) => any} [allowed]
 */
export function parkPlants(park, b, allowed = () => true, spacing = 9) {
  const out = [],
    x0 = Math.max(park.box[0], b[0] - 4),
    y0 = Math.max(park.box[1], b[1] - 4),
    x1 = Math.min(park.box[2], b[2] + 4),
    y1 = Math.min(park.box[3], b[3] + 4);
  for (let i = Math.floor(x0 / spacing); i <= Math.ceil(x1 / spacing); i++)
    for (let j = Math.floor(y0 / spacing); j <= Math.ceil(y1 / spacing); j++) {
      const p = plantAt(i, j, spacing);
      if (
        p.seed % 5 === 0 ||
        p.x < x0 ||
        p.x > x1 ||
        p.y < y0 ||
        p.y > y1 ||
        !pointInPolygon(p.x, p.y, park.p)
      )
        continue;
      let inside = true;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        if (!pointInPolygon(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r, park.p)) {
          inside = false;
          break;
        }
      }
      if (inside && allowed(p)) out.push(p);
    }
  return out;
}
export function clearPlant(p, roads, buildings, rails, zones, protectedPoints, props) {
  if (roads.some((r) => r.l === 0 && projection(p.x, p.y, r).distance < r.w / 2 + p.r + 0.5))
    return false;
  if (
    buildings.some(
      (o) =>
        (!o.box || nearBox(o.box, p.x, p.y, p.r + 0.3)) && nearPolygon(p.x, p.y, o.p, p.r + 0.3),
    )
  )
    return false;
  for (const o of rails) {
    if (o.l !== 0) continue;
    for (let i = 1; i < o.p.length; i++)
      if (projection(p.x, p.y, { p: o.p[i - 1], q: o.p[i] }).distance < p.r + 2.5) return false;
  }
  return (
    !zones.some((z) => Math.hypot(p.x - z.center[0], p.y - z.center[1]) < p.r + 9) &&
    !protectedPoints.some((q) => Math.hypot(p.x - q[0], p.y - q[1]) < p.r + 1) &&
    !props.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.radius + 0.5)
  );
}
function circle(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
export function drawPlant(g, p, time = 0, tilt = 0, zoom = 5, light = null) {
  const { r, seed, type } = p;
  g.save();
  g.translate(p.x, p.y);
  g.fillStyle = '#24382b40';
  g.beginPath();
  g.ellipse(
    ...(light
      ? shadowOffset(
          type === 'palm' ? 3 : type === 'flowers' || type === 'shrub' ? 0.3 : 2.4,
          light,
        )
      : [r * 0.35, r * 0.35]),
    r * 0.95,
    r * 0.65,
    0,
    0,
    7,
  );
  g.fill();
  const wind = Math.sin(time * 0.75 + (seed % 30)) * 0.045 * r;
  g.translate(
    wind,
    -(type === 'palm' ? 3 : type === 'shrub' || type === 'flowers' ? 0.2 : 1.8) * tilt,
  );
  if (type === 'palm') {
    circle(g, 0, 0, r * 0.16, '#9b8060');
    for (let i = 0; i < 7; i++) {
      g.save();
      g.rotate((i * Math.PI * 2) / 7 + (seed % 10));
      g.fillStyle = i % 2 ? '#527d42' : '#6a934e';
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(r * 0.5, -r * 0.42, r, 0);
      g.quadraticCurveTo(r * 0.5, r * 0.19, 0, 0);
      g.fill();
      g.restore();
    }
  } else if (type === 'flowers') {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        rr = r * (0.35 + i * 0.08);
      circle(g, Math.cos(a) * rr, Math.sin(a) * rr, r * 0.3, '#507847');
      circle(
        g,
        Math.cos(a) * rr,
        Math.sin(a) * rr,
        r * 0.13,
        ['#e8ba63', '#e6d6c5', '#c9829f'][seed % 3],
      );
    }
  } else {
    circle(g, 0, 0, r, '#355b37');
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + (seed % 17);
      circle(
        g,
        Math.cos(a) * r * 0.37,
        Math.sin(a) * r * 0.37,
        r * 0.59,
        ['#476e3d', '#587f46', '#71934e', '#3e663b'][(seed + i) % 4],
      );
    }
    circle(g, -r * 0.15, -r * 0.2, r * 0.4, '#77994f');
    if (type === 'flowering' && zoom >= 3)
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4;
        circle(
          g,
          Math.cos(a) * r * 0.65,
          Math.sin(a) * r * 0.65,
          r * 0.095,
          seed % 2 ? '#c8a0ca' : '#e2c16d',
        );
      }
  }
  g.restore();
}
