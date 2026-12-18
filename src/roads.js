// @ts-check
const yes = new Set(['yes', '1', 'true']),
  no = new Set(['no', '0', 'false']);
export function directions(t) {
  const o = t['oneway:motor_vehicle'] ?? t.oneway;
  if (o === '-1') return [-1];
  if (yes.has(o)) return [1];
  if (no.has(o)) return [1, -1];
  return t.junction === 'roundabout' || t.highway === 'motorway' ? [1] : [1, -1];
}
export function laneCount(t) {
  const d = directions(t),
    n = parseInt(t.lanes, 10),
    f = parseInt(t['lanes:forward'], 10) || 0,
    b = parseInt(t['lanes:backward'], 10) || 0;
  if (Number.isFinite(n) && n > 0) return Math.min(10, Math.max(d.length, n));
  return Math.min(10, Math.max(d.length, f + b || d.length));
}
/** Acesso de serviço (entrada de garagem, pátio, posto, estacionamento, viela) — não é rua. */
export function isAccessWay(t) {
  return t?.highway === 'service';
}
/**
 * Via exclusiva de ônibus (pistas de terminal, corredores): carro particular não entra.
 * @param {any} t tags OSM
 */
export function busOnly(t) {
  if (!t) return false;
  if (t.highway === 'busway' || t.service === 'bus') return true;
  const forBus = ['yes', 'designated'].includes(t.psv) || ['yes', 'designated'].includes(t.bus);
  const noCars =
    ['no', 'private'].includes(t.motor_vehicle) ||
    ['no', 'private'].includes(t.motorcar) ||
    ['no', 'private'].includes(t.access) ||
    t.highway === 'service';
  return forBus && noCars;
}
/** Largura de acessos sem largura no mapa, por tipo (metros). */
const ACCESS_WIDTH = { driveway: 3, 'drive-through': 3.2, parking_aisle: 4.2, alley: 3.6 };
export function roadWidth(t) {
  const w = parseFloat(t.width),
    lanes = laneCount(t);
  if (Number.isFinite(w) && w > 2 && w < 50)
    return Math.max(w, directions(t).length === 2 ? 5 : 2.8);
  if (isAccessWay(t) && !Number.isFinite(parseInt(t.lanes, 10)))
    return ACCESS_WIDTH[t.service] ?? 4;
  return Math.max(
    lanes * 3.15,
    ({
      primary: 10,
      secondary: 9,
      tertiary: 8,
      residential: 6.4,
      unclassified: 6.4,
      service: 4.5,
      living_street: 5,
      trunk: 12,
    }[t.highway] || 5.5) * (directions(t).length === 1 ? 0.65 : 1),
  );
}
export function driveable(t) {
  if (
    !/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road|track)(_link)?$/.test(
      t.highway || '',
    )
  )
    return false;
  const access = t.motorcar ?? t.motor_vehicle ?? t.vehicle ?? t.access;
  return !['no', 'private'].includes(access);
}
export function projection(X, Y, r) {
  const dx = r.q[0] - r.p[0],
    dy = r.q[1] - r.p[1],
    len = Math.hypot(dx, dy) || 1,
    t = Math.max(0, Math.min(1, ((X - r.p[0]) * dx + (Y - r.p[1]) * dy) / (len * len)));
  const px = r.p[0] + t * dx,
    py = r.p[1] + t * dy;
  return { t, p: [px, py], distance: Math.hypot(X - px, Y - py), angle: Math.atan2(dy, dx) };
}
export function connected(r, from, X, Y) {
  if (!from || r === from) return true;
  const sameLevel = r.l === from.l;
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.35;
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const p = i ? r.q : r.p,
        q = j ? from.q : from.p;
      const shared =
        (r.nodes?.[i] != null && r.nodes[i] === from.nodes?.[j]) || (near(p, q) && sameLevel);
      if (shared && Math.hypot(X - p[0], Y - p[1]) <= Math.max(r.w, from.w) / 2 + 2) return true;
    }
  return (
    sameLevel &&
    r.id === from.id &&
    projection(X, Y, r).distance <= r.w / 2 &&
    projection(X, Y, from).distance <= from.w / 2
  );
}
export function pickRoad(X, Y, from, candidates) {
  let s = null,
    d = Infinity,
    best = Infinity;
  for (const r of candidates) {
    if (!connected(r, from, X, Y)) continue;
    const p = projection(X, Y, r),
      edge = p.distance - r.w / 2,
      score = p.distance + (from && r.l !== from.l ? 0.35 : 0) + (r === from ? -0.12 : 0);
    if (edge <= 0.2 && score < best) {
      best = score;
      s = r;
      d = edge;
    }
  }
  return { s, d };
}
export function laneOffset(t, w) {
  return directions(t).length === 2
    ? Math.max(1.1, Math.min(w / 4, 3.4))
    : laneCount(t) > 1
      ? w / 4
      : 0;
}
export function crossesExit(boundary, p, q) {
  return boundary.crossings(p, q).filter((h) => {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      len = Math.hypot(dx, dy) || 1,
      step = Math.min(1.5, len / 4);
    return (
      boundary.inside(h.x - (dx / len) * step, h.y - (dy / len) * step) !==
      boundary.inside(h.x + (dx / len) * step, h.y + (dy / len) * step)
    );
  });
}

/** Resolve connected road transitions using the actual movement, not the nearest deck in XY. */
export function pickRoadAlong(X, Y, from, candidates, oldX, oldY) {
  const base = pickRoad(X, Y, from, candidates);
  if (!from) return base;
  const dx = X - oldX,
    dy = Y - oldY,
    travel = Math.hypot(dx, dy);
  if (travel < 1e-6) return base;
  if (from.l > 0) {
    const h = projection(X, Y, from),
      old = projection(oldX, oldY, from);
    if (
      h.distance <= from.w / 2 &&
      h.distance < old.distance &&
      ((h.t === 0 && old.t === 0) || (h.t === 1 && old.t === 1))
    )
      return { s: from, d: h.distance - from.w / 2 };
  }
  const ramp = rampTransition(X, Y, from, candidates, oldX, oldY);
  if (ramp) return ramp;
  if (!base.s) {
    const alternative = connectedJunctionRoad(X, Y, from, candidates, oldX, oldY);
    if (alternative.s) return alternative;
    const surface = continuousSurfaceRoad(X, Y, from, candidates, oldX, oldY);
    if (surface.s) return surface;
  }
  const h = projection(X, Y, from),
    previous = projection(oldX, oldY, from);
  const choices = [];
  for (const r of candidates) {
    if (r === from || !connected(r, from, X, Y)) continue;
    const q = projection(X, Y, r);
    if (q.distance - r.w / 2 > 0.2) continue;
    let shared = null,
      far = null;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const p = i ? r.q : r.p,
          k = j ? from.q : from.p;
        if (
          (r.nodes?.[i] != null && r.nodes[i] === from.nodes?.[j]) ||
          (r.l === from.l && Math.hypot(p[0] - k[0], p[1] - k[1]) < 0.35)
        ) {
          shared = p;
          far = i ? r.p : r.q;
        }
      }
    if (!shared) continue;
    const ux = far[0] - shared[0],
      uy = far[1] - shared[1],
      len = Math.hypot(ux, uy) || 1,
      along = ((X - shared[0]) * ux + (Y - shared[1]) * uy) / len,
      alignment = (dx * ux + dy * uy) / (len * travel);
    if (
      alignment < 0.15 ||
      along < 0.05 ||
      Math.hypot(X - shared[0], Y - shared[1]) > Math.max(r.w, from.w) / 2 + 2 + travel
    )
      continue;
    if (r.l !== from.l) {
      const past = h.t < 0.00001 || h.t > 0.99999;
      if (!past && base.s === from) continue;
    }
    choices.push({ s: r, d: q.distance - r.w / 2, score: q.distance - alignment * 0.5 });
  }
  choices.sort((a, b) => a.score - b.score);
  return choices.length &&
    (base.s === null || base.s.l !== from.l || h.t <= 0.00001 || h.t >= 0.99999)
    ? choices[0]
    : base;
}

/** Match GTFS to aligned roads, preserving the deck across grade-separated crossings. */
export function matchBusRoad(base, candidates, previous = null) {
  let best = null,
    score = Infinity;
  for (const r of candidates) {
    const h = projection(base.x, base.y, r),
      alignment = Math.abs(Math.cos(h.angle - base.r.angle));
    if (alignment < 0.72 || h.distance > Math.max(7, r.w / 2 + 3)) continue;
    const travel = Math.cos(h.angle - base.r.angle) >= 0 ? 1 : -1;
    if (!directions(r.t || {}).includes(travel)) continue;
    if (previous && r.l !== previous.l) {
      if (!connected(r, previous, base.x, base.y)) continue;
      const shared = [r.p, r.q].find((p, i) =>
        [previous.p, previous.q].some(
          (q, j) => r.nodes?.[i] != null && r.nodes[i] === previous.nodes?.[j],
        ),
      );
      if (
        !shared ||
        Math.hypot(base.x - shared[0], base.y - shared[1]) > Math.max(r.w, previous.w) / 2 + 1
      )
        continue;
    }
    const value = h.distance + (1 - alignment) * 12 + (previous && r.l !== previous.l ? 1.5 : 0);
    if (value < score) {
      score = value;
      best = r;
    }
  }
  if (best) return best;
  // Keep the known deck when the GTFS tangent is temporarily ambiguous at a corner.
  if (previous) return previous;
  return null;
}

export function lanePosition(arc, d, previous = null, next = null) {
  const f = Math.max(0, Math.min(1, d / arc.len)),
    off = laneOffset(arc.s.t, arc.s.w),
    base = [arc.p[0] + (arc.q[0] - arc.p[0]) * f, arc.p[1] + (arc.q[1] - arc.p[1]) * f];
  const normal = (a) => [-Math.sin(a.angle), Math.cos(a.angle)];
  const n = normal(arc);
  let ox = n[0] * off,
    oy = n[1] * off;
  const blend = (other, t) => {
    if (!other) return;
    const m = normal(other),
      o = laneOffset(other.s.t, other.s.w);
    ox = ox * (1 - t) + m[0] * o * t;
    oy = oy * (1 - t) + m[1] * o * t;
  };
  if (previous) blend(previous, 0.5 * Math.max(0, 1 - d / Math.min(6, arc.len / 2)));
  if (next) blend(next, 0.5 * Math.max(0, 1 - (arc.len - d) / Math.min(6, arc.len / 2)));
  return { x: base[0] + ox, y: base[1] + oy };
}
export function roadJoinPatches(segments) {
  const nodes = new Map(),
    out = [];
  for (const r of segments)
    for (let i = 0; i < 2; i++) {
      const id = r.nodes?.[i];
      if (id == null) continue;
      const p = i ? r.q : r.p,
        q = i ? r.p : r.q;
      if (!nodes.has(id)) nodes.set(id, []);
      nodes.get(id).push({ r, p, q });
    }
  for (const ends of nodes.values()) {
    for (const a of ends)
      for (const b of ends) {
        if (a.r.l <= b.r.l) continue;
        const al = Math.hypot(a.q[0] - a.p[0], a.q[1] - a.p[1]),
          bl = Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1]);
        if (al < 0.1 || bl < 0.1) continue;
        const dot =
          ((a.q[0] - a.p[0]) * (b.q[0] - b.p[0]) + (a.q[1] - a.p[1]) * (b.q[1] - b.p[1])) /
          (al * bl);
        if (dot > -0.45) continue;
        const point = (e, len) => [
          e.p[0] + ((e.q[0] - e.p[0]) * Math.min(2, len)) / len,
          e.p[1] + ((e.q[1] - e.p[1]) * Math.min(2, len)) / len,
        ];
        out.push({
          p: [point(b, bl), a.p, point(a, al)],
          w: Math.min(a.r.w, b.r.w),
          l: a.r.l,
          from: b.r.l,
          wUp: a.r.w,
          t: a.r.t,
        });
      }
  }
  return out;
}

/**
 * Camada em que um veículo deve ser desenhado. Na emenda entre uma via e outra mais alta
 * (rampa ou ponte), o asfalto da via de cima e o remendo da emenda avançam alguns metros
 * sobre a via de baixo; um veículo ali, ainda na camada de baixo, ficaria coberto. Então,
 * perto de uma emenda que sai da camada dele, o veículo sobe para a camada da emenda.
 * Só vale para emendas ligadas à camada do próprio veículo: quem passa por baixo de uma
 * ponte continua embaixo.
 * @param {number} x
 * @param {number} y
 * @param {number} level camada da via em que o veículo está
 * @param {Iterable<any>} joins emendas próximas (roadJoinPatches)
 * @param {number} [halfLength] metade do comprimento do veículo
 */
export function joinDrawLayer(x, y, level, joins, halfLength = 2.3) {
  let out = level;
  for (const j of joins) {
    if (j.from !== level || j.l <= out) continue;
    const reach = Math.max(j.w, j.wUp ?? j.w) / 2 + halfLength + 0.5;
    for (let i = 1; i < j.p.length; i++)
      if (projection(x, y, { p: j.p[i - 1], q: j.p[i] }).distance <= reach) {
        out = j.l;
        break;
      }
  }
  return out;
}

/** Detect a higher road deck covering a point; never infer physical connections from overlap. */
export function coveredByDeck(x, y, level, segments) {
  return segments.some((r) => r.l > level && projection(x, y, r).distance <= r.w / 2);
}

// Short segments at a junction can be crossed within a single movement step.
// Follow only shared endpoints, never an unrelated crossing or a parallel road.
export function connectedJunctionRoad(X, Y, from, candidates, oldX, oldY) {
  if (!from) return { s: null, d: Infinity };
  const travel = Math.hypot(X - oldX, Y - oldY),
    seen = new Set([from]),
    queue = [from];
  let best = null,
    score = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i];
    for (const b of candidates) {
      if (seen.has(b) || a.l !== b.l) continue;
      let join = null;
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < 2; j++) {
          const p = k ? a.q : a.p,
            q = j ? b.q : b.p;
          if (
            (a.nodes?.[k] != null && a.nodes[k] === b.nodes?.[j]) ||
            Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.35
          ) {
            if (Math.hypot(X - p[0], Y - p[1]) <= Math.max(a.w, b.w) / 2 + 2 + travel) join = p;
          }
        }
      if (!join) continue;
      const hit = projection(X, Y, b),
        edge = hit.distance - b.w / 2;
      if (edge > 0.2 + travel) continue;
      seen.add(b);
      queue.push(b);
      if (edge <= 0.2 && hit.distance < score) {
        score = hit.distance;
        best = { s: b, d: edge };
      }
    }
  }
  return best || { s: null, d: Infinity };
}

// Player movement follows the union of actual painted road surfaces, not only OSM graph edges.
// No changes to directed AI/GPS topology. Different levels still require explicit connections.
export function continuousSurfaceRoad(X, Y, from, candidates, oldX, oldY) {
  const none = { s: null, d: Infinity };
  if (!from || !Number.isFinite(oldX) || !Number.isFinite(oldY)) return none;
  const roads = [...new Set([from, ...candidates])].filter((r) => r.l === from.l);
  const edge = (r, x, y) => projection(x, y, r).distance - r.w / 2;
  if (edge(from, oldX, oldY) > 0.2) return none;
  let best = null;
  for (const r of roads) {
    const d = edge(r, X, Y);
    if (d <= 0.15 && (!best || d < best.d)) best = { s: r, d };
  }
  if (!best) return none;
  const distance = Math.hypot(X - oldX, Y - oldY),
    steps = Math.max(1, Math.ceil(distance / 0.15));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps,
      x = oldX + (X - oldX) * f,
      y = oldY + (Y - oldY) * f;
    if (!roads.some((r) => edge(r, x, y) <= 0.015)) return none;
  }
  return best;
}

// The round painted end of an elevated road overlaps the ramp. Switch the physical
// level as soon as the centre enters that cap while travelling towards a shared node.
export function rampTransition(X, Y, from, candidates, oldX, oldY) {
  const dx = X - oldX,
    dy = Y - oldY,
    travel = Math.hypot(dx, dy);
  if (!from || travel < 1e-6) return null;
  let best = null,
    score = Infinity;
  for (const r of candidates) {
    if (r.l === from.l) continue;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        if (from.nodes?.[i] == null || from.nodes[i] !== r.nodes?.[j]) continue;
        const joint = i ? from.q : from.p,
          origin = i ? from.p : from.q,
          end = j ? r.p : r.q;
        const u = [joint[0] - origin[0], joint[1] - origin[1]],
          v = [end[0] - joint[0], end[1] - joint[1]],
          ul = Math.hypot(...u),
          vl = Math.hypot(...v);
        if (ul < 0.1 || vl < 0.1 || (u[0] * v[0] + u[1] * v[1]) / (ul * vl) < 0.65) continue;
        if ((dx * v[0] + dy * v[1]) / (travel * vl) < 0.35) continue;
        const along = ((X - joint[0]) * v[0] + (Y - joint[1]) * v[1]) / vl;
        const hit = projection(X, Y, r),
          edge = hit.distance - r.w / 2;
        // Enter the upper cap early; leave the upper deck only past its painted cap.
        const threshold = r.l > from.l ? -Math.min(r.w / 2, ul * 0.8) : 0;
        if (along < threshold || along > Math.max(r.w, from.w) + travel || edge > 0.15) continue;
        if (hit.distance < score) {
          score = hit.distance;
          best = { s: r, d: edge };
        }
      }
  }
  return best;
}
