// @ts-check
import { pointIndex, nearby } from './spatial-index.js';
import { grade, walkingSpeed } from './terrain.js';
import { phase, approachGroup, PED_GREEN } from './signals.js';
import { projection } from './roads.js';
import { WALK_OFFSET } from './road-art.js';
const colors = [
    '#b34b55',
    '#357e9a',
    '#d9aa45',
    '#657c56',
    '#815ea5',
    '#e8dfcb',
    '#2f3b4a',
    '#c0612e',
    '#3f8f7a',
    '#d4d4d4',
  ],
  skin = ['#e4b48b', '#b98058', '#79503b', '#f0c9a7', '#5c3a28'],
  hair = ['#2a1d16', '#4a3020', '#1b1b1b', '#8a5a2b', '#c9a15a', '#6b6b6b'],
  umbrellas = ['#1f3a5f', '#b3263a', '#2f6b3a', '#222831', '#e0a11b', '#6a3d9a'];
/** Pseudoaleatório estável a partir de inteiros (mesmo lugar e hora, mesmas pessoas). */
const hashRand = (...n) => {
  let h = 0x9e3779b9;
  for (const v of n) h = Math.imul(h ^ (v | 0), 0x85ebca6b) ^ (h >>> 13);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};
const look = (r) => ({
  color: colors[(r() * colors.length) | 0],
  skin: skin[(r() * skin.length) | 0],
  hair: hair[(r() * hair.length) | 0],
  umbrella: umbrellas[(r() * umbrellas.length) | 0],
  bag: r() < 0.18,
  ...gender(r),
});
// Mulheres e homens na rua; parte das mulheres com cabelo comprido (visto de cima, nas costas).
const gender = (r) => {
  const female = r() < 0.5;
  return { female, longHair: female ? r() < 0.75 : r() < 0.05 };
};
export const personLook = look;

/**
 * Quantas pessoas na rua em relação ao normal, pela hora e pela chuva.
 * @param {number} hour
 * @param {number} rain 0–1
 */
export function crowdFactor(hour, rain = 0) {
  const h = ((hour % 24) + 24) % 24;
  const base =
    h < 5
      ? 0.15
      : h < 6.5
        ? 0.45
        : h < 9.5
          ? 1.15
          : h < 16.5
            ? 0.9
            : h < 19.5
              ? 1.2
              : h < 22
                ? 0.7
                : 0.35;
  return base * (1 - Math.min(1, rain) * 0.45);
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function sidewalk(s, side) {
  const dx = s.q[0] - s.p[0],
    dy = s.q[1] - s.p[1],
    len = Math.hypot(dx, dy) || 1,
    off = s.w / 2 + WALK_OFFSET;
  return {
    p: [s.p[0] - (dy / len) * off * side, s.p[1] + (dx / len) * off * side],
    q: [s.q[0] - (dy / len) * off * side, s.q[1] + (dx / len) * off * side],
    l: s.l,
  };
}

export function walkingPaths(segments, crossings, inside) {
  const paths = [];
  for (const s of segments) {
    if (
      s.l < 0 ||
      s.t.sidewalk === 'no' ||
      s.t.foot === 'no' ||
      /^(motorway|trunk)(_link)?$/.test(s.t.highway) ||
      s.t.highway === 'track'
    )
      continue;
    for (const side of [-1, 1]) {
      if ((s.t.sidewalk === 'left' && side !== -1) || (s.t.sidewalk === 'right' && side !== 1))
        continue;
      const r = sidewalk(s, side);
      if (distance(r.p, r.q) >= 0.5 && inside(...r.p) && inside(...r.q))
        paths.push({ ...r, s, side });
    }
  }
  for (const c of crossings) {
    const a = c.angle + Math.PI / 2,
      h = c.w / 2 + WALK_OFFSET,
      p = [c.p[0] - Math.cos(a) * h, c.p[1] - Math.sin(a) * h],
      q = [c.p[0] + Math.cos(a) * h, c.p[1] + Math.sin(a) * h];
    if (inside(...p) && inside(...q)) paths.push({ p, q, l: c.l, cross: true, mark: c });
  }
  return paths;
}
// Split sidewalks at mapped crossings, connect endpoints without cutting across road centre lines.
export function buildWalkGraph(paths, inside, lights = [], roads = []) {
  const roadCells = new Map();
  for (const r of roads) {
    for (
      let x = Math.floor((Math.min(r.p[0], r.q[0]) - r.w) / 25);
      x <= Math.floor((Math.max(r.p[0], r.q[0]) + r.w) / 25);
      x++
    )
      for (
        let y = Math.floor((Math.min(r.p[1], r.q[1]) - r.w) / 25);
        y <= Math.floor((Math.max(r.p[1], r.q[1]) + r.w) / 25);
        y++
      ) {
        const k = x + ',' + y;
        if (!roadCells.has(k)) roadCells.set(k, []);
        roadCells.get(k).push(r);
      }
  }
  const safe = (a, b, l) => {
    const n = Math.max(1, Math.ceil(distance(a, b) / 0.5));
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        x = a[0] + (b[0] - a[0]) * f,
        y = a[1] + (b[1] - a[1]) * f;
      if (!inside(x, y)) return false;
      for (const r of roadCells.get(Math.floor(x / 25) + ',' + Math.floor(y / 25)) || [])
        if (r.l === l && projection(x, y, r).distance < r.w / 2 - 0.15) return false;
    }
    return true;
  };
  const nodes = [],
    edges = [],
    cells = new Map(),
    walk = paths.filter((p) => !p.cross),
    cross = paths.filter((p) => p.cross),
    cuts = new Map(walk.map((p) => [p, [0, 1]])),
    links = [];
  const node = (p, l) => {
    const n = { id: nodes.length, p, l, edges: [] };
    nodes.push(n);
    return n;
  };
  const edge = (a, b, mark = null, connector = false) => {
    const raw = distance(a.p, b.p);
    if (a === b || (!connector && raw < 0.01) || (!mark && !safe(a.p, b.p, a.l))) return;
    const len = Math.max(0.01, raw);
    const e = { a, b, len, mark, connector };
    edges.push(e);
    a.edges.push(e);
    b.edges.push(e);
  };
  const index = (p) => {
    for (
      let x = Math.floor((Math.min(p.p[0], p.q[0]) - 4) / 25);
      x <= Math.floor((Math.max(p.p[0], p.q[0]) + 4) / 25);
      x++
    )
      for (
        let y = Math.floor((Math.min(p.p[1], p.q[1]) - 4) / 25);
        y <= Math.floor((Math.max(p.p[1], p.q[1]) + 4) / 25);
        y++
      ) {
        const k = x + ',' + y;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(p);
      }
  };
  walk.forEach(index);
  for (const c of cross) {
    const ends = [c.p, c.q].map((p) => {
      let best = null;
      for (const w of cells.get(Math.floor(p[0] / 25) + ',' + Math.floor(p[1] / 25)) || []) {
        if (w.l !== c.l) continue;
        const h = projection(...p, w);
        if (h.distance < 3 && (!best || h.distance < best.distance)) best = { ...h, w };
      }
      return best;
    });
    if (ends.every(Boolean) && ends[0].w !== ends[1].w) {
      for (const h of ends) cuts.get(h.w).push(h.t);
      links.push({ c, ends });
    }
  }
  const endpoints = new Map(),
    byPath = new Map();
  for (const w of walk) {
    const ts = [...new Set(cuts.get(w))].sort((a, b) => a - b),
      ns = ts.map((t) =>
        node([w.p[0] + (w.q[0] - w.p[0]) * t, w.p[1] + (w.q[1] - w.p[1]) * t], w.l),
      );
    byPath.set(w, { ts, ns });
    for (let i = 1; i < ns.length; i++) edge(ns[i - 1], ns[i]);
    for (const [i, n] of /** @type {[number, any][]} */ ([
      [0, ns[0]],
      [1, ns.at(-1)],
    ])) {
      const key =
        w.l + ':' + (w.s.nodes?.[i] ?? w.s[i ? 'q' : 'p'].map((v) => v.toFixed(2)).join(','));
      if (!endpoints.has(key)) endpoints.set(key, []);
      endpoints.get(key).push({ n, w, i });
    }
  }
  for (const group of endpoints.values())
    for (let i = 0; i < group.length; i++)
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i],
          b = group[j];
        if (a.w === b.w || distance(a.n.p, b.n.p) > 9) continue;
        const sameSide = a.i === b.i ? a.w.side !== b.w.side : a.w.side === b.w.side;
        if (!sameSide) continue;
        const mid = [(a.n.p[0] + b.n.p[0]) / 2, (a.n.p[1] + b.n.p[1]) / 2];
        if (!inside(...mid)) continue;
        const center = a.w.s[a.i ? 'q' : 'p'];
        if (distance(mid, center) < Math.min(a.w.s.w, b.w.s.w) / 2 - 0.15) continue;
        edge(a.n, b.n, null, true);
      }
  for (const { c, ends } of links) {
    const ns = ends.map((h) => {
      const b = byPath.get(h.w);
      return b.ns[b.ts.indexOf(h.t)];
    });
    if (distance(ns[0].p, c.p) > 3 || distance(ns[1].p, c.q) > 3) continue;
    const light = lights
      .filter((l) => l.l === c.l && distance(l.p, c.mark.p) < 18)
      .sort((a, b) => distance(a.p, c.mark.p) - distance(b.p, c.mark.p))[0];
    edge(ns[0], ns[1], { ...c.mark, light });
  }
  return { nodes, edges: edges.filter((e) => !e.connector && !e.mark && e.len > 1) };
}
export function planWalk(start, min = 100, max = 450, rng = Math.random) {
  const seen = new Set([start.id]),
    route = [];
  let n = start,
    total = 0;
  while (total < max && route.length < 120) {
    const options = n.edges
      .map((e) => ({ e, to: e.a === n ? e.b : e.a }))
      .filter((o) => !seen.has(o.to.id));
    if (!options.length) break;
    const o = options[Math.floor(rng() * options.length)];
    route.push({ from: n, to: o.to, e: o.e });
    seen.add(o.to.id);
    total += o.e.len;
    n = o.to;
    if (total >= min && rng() < 0.12) break;
  }
  return { route, total };
}
export function canCross(mark, time) {
  if (!mark.light) return true;
  const l = mark.light,
    g = approachGroup(mark.angle, l.axis); // conservative: start only when both vehicle phases red or parallel traffic green with enough crossing time
  const t = (((time + l.offset) % 46) + 46) % 46;
  if (l.ped) return t >= PED_GREEN + 4 && t < 44; // semáforo de pedestre: carros no vermelho
  return g === 0 ? t >= 24 && t < 32 : t >= 1 && t < 9;
}
export function makePeople() {
  return { people: [], timer: 0, idle: [], idleKey: '' };
}

/**
 * Gente parada na porta dos estabelecimentos abertos e sentada nas mesinhas da calçada.
 * Determinístico por lugar e por bloco de 2 horas: as mesmas pessoas enquanto o jogador
 * está por perto, sem surgir e sumir a cada quadro.
 * @param {any} state
 * @param {any[]} places locais com interior (porta)
 * @param {number} x posição do jogador
 * @param {number} y
 * @param {number} hour hora do jogo
 * @param {number} rain 0–1
 * @param {(place: any) => {open: boolean, front: any}} info aberto? e geometria da fachada
 */
export function updateIdlers(state, places, x, y, hour, rain, info) {
  const block = Math.floor(hour / 2),
    wet = rain > 0.3,
    near = places.filter(
      (p) => p.interior && p.kind[0] !== 'house' && Math.hypot(p.p[0] - x, p.p[1] - y) < 120,
    ),
    key = block + ':' + wet + ':' + near.map((p) => p.id ?? p.name).join('|');
  if (key === state.idleKey) return;
  state.idleKey = key;
  state.idle = [];
  for (const place of near) {
    const { open, front } = info(place);
    if (!open) continue;
    const door = place.interior.door,
      seed = Math.round(door.mid[0] * 13 + door.mid[1] * 7),
      ux = Math.cos(door.angle),
      uy = Math.sin(door.angle),
      [nx, ny] = door.n,
      crowd = crowdFactor(hour, rain);
    // na porta: 0 a 3 pessoas, menos na chuva e de madrugada
    const busy = place.kind[0] === 'market' || place.kind[0] === 'station' ? 2 : 1,
      standing = Math.round((1 + hashRand(seed, block) * 3) * crowd * busy);
    for (let k = 0; k < standing; k++) {
      const r = (i) => hashRand(seed, block, k, i),
        along = (r(1) - 0.5) * (3 + busy * 2),
        out = 1.4 + r(2) * 1.2;
      let n = 2;
      state.idle.push({
        x: door.mid[0] + ux * along + nx * out,
        y: door.mid[1] + uy * along + ny * out,
        a: Math.atan2(-ny, -nx) + (r(3) - 0.5) * 2,
        l: 0,
        seated: false,
        phase: r(4) * 6,
        ...look(() => r(++n + 10)),
        bag: place.kind[0] === 'market' ? r(30) < 0.5 : r(30) < 0.15,
      });
    }
    // sentados nas mesinhas, só sem chuva
    if (!wet && front?.tables?.length)
      front.tables.forEach((t, ti) =>
        t.seats.forEach((s, si) => {
          if (hashRand(seed, block, ti, si, 99) > 0.42 * crowd + 0.1) return;
          let n = 0;
          state.idle.push({
            x: s.p[0],
            y: s.p[1],
            a: s.a,
            l: 0,
            seated: true,
            phase: hashRand(seed, ti, si) * 6,
            ...look(() => hashRand(seed, block, ti, si, ++n)),
            bag: false,
          });
        }),
      );
  }
}
export function makeWalker(route) {
  const s = route[0];
  return {
    route,
    index: 0,
    d: 0,
    path: { p: s.from.p, q: s.to.p },
    dir: 1,
    speed: 1.1 + Math.random() * 0.45,
    ...look(Math.random),
    phase: 0,
    l: s.from.l,
    x: s.from.p[0],
    y: s.from.p[1],
    wait: false,
    crossing: false,
  };
}
export function updatePeople(
  state,
  dt,
  x,
  y,
  graph,
  stops,
  vehicles,
  inside,
  limit = 65,
  time = 0,
  terrain = null,
) {
  state.people = state.people
    .filter((p) => !p.done && !p.onboard && Math.hypot(p.x - x, p.y - y) < 320)
    .slice(0, limit);
  state.timer += dt;
  if (state.timer > 0.6) {
    state.timer = 0;
    const nearbyEdges = nearby(
      (graph.spawnIndex ??= pointIndex(graph.edges, (e) => e.a.p, 128)),
      x,
      y,
      190,
    ).filter((e) => Math.hypot(e.a.p[0] - x, e.a.p[1] - y) < 190);
    for (let i = 0; i < 12 && state.people.length < limit && nearbyEdges.length; i++) {
      const e = nearbyEdges[(Math.random() * nearbyEdges.length) | 0],
        start = Math.random() < 0.5 ? e.a : e.b;
      const plan = planWalk(start, 100, 450);
      if (
        plan.total < 65 ||
        Math.hypot(start.p[0] - x, start.p[1] - y) < 12 ||
        state.people.some((p) => distance([p.x, p.y], start.p) < 2)
      )
        continue;
      state.people.push(makeWalker(plan.route));
    }
    for (const s of stops) {
      if (
        state.people.length >= limit ||
        Math.hypot(s.p[0] - x, s.p[1] - y) > 130 ||
        state.people.some((p) => p.stop === s.id)
      )
        continue;
      const e = nearbyEdges.find((e) => projection(...s.p, { p: e.a.p, q: e.b.p }).distance < 2);
      if (!e) continue;
      const at = projection(...s.p, { p: e.a.p, q: e.b.p }).p;
      state.people.push({
        x: at[0],
        y: at[1],
        l: e.a.l,
        path: { p: e.a.p, q: e.b.p },
        dir: 1,
        wait: true,
        stop: s.id,
        remaining: 90 + Math.random() * 90,
        ...look(Math.random),
        phase: 0,
      });
    }
  }
  for (const p of state.people) {
    if (p.stop) {
      if (p.onboard) continue;
      p.remaining -= dt;
      if (p.remaining <= 0) p.done = true;
      continue;
    }
    const s = p.route[p.index];
    if (!s) {
      p.done = true;
      continue;
    }
    p.path = { p: s.from.p, q: s.to.p };
    p.l = s.from.l;
    p.crossing = !!s.e.mark && p.d > 0;
    p.wait = false;
    if (s.e.mark && p.d === 0) {
      const m = s.e.mark,
        near = vehicles.some(
          (v) =>
            v.l === p.l &&
            distance([v.x, v.y], m.p) < 7 &&
            (v.speed == null || Math.abs(v.speed) > 0.5),
        );
      if (!canCross(m, time) || near) {
        p.wait = true;
        continue;
      }
      p.crossing = true;
    }
    const speed = walkingSpeed(
      p.speed,
      grade(terrain, p.x, p.y, Math.atan2(s.to.p[1] - s.from.p[1], s.to.p[0] - s.from.p[0]), p.l),
    );
    p.phase += (dt * 9 * speed) / p.speed;
    p.d = Math.min(s.e.len, p.d + speed * dt);
    const f = p.d / s.e.len;
    p.x = s.from.p[0] + (s.to.p[0] - s.from.p[0]) * f;
    p.y = s.from.p[1] + (s.to.p[1] - s.from.p[1]) * f;
    if (f >= 1) {
      p.index++;
      p.d = 0;
      p.crossing = false;
      if (p.index >= p.route.length) p.done = true;
    }
  }
}
export function pedestrianLimit(vehicle, people, angle) {
  let target = Infinity;
  const ux = Math.cos(angle),
    uy = Math.sin(angle);
  for (const p of people) {
    if (!p.crossing || p.l !== vehicle.l) continue;
    const dx = p.x - vehicle.x,
      dy = p.y - vehicle.y,
      front = dx * ux + dy * uy;
    if (front > 0 && front < 18 && Math.abs(-dx * uy + dy * ux) < 3.2)
      target = Math.min(target, Math.sqrt(2 * 4 * Math.max(0, front - (vehicle.bus ? 7 : 3.5))));
  }
  return target;
}
export function drawPerson(g, p, stride, rain, seated) {
  g.fillStyle = '#21302566';
  g.beginPath();
  g.ellipse(0.18, 0.16, 0.5, 0.32, 0, 0, 7);
  g.fill();
  if (!seated) {
    g.fillStyle = '#343d43';
    g.fillRect(-0.38 + stride, -0.23, 0.37, 0.15);
    g.fillRect(-0.38 - stride, 0.08, 0.37, 0.15);
  }
  g.fillStyle = p.color;
  g.beginPath();
  g.ellipse(-0.05, 0, 0.34, 0.3, 0, 0, 7);
  g.fill();
  if (p.bag) {
    g.fillStyle = '#efe9da';
    g.fillRect(-0.12, 0.27, 0.28, 0.2);
  }
  if (rain > 0.3 && !seated) {
    // guarda-chuva aberto cobre a pessoa vista de cima
    g.fillStyle = p.umbrella || '#1f3a5f';
    g.beginPath();
    g.arc(0.05, 0, 0.62, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 0.04;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.moveTo(0.05, 0);
      g.lineTo(0.05 + Math.cos((k * Math.PI) / 2) * 0.62, Math.sin((k * Math.PI) / 2) * 0.62);
      g.stroke();
    }
    return;
  }
  if (p.longHair) {
    g.fillStyle = p.hair || '#2a1d16';
    g.beginPath();
    g.ellipse(0.05, 0, 0.2, 0.13, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = p.skin;
  g.beginPath();
  g.arc(0.23, 0, p.female ? 0.17 : 0.19, 0, 7);
  g.fill();
  g.fillStyle = p.hair || '#2a1d16';
  g.beginPath();
  g.arc(0.19, 0, 0.17, Math.PI * 0.5, Math.PI * 1.5);
  g.fill();
}
export function drawPeople(g, state, l, b, zoom, rain = 0) {
  if (zoom < 2.4) return;
  if (l === 0)
    for (const p of state.idle || []) {
      if (p.x < b[0] || p.x > b[2] || p.y < b[1] || p.y > b[3]) continue;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a + (p.seated ? 0 : Math.sin(Date.now() / 1400 + p.phase) * 0.25));
      drawPerson(g, p, 0, rain, p.seated);
      g.restore();
    }
  for (const p of state.people) {
    if (p.l !== l || p.x < b[0] || p.x > b[2] || p.y < b[1] || p.y > b[3]) continue;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(
      Math.atan2(p.path.q[1] - p.path.p[1], p.path.q[0] - p.path.p[0]) + (p.dir < 0 ? Math.PI : 0),
    );
    drawPerson(g, p, p.wait ? 0 : Math.sin(p.phase) * 0.23, rain, false);
    g.restore();
  }
}
