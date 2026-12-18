// @ts-check
import { directions, projection } from './roads.js';
const hash = (n) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
/** Largura da calçada de cada lado da via, em metros. */
export const SIDEWALK_WIDTH = 2;
/** Distância da borda do asfalto até o caminho dos pedestres (meio da calçada). */
export const WALK_OFFSET = SIDEWALK_WIDTH / 2;
const major = (t) => /^(motorway|trunk|primary|secondary|tertiary)(_link)?$/.test(t.highway || '');
export function roadStyle(o) {
  const t = o.t || {},
    surface = t.surface || '',
    seed = hash(Math.round(o.p[0][0] * 47 + o.p[0][1] * 71));
  const access = t.highway === 'service';
  return {
    seed,
    access,
    surface: /unpaved|gravel|dirt|earth|ground|sand/.test(surface)
      ? 'earth'
      : /paving_stones|cobblestone|sett/.test(surface)
        ? 'pavers'
        : surface === 'concrete' ||
            (access &&
              !surface &&
              ['driveway', 'drive-through', 'parking_aisle'].includes(t.service))
          ? 'cement'
          : 'asphalt',
    main: major(t),
    // acessos de serviço não têm calçada; o resto tem, salvo indicação contrária no mapa
    sidewalk:
      o.l === 0 && !access && t.sidewalk !== 'no' && !/motorway|trunk/.test(t.highway || ''),
    parking:
      t['parking:lane:both'] === 'parallel' ||
      t['parking:lane:right'] === 'parallel' ||
      t['parking:lane:left'] === 'parallel' ||
      t['parking:both'] === 'lane' ||
      t['parking:right'] === 'lane' ||
      t['parking:left'] === 'lane',
    tone: seed % 3,
  };
}
function stroke(g, p, color, w, cap = 'round') {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = cap;
  g.stroke();
}
export function roadSurface(o, textures, zoom, style) {
  if (zoom < 2)
    return {
      earth: '#8f8068',
      pavers: '#827f76',
      cement: '#a29f94',
      asphalt: ['#484d4d', '#4d5151', '#44494b'][style.tone],
    }[style.surface];
  return {
    earth: textures.roadEarth,
    pavers: textures.roadPavers,
    cement: textures.roadCement,
    asphalt: [textures.asphalt, textures.roadAsphaltLight, textures.roadAsphaltDark][style.tone],
  }[style.surface];
}
export function drawRoadBases(g, roads, textures, zoom, layer) {
  const cap = 'round';
  for (const o of roads) {
    const s = (o.roadStyle ??= roadStyle(o));
    stroke(
      g,
      o.p,
      s.sidewalk ? '#777970' : '#555c56',
      o.w + (s.sidewalk ? 2 * SIDEWALK_WIDTH + 0.28 : 0.55),
      cap,
    );
  }
  for (const o of roads) {
    const s = o.roadStyle;
    if (s.sidewalk)
      stroke(g, o.p, zoom >= 2 ? textures.roadSidewalk : '#c6c0ad', o.w + 2 * SIDEWALK_WIDTH, cap);
  }
  for (const o of roads) stroke(g, o.p, '#8b8d83', o.w + 0.24, cap);
  for (const o of roads) stroke(g, o.p, roadSurface(o, textures, zoom, o.roadStyle), o.w, cap);
}
// Generate only sparse details, placed away from all segment endpoints and intersections.
export function roadDetails(o) {
  const style = o.roadStyle ?? roadStyle(o),
    out = [];
  for (let i = 1; i < o.p.length; i++) {
    const p = o.p[i - 1],
      q = o.p[i],
      dx = q[0] - p[0],
      dy = q[1] - p[1],
      len = Math.hypot(dx, dy);
    if (len < 18) continue;
    const angle = Math.atan2(dy, dx),
      seed = hash(style.seed + i * 131),
      step = 18 + (seed % 11);
    for (let d = 8 + (seed % 5), k = 0; d < len - 8 && k < 40; d += step, k++) {
      const s = hash(seed + k * 31),
        side = s % 2 ? 1 : -1,
        offset = side * Math.max(0, o.w / 2 - 0.55),
        x = p[0] + (dx * d) / len - Math.sin(angle) * offset,
        y = p[1] + (dy * d) / len + Math.cos(angle) * offset;
      out.push({
        x,
        y,
        angle,
        type: s % 5 === 0 && style.sidewalk ? 'drain' : s % 4 === 0 ? 'cover' : 'patch',
        seed: s,
        side,
        segment: i - 1,
      });
      if (style.parking && o.w >= 8 && style.sidewalk && s % 3 === 0) {
        const t = o.t || {},
          both = t['parking:lane:both'] === 'parallel' || t['parking:both'] === 'lane',
          allowed =
            both ||
            (side === 1
              ? t['parking:lane:right'] === 'parallel' || t['parking:right'] === 'lane'
              : t['parking:lane:left'] === 'parallel' || t['parking:left'] === 'lane');
        if (allowed)
          out.push({
            x: p[0] + (dx * d) / len - Math.sin(angle) * side * (o.w / 2 - 1.05),
            y: p[1] + (dy * d) / len + Math.cos(angle) * side * (o.w / 2 - 1.05),
            angle,
            type: 'parking',
            seed: s,
            side,
            segment: i - 1,
          });
      }
    }
  }
  return out;
}
/**
 * @param {(...args: any[]) => any} [clear]
 */
export function drawRoadDetails(g, o, b, zoom, clear = () => true) {
  if (zoom < 3) return;
  const s = (o.roadStyle ??= roadStyle(o));
  if (s.surface !== 'asphalt' && s.surface !== 'cement') return;
  const details = (o.visualRoadDetails ??= roadDetails(o));
  for (const d of details) {
    if (d.x < b[0] || d.x > b[2] || d.y < b[1] || d.y > b[3] || !clear(d, o)) continue;
    g.save();
    g.translate(d.x, d.y);
    g.rotate(d.angle);
    if (d.type === 'drain') {
      g.fillStyle = '#262e30';
      g.fillRect(-0.33, -0.19, 0.66, 0.38);
      g.fillStyle = '#858c89';
      for (let i = -0.26; i < 0.3; i += 0.12) g.fillRect(i, -0.15, 0.035, 0.3);
    } else if (d.type === 'cover') {
      g.fillStyle = '#2b3235';
      g.beginPath();
      g.arc(0, 0, 0.32, 0, 7);
      g.fill();
      g.strokeStyle = '#91938b';
      g.lineWidth = 0.045;
      g.stroke();
      g.fillStyle = '#70746e';
      for (let i = -0.15; i <= 0.15; i += 0.1) g.fillRect(-0.18, i, 0.36, 0.025);
    } else if (d.type === 'parking') {
      g.strokeStyle = '#dddcd0aa';
      g.lineWidth = 0.075;
      g.beginPath();
      g.moveTo(-2.25, d.side * 0.93);
      g.lineTo(-2.25, -d.side * 0.93);
      g.lineTo(2.25, -d.side * 0.93);
      g.lineTo(2.25, d.side * 0.93);
      g.stroke();
    } else {
      g.fillStyle = d.seed % 2 ? '#292f3235' : '#777d7930';
      g.beginPath();
      g.moveTo(-0.7, -0.23);
      g.lineTo(0.44, -0.34);
      g.lineTo(0.8, 0.12);
      g.lineTo(0.2, 0.35);
      g.lineTo(-0.65, 0.15);
      g.closePath();
      g.fill();
      g.strokeStyle = '#262c2e88';
      g.lineWidth = 0.04;
      g.beginPath();
      g.moveTo(-0.6, -0.08);
      g.lineTo(-0.18, 0.07);
      g.lineTo(0.1, -0.12);
      g.lineTo(0.42, 0.17);
      g.stroke();
    }
    g.restore();
  }
}
export function drawRoadCenter(g, o, cap) {
  const s = o.roadStyle ?? roadStyle(o);
  if (directions(o.t).length !== 2 || s.surface === 'earth' || s.access) return;
  g.setLineDash(s.main ? [4, 4] : [2.5, 4]);
  stroke(g, o.p, s.main ? '#dfc26f' : '#cfb87b', s.main ? 0.22 : 0.14, cap);
  g.setLineDash([]);
}
export function drawCrosswalk(g, o, detail = true) {
  g.save();
  g.translate(...o.p);
  g.rotate(o.angle);
  if (detail) {
    g.fillStyle = '#292e3033';
    g.fillRect(-1.65, -o.w / 2, 3.3, o.w);
  }
  g.fillStyle = '#e7e5d8';
  for (let j = -o.w / 2 + 0.12; j < o.w / 2 - 0.35; j += 0.85)
    g.fillRect(-1.5, j, 3, Math.min(0.44, o.w / 2 - j - 0.12));
  g.restore();
}
export function clearRoadDecoration(d, o, candidates, crossings, zones) {
  const p = o.p[d.segment],
    q = o.p[d.segment + 1];
  if (!p || !q) return false;
  const extra = d.type === 'parking' ? 3 : 1.4;
  for (const r of candidates) {
    if (r.l !== o.l) continue;
    if (
      Math.hypot(r.p[0] - p[0], r.p[1] - p[1]) < 0.01 &&
      Math.hypot(r.q[0] - q[0], r.q[1] - q[1]) < 0.01
    )
      continue;
    if (
      Math.hypot(r.q[0] - p[0], r.q[1] - p[1]) < 0.01 &&
      Math.hypot(r.p[0] - q[0], r.p[1] - q[1]) < 0.01
    )
      continue;
    if (projection(d.x, d.y, r).distance < r.w / 2 + extra) return false;
  }
  if (crossings.some((c) => c.l === o.l && Math.hypot(c.p[0] - d.x, c.p[1] - d.y) < 6))
    return false;
  if (o.l === 0 && zones.some((z) => Math.hypot(z.center[0] - d.x, z.center[1] - d.y) < 9))
    return false;
  return true;
}
