// @ts-check
import { drawMapIcon, mapIcons } from './map-icons.js';
import { directions, projection } from './roads.js';
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const key = (r, i) =>
  r.nodes?.[i] != null
    ? 'n' + r.nodes[i]
    : 'p' + (i ? r.q : r.p).map((n) => Math.round(n * 10)).join(':') + ':' + r.l;
/**
 * @param {(...args: any[]) => any} [inside]
 */
export function buildGPS(segments, inside = () => true) {
  const nodes = new Map(),
    edges = [],
    adj = new Map();
  for (const r of segments) {
    if (!inside(...r.p) || !inside(...r.q) || !inside((r.p[0] + r.q[0]) / 2, (r.p[1] + r.q[1]) / 2))
      continue;
    const len = dist(r.p, r.q);
    if (len < 0.1) continue;
    const a = key(r, 0),
      b = key(r, 1),
      e = { r, a, b, len };
    edges.push(e);
    nodes.set(a, r.p);
    nodes.set(b, r.q);
    for (const d of directions(r.t || {})) {
      const from = d === 1 ? a : b,
        to = d === 1 ? b : a;
      if (!adj.has(from)) adj.set(from, []);
      adj.get(from).push({ to, len });
    }
  }
  return { nodes, edges, adj };
}
export function snapGPS(graph, p, layer = null, max = 100) {
  let best = null;
  for (const e of graph.edges) {
    if (layer !== null && e.r.l !== layer) continue;
    const q = projection(...p, e.r);
    if (q.distance <= max && (!best || q.distance < best.distance)) best = { ...q, e };
  }
  return best;
}
class Heap {
  constructor() {
    this.a = [];
  }
  push(v) {
    let i = this.a.length;
    this.a.push(v);
    while (i) {
      const p = (i - 1) >> 1;
      if (this.a[p][0] <= v[0]) break;
      this.a[i] = this.a[p];
      i = p;
    }
    this.a[i] = v;
  }
  pop() {
    const a = this.a,
      top = a[0],
      v = a.pop();
    if (a.length) {
      let i = 0;
      while (i * 2 + 1 < a.length) {
        let j = i * 2 + 1;
        if (j + 1 < a.length && a[j + 1][0] < a[j][0]) j++;
        if (a[j][0] >= v[0]) break;
        a[i] = a[j];
        i = j;
      }
      a[i] = v;
    }
    return top;
  }
}
export function findGPS(graph, start, end, layer = null) {
  const s = snapGPS(graph, start, layer, 120),
    t = snapGPS(graph, end, 0, 150);
  if (!s || !t) return null;
  const sd = directions(s.e.r.t || {}),
    td = directions(t.e.r.t || {}),
    cost = new Map(),
    prev = new Map(),
    heap = new Heap();
  const finish = new Map();
  if (td.includes(1)) finish.set(t.e.a, t.t * t.e.len);
  if (td.includes(-1)) finish.set(t.e.b, (1 - t.t) * t.e.len);
  let best = Infinity,
    last = null,
    direct = false;
  const seed = (k, d) => {
    if (d < (cost.get(k) ?? Infinity)) {
      cost.set(k, d);
      heap.push([d, k]);
    }
  };
  if (sd.includes(1)) seed(s.e.b, (1 - s.t) * s.e.len);
  if (sd.includes(-1)) seed(s.e.a, s.t * s.e.len);
  if (s.e === t.e && ((t.t >= s.t && sd.includes(1)) || (t.t <= s.t && sd.includes(-1)))) {
    best = Math.abs(t.t - s.t) * s.e.len;
    direct = true;
  }
  while (heap.a.length) {
    const [d, k] = heap.pop();
    if (d !== cost.get(k)) continue;
    if (d >= best) break;
    if (finish.has(k) && d + finish.get(k) < best) {
      best = d + finish.get(k);
      last = k;
      direct = false;
    }
    for (const e of graph.adj.get(k) || []) {
      const nd = d + e.len;
      if (nd < (cost.get(e.to) ?? Infinity) && nd < best) {
        cost.set(e.to, nd);
        prev.set(e.to, k);
        heap.push([nd, e.to]);
      }
    }
  }
  if (!Number.isFinite(best)) return null;
  const path = [];
  if (!direct) {
    for (let k = last; k != null; k = prev.get(k)) path.push(graph.nodes.get(k));
    path.reverse();
  }
  return { points: [s.p, ...path, t.p], distance: best, target: t.p };
}
export function mapClick(view, w, h, px, py) {
  return [view.x + (px - w / 2) / view.zoom, view.y + (py - h / 2) / view.zoom];
}
export function routeDistance(points, x, y) {
  let best = Infinity,
    remaining = 0,
    total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  let used = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i],
      len = dist(p, q),
      h = projection(x, y, { p, q });
    if (h.distance < best) {
      best = h.distance;
      remaining = total - used - h.t * len;
    }
    used += len;
  }
  return { off: best, remaining: Math.max(0, remaining) };
}
export function drawGPSRoute(g, points, z) {
  if (!points || points.length < 2) return;
  g.save();
  g.beginPath();
  points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#231b38';
  g.lineWidth = 7 / z;
  g.stroke();
  g.strokeStyle = '#c892ff';
  g.lineWidth = 4 / z;
  g.stroke();
  g.restore();
}
export function drawRadar(
  g,
  {
    W,
    H,
    x,
    y,
    a,
    roads,
    rails,
    places,
    stations = [],
    stops = [],
    parked = null,
    route,
    target,
    rect = null,
  },
) {
  // rect: posição e tamanho vindos do layout (#radar-slot); sem ele, canto superior direito.
  const size = rect ? rect.size : Math.min(158, W * 0.32, H * 0.42),
    X = rect ? rect.x : W - size - 12,
    Y = rect ? rect.y : 62,
    r = size / 2,
    z = size / 220;
  g.save();
  g.translate(X + r, Y + r);
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#172124c9';
  g.fillRect(-r, -r, size, size);
  g.save();
  g.rotate(-a - Math.PI / 2);
  g.scale(z, z);
  g.translate(-x, -y);
  const near = (o) =>
    o.box[0] < x + 160 && o.box[2] > x - 160 && o.box[1] < y + 160 && o.box[3] > y - 160;
  for (const o of roads) {
    if (!near(o)) continue;
    g.beginPath();
    o.p.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = '#263537';
    g.lineWidth = Math.max(2 / z, o.w + 2);
    g.stroke();
    g.strokeStyle = '#b6c1b9';
    g.lineWidth = Math.max(1.1 / z, o.w * 0.65);
    g.stroke();
  }
  for (const o of rails) {
    if (!near(o)) continue;
    g.beginPath();
    o.p.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.strokeStyle = '#a08a65';
    g.lineWidth = 1 / z;
    g.stroke();
  }
  drawGPSRoute(g, route?.points, z);
  if (target) {
    g.fillStyle = '#cc95ff';
    g.beginPath();
    g.arc(...target, 5 / z, 0, 7);
    g.fill();
  }
  g.restore();
  for (const icon of radarIcons({ x, y, a, z, r, places, stations, stops, parked, target })) {
    drawMapIcon(g, icon.p, 1, icon.type, '', icon.color, icon.size);
  }
  g.fillStyle = '#fff';
  g.strokeStyle = '#243335';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(7, 8);
  g.lineTo(0, 4);
  g.lineTo(-7, 8);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  g.save();
  g.translate(X + r, Y + r);
  g.strokeStyle = '#e4eee8aa';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, r - 1, 0, 7);
  g.stroke();
  const n = -a - Math.PI / 2,
    nx = Math.sin(n) * (r - 10),
    ny = -Math.cos(n) * (r - 10);
  g.font = 'bold 10px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText('N', nx, ny);
  g.restore();
}

// The same categories and emoji used by the full map, in screen coordinates.
export function radarIcons({
  x,
  y,
  a,
  z,
  r,
  places = [],
  stations = [],
  stops = [],
  parked = null,
  target = null,
}) {
  const angle = -a - Math.PI / 2,
    c = Math.cos(angle),
    s = Math.sin(angle),
    project = (p) => {
      const dx = (p[0] - x) * z,
        dy = (p[1] - y) * z;
      return [dx * c - dy * s, dx * s + dy * c];
    };
  const candidates = [];
  const add = (p, type, color, priority = 1, size = 11) => {
    if (!p || !mapIcons[type] || !p.every(Number.isFinite)) return;
    const q = project(p),
      d = Math.hypot(...q);
    if (d > r - size / 2 - 4 || d < 12) return;
    candidates.push({ p: q, type, color, priority, size, d });
  };
  for (const o of places) {
    if (o.kind?.[0] === 'station') continue;
    add(o.p, o.kind?.[0], o.kind?.[2] || '#d7e3db', 1);
  }
  for (const o of stations) add(o.p, 'station', '#a4ceff', 2);
  for (const o of stops) add(o.p, 'bus', '#74c5ff', 0, 9);
  if (parked) add([parked.x, parked.y], 'car', '#67c7ff', 3, 12);
  const accepted = [],
    targetPoint = target ? project(target) : null;
  for (const o of candidates.sort((a, b) => b.priority - a.priority || a.d - b.d)) {
    if (accepted.length >= 18) break;
    if (targetPoint && Math.hypot(o.p[0] - targetPoint[0], o.p[1] - targetPoint[1]) < 8) continue;
    if (
      accepted.some((p) => Math.hypot(o.p[0] - p.p[0], o.p[1] - p.p[1]) < (o.size + p.size) / 2 + 6)
    )
      continue;
    accepted.push(o);
  }
  return accepted;
}
