// @ts-check
import { projection, isAccessWay } from './roads.js';
import { logoFor } from './logos.js';
const local = (c, a, u, v) => [
  c[0] + Math.cos(a) * u - Math.sin(a) * v,
  c[1] + Math.sin(a) * u + Math.cos(a) * v,
];
function segmentDistance(a, b, c, d) {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const ab1 = cross(a, b, c),
    ab2 = cross(a, b, d),
    cd1 = cross(c, d, a),
    cd2 = cross(c, d, b);
  if (
    ab1 * ab2 <= 0 &&
    cd1 * cd2 <= 0 &&
    Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) <=
      Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) &&
    Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) <=
      Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1]))
  )
    return 0;
  return Math.min(
    projection(...a, { p: c, q: d }).distance,
    projection(...b, { p: c, q: d }).distance,
    projection(...c, { p: a, q: b }).distance,
    projection(...d, { p: a, q: b }).distance,
  );
}
export function lotClear(center, angle, halfLength, halfWidth, roads, margin = 0.35) {
  const corners = [
    [-halfLength, -halfWidth],
    [halfLength, -halfWidth],
    [halfLength, halfWidth],
    [-halfLength, halfWidth],
  ].map(([u, v]) => local(center, angle, u, v));
  return !roads.some(
    (r) =>
      r.l === 0 &&
      (() => {
        const z = { center, angle },
          a = zoneLocal(z, ...r.p),
          b = zoneLocal(z, ...r.q);
        if ([a, b].some((p) => Math.abs(p[0]) <= halfLength && Math.abs(p[1]) <= halfWidth))
          return true;
        return corners.some(
          (p, i) => segmentDistance(p, corners[(i + 1) % 4], r.p, r.q) < r.w / 2 + margin,
        );
      })(),
  );
}
/** @param {number[]} pt @param {number[][]} poly */
function insideShape(pt, poly) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a[1] > pt[1] !== b[1] > pt[1] &&
      pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      yes = !yes;
  }
  return yes;
}
/** Trecho de via dentro da área do local (ou encostado nela). */
function touchesShape(r, poly) {
  const mid = [(r.p[0] + r.q[0]) / 2, (r.p[1] + r.q[1]) / 2];
  if ([r.p, r.q, mid].some((pt) => insideShape(pt, poly))) return true;
  return poly.some((a, i) => i > 0 && segmentDistance(poly[i - 1], a, r.p, r.q) < 2);
}
/**
 * Pistas internas reais do local: vias de serviço dentro da área do posto/oficina no mapa
 * ou, sem área mapeada, a até 20 m do ponto.
 */
export function ownLanes(place, segments) {
  return segments.filter(
    (r) =>
      r.l === 0 &&
      isAccessWay(r.t) &&
      (place.shape ? touchesShape(r, place.shape) : projection(...place.p, r).distance <= 20),
  );
}
/** Cobertura de bombas do posto: a que contém o ponto, está na área do posto ou a até 25 m. */
function canopyFor(place, canopies) {
  let best = null,
    bestD = 25;
  for (const c of canopies) {
    const mid = [(c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2];
    if (insideShape(place.p, c.p) || (place.shape && insideShape(mid, place.shape))) return c;
    const d = Math.hypot(mid[0] - place.p[0], mid[1] - place.p[1]);
    if (d < bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}
/** Área de abastecimento embaixo de uma cobertura real, alinhada ao lado mais longo. */
export function canopyZone(place, roof, roads) {
  const p = roof.p;
  let angle = 0,
    longest = 0;
  for (let i = 1; i < p.length; i++) {
    const len = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (len > longest) {
      longest = len;
      angle = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]);
    }
  }
  const c = Math.cos(angle),
    sn = Math.sin(angle),
    us = p.map((q) => q[0] * c + q[1] * sn),
    vs = p.map((q) => -q[0] * sn + q[1] * c),
    u0 = Math.min(...us),
    u1 = Math.max(...us),
    v0 = Math.min(...vs),
    v1 = Math.max(...vs),
    halfLen = (u1 - u0) / 2,
    halfWid = (v1 - v0) / 2;
  if (halfLen < 2.6 || halfWid < 1.8) return null;
  const mu = (u0 + u1) / 2,
    mv = (v0 + v1) / 2,
    center = [mu * c - mv * sn, mu * sn + mv * c],
    u = Math.max(2.8, Math.min(6, halfLen - 0.4)),
    v = Math.max(2.2, Math.min(4.2, halfWid - 0.3)),
    side = 1,
    pumps = (u >= 6 ? [-2.2, 2.2] : [0]).map((d) => local(center, angle, d, side * (v - 0.75)));
  let road = null,
    near = Infinity;
  for (const r of roads) {
    const d = projection(...center, r).distance;
    if (d < near) {
      near = d;
      road = r;
    }
  }
  if (!road) return null;
  return {
    place,
    type: 'fuel',
    center,
    pump: pumps[0],
    pumps,
    angle,
    road,
    side,
    score: 0,
    u,
    v,
    access: 0,
    driveHalf: 0,
    canopy: roof,
  };
}
/** Área de abastecimento centrada numa pista interna real do posto. */
function onLaneZone(place, lanes, nearby, allowed, out) {
  let best = null;
  for (const r of lanes) {
    const len = Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]),
      angle = Math.atan2(r.q[1] - r.p[1], r.q[0] - r.p[0]);
    if (len < 6) continue;
    const u = Math.min(4.6, len / 2 - 0.5),
      v = Math.max(2.2, r.w / 2 + 0.9);
    for (let t = u; t <= len - u; t += 1.5) {
      const center = [r.p[0] + Math.cos(angle) * t, r.p[1] + Math.sin(angle) * t];
      if (
        place.shape &&
        !insideShape(center, place.shape) &&
        Math.hypot(center[0] - place.p[0], center[1] - place.p[1]) > 25
      )
        continue;
      if (
        out.some((z) => Math.hypot(z.center[0] - center[0], z.center[1] - center[1]) < z.u + u + 3)
      )
        continue;
      // bombas na borda da pista, longe de prédios
      for (const side of [1, -1]) {
        const pumps = [local(center, angle, 0, side * (v - 0.75))];
        if (!pumps.every((p) => allowed(...p)) || !allowed(...center)) continue;
        if (
          !lotClear(
            center,
            angle,
            u,
            v,
            nearby.filter((q) => q !== r && !lanes.includes(q)),
            0.3,
          )
        )
          continue;
        const score = Math.hypot(center[0] - place.p[0], center[1] - place.p[1]);
        if (!best || score < best.score)
          best = {
            place,
            type: 'fuel',
            center,
            pump: pumps[0],
            pumps,
            angle,
            road: r,
            side,
            score,
            u,
            v,
            access: 0,
            driveHalf: 0,
          };
      }
    }
  }
  return best;
}
export function createServiceZones(places, segments, allowed, canopies = []) {
  const out = [];
  for (const place of places) {
    const type = place.kind?.[0];
    if (type !== 'fuel' && type !== 'repair') continue;
    let best = null;
    const nearby = segments.filter((r) => r.l === 0 && projection(...place.p, r).distance <= 95),
      lanes = ownLanes(place, segments);
    // 1) Embaixo da cobertura real das bombas, quando o mapa a tem.
    const roof = type === 'fuel' ? canopyFor(place, canopies) : null;
    if (roof) {
      const z = canopyZone(place, roof, nearby);
      if (
        z &&
        !out.some(
          (o) => Math.hypot(o.center[0] - z.center[0], o.center[1] - z.center[1]) < o.u + z.u + 3,
        )
      ) {
        out.push(z);
        continue;
      }
    }
    // 2–5) Ao longo das pistas internas reais (bombas ficam junto delas), de preferência
    // dentro da área real do local; por último, como antes, ao lado da rua mais próxima.
    const attempts = [
      ...(lanes.length
        ? [
            [lanes, true],
            [lanes, false],
          ]
        : []),
      ...(place.shape ? [[nearby, true]] : []),
      [nearby, false],
    ];
    for (const [candidates, requireArea] of attempts) {
      const inArea = (pt) => !requireArea || !place.shape || insideShape(pt, place.shape);
      for (const r of best ? [] : candidates) {
        const h = projection(...place.p, r);
        if (h.distance > 55) continue;
        const n = [-Math.sin(h.angle), Math.cos(h.angle)],
          preferred = Math.sign((place.p[0] - h.p[0]) * n[0] + (place.p[1] - h.p[1]) * n[1]) || 1;
        for (const side of [preferred, -preferred])
          for (const size of type === 'fuel'
            ? [
                { u: 6, v: 4.2 },
                { u: 4.6, v: 3.5 },
              ]
            : [{ u: 4.5, v: 2.5 }])
            for (const d of [0, 4, -4, 8, -8, 12, -12])
              for (const gap of [0.65, 1.65, 3.65]) {
                const edge = r.w / 2 + gap,
                  offset = edge + size.v,
                  center = local(h.p, h.angle, d, side * offset);
                const foot = local(h.p, h.angle, d, 0);
                if (projection(...foot, r).distance > 0.1) continue;
                const score =
                  Math.hypot(center[0] - place.p[0], center[1] - place.p[1]) +
                  (side !== preferred ? 5 : 0) +
                  (size.u < 6 && type === 'fuel' ? 4 : 0);
                if (
                  score > 40 ||
                  (best && score >= best.score) ||
                  out.some(
                    (z) =>
                      Math.hypot(z.center[0] - center[0], z.center[1] - center[1]) <
                      z.u + size.u + 3,
                  )
                )
                  continue;
                if (!inArea(center)) continue;
                if (!lotClear(center, h.angle, size.u, size.v, nearby, 0.65)) continue;
                let valid = true;
                for (let u = -size.u; u <= size.u + 0.001 && valid; u += 0.5)
                  for (let v = -size.v; v <= size.v + 0.001; v += 0.5)
                    if (!allowed(...local(center, h.angle, u, v))) {
                      valid = false;
                      break;
                    }
                if (
                  !valid ||
                  ![
                    [-size.u, -size.v],
                    [size.u, -size.v],
                    [size.u, size.v],
                    [-size.u, size.v],
                  ].every(([u, v]) => allowed(...local(center, h.angle, u, v)))
                )
                  continue;
                const access = offset - r.w / 2 + 0.15,
                  driveHalf = 2.0;
                const entrance = local(
                  center,
                  h.angle,
                  0,
                  -side * (size.v + (access - size.v) / 2),
                );
                if (
                  !lotClear(
                    entrance,
                    h.angle,
                    driveHalf,
                    (access - size.v) / 2,
                    nearby.filter((q) => q !== r),
                    0.15,
                  )
                )
                  continue;
                for (let v = size.v; v <= access + 0.01 && valid; v += 0.4)
                  for (const u of [-driveHalf, 0, driveHalf])
                    if (!allowed(...local(center, h.angle, u, -side * v))) {
                      valid = false;
                      break;
                    }
                if (!valid) continue;
                const pumps =
                  type === 'fuel'
                    ? (size.u >= 6 ? [-2.2, 2.2] : [0]).map((u) =>
                        local(center, h.angle, u, side * (size.v - 0.75)),
                      )
                    : [];
                best = {
                  place,
                  type,
                  center,
                  pump: pumps[0],
                  pumps,
                  angle: h.angle,
                  road: r,
                  side,
                  score,
                  u: size.u,
                  v: size.v,
                  access,
                  driveHalf,
                };
              }
      }
    }
    // 6) Sem espaço ao lado: bombas sobre a própria pista interna real (chão do posto).
    if (!best && type === 'fuel') best = onLaneZone(place, lanes, nearby, allowed, out);
    if (best) out.push(best);
  }
  return out;
}
export function zoneLocal(z, x, y) {
  const dx = x - z.center[0],
    dy = y - z.center[1],
    c = Math.cos(z.angle),
    s = Math.sin(z.angle);
  return [dx * c + dy * s, -dx * s + dy * c];
}
export function zoneAt(zones, x, y, type = null) {
  return (
    zones.find((z) => {
      if (type && type !== z.type) return false;
      const [u, v] = zoneLocal(z, x, y);
      return Math.abs(u) <= z.u - 1 && Math.abs(v) <= 1.35;
    }) || null
  );
}
export function serviceRoad(zones, x, y) {
  return (
    zones.find((z) => {
      const [u, v] = zoneLocal(z, x, y);
      return (
        (Math.abs(u) <= z.u - 0.15 && Math.abs(v) <= z.v - 0.1) ||
        (Math.abs(u) <= z.driveHalf && v * z.side <= -z.v + 0.15 && v * z.side >= -z.access)
      );
    })?.road || null
  );
}
export function pumpBlocked(zones, x, y) {
  return zones.some(
    (z) => z.type === 'fuel' && z.pumps.some((p) => Math.hypot(x - p[0], y - p[1]) < 1.35),
  );
}
export function stationPalette(place) {
  const name = String(place.brand || place.name || '').toLowerCase();
  return /shell/.test(name)
    ? { main: '#f5ce31', accent: '#c92c32' }
    : /ipiranga/.test(name)
      ? { main: '#f2cc38', accent: '#235c9e' }
      : /petrobras|\bbr\b|vibra/.test(name)
        ? { main: '#e2ebdc', accent: '#20814b' }
        : /ale\b/.test(name)
          ? { main: '#2b6093', accent: '#e0a52c' }
          : { main: '#e4e7df', accent: '#397c69' };
}
function rect(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
export function drawServiceZones(g, zones, b, zoom, tilt = 0) {
  for (const z of zones) {
    const [x, y] = z.center;
    if (x < b[0] - 15 || x > b[2] + 15 || y < b[1] - 15 || y > b[3] + 15) continue;
    g.save();
    g.translate(x, y);
    g.rotate(z.angle);
    const { u, v, side } = z;
    rect(g, -u, -v, u * 2, v * 2, '#777d79');
    rect(
      g,
      -z.driveHalf,
      side > 0 ? -z.access + 0.15 : v,
      z.driveHalf * 2,
      Math.max(0, z.access - v - 0.15),
      '#777d79',
    );
    g.strokeStyle = '#b7b9b0';
    g.lineWidth = 0.14;
    g.strokeRect(-u + 0.1, -v + 0.1, u * 2 - 0.2, v * 2 - 0.2);
    if (z.type === 'fuel') {
      const pal = stationPalette(z.place),
        back = side * (v - 0.75);
      rect(g, -u + 0.3, back - 0.55, u * 2 - 0.6, 1.1, '#c3c2b8');
      for (const p of z.pumps) {
        const [px, py] = zoneLocal(z, ...p);
        rect(g, px - 0.49, py - 0.38, 0.98, 0.76, '#343d40');
        rect(g, px - 0.42, py - 0.32, 0.84, 0.64, '#eeede0');
        rect(g, px - 0.42, py - 0.32, 0.84, 0.15, pal.accent);
        rect(g, px - 0.2, py - 0.09, 0.4, 0.22, '#334e57');
        g.strokeStyle = '#252c2d';
        g.lineWidth = 0.08;
        g.beginPath();
        g.moveTo(px + 0.42, py - 0.2);
        g.quadraticCurveTo(px + 0.78, py + 0.5, px + 0.42, py + 0.45);
        g.stroke();
      }
      g.strokeStyle = '#f0d46a';
      g.lineWidth = 0.12;
      for (const u0 of z.u >= 6 ? [-2.8, 2.8] : [0])
        g.strokeRect(u0 - (z.u >= 6 ? 2.65 : 2.8), -1.35, z.u >= 6 ? 5.3 : 5.6, 2.7);
      const canopyY = side * (v - 1.05);
      rect(g, -u + 0.35, canopyY - 0.95, u * 2 - 0.7, 1.9, '#37443e66');
      rect(g, -u + 0.4, canopyY - 0.92, u * 2 - 0.8, 1.84, pal.main);
      rect(g, -u + 0.4, canopyY + side * 0.76 - 0.09, u * 2 - 0.8, 0.18, pal.accent);
      for (const xx of [-u + 0.65, u - 0.65])
        rect(g, xx - 0.12, canopyY - 0.15, 0.24, 0.3, '#e9e9df');
      const logo = logoFor(z.place.brand || z.place.name);
      if (logo && zoom >= 3) {
        const h = 0.8,
          w = Math.min(3, (h * logo.naturalWidth) / logo.naturalHeight);
        g.drawImage(logo, -w / 2, canopyY - h / 2, w, h);
      } else if (zoom >= 3) {
        g.fillStyle = '#263b3a';
        g.font = 'bold .55px system-ui';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(z.place.brand || 'POSTO').slice(0, 20), 0, canopyY);
      }
    } else {
      g.strokeStyle = '#76cce7';
      g.lineWidth = 0.13;
      g.strokeRect(-u + 0.5, -1.35, u * 2 - 1, 2.7);
    }
    g.restore();
    if (zoom >= 2.5) {
      g.save();
      g.translate(...local(z.center, z.angle, 0, z.side * (z.v - 0.8)));
      g.scale(1 / zoom, 1 / zoom);
      g.font = 'bold 11px system-ui';
      g.textAlign = 'center';
      g.fillStyle = '#142820dd';
      g.fillRect(-53, -25, 106, 16);
      g.fillStyle = '#fff';
      g.fillText(z.type === 'fuel' ? '⛽ G · Abastecer' : '🔧 H · Reparar', 0, -13);
      g.restore();
    }
  }
}
