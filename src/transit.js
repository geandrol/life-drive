// @ts-check
import { drawSprite, hasSprite } from './vehicle-sprites.js';
import { drawUrbanBus } from './vehicle-art.js';
// Simulated rail service on connected OSM rail geometry, not a timetable.
export function railRoutes(rails) {
  const edges = [],
    adj = new Map(),
    key = (p) => p.map((n) => Math.round(n * 10)).join(':');
  for (const r of rails) {
    if (r.t.railway !== 'rail' || r.t.service || ['yard', 'siding', 'spur'].includes(r.t.usage))
      continue;
    for (let i = 1; i < r.p.length; i++) {
      const p = r.p[i - 1],
        q = r.p[i],
        len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.1) continue;
      const a = r.nodes?.[i - 1] != null ? 'n' + r.nodes[i - 1] : key(p),
        b = r.nodes?.[i] != null ? 'n' + r.nodes[i] : key(q),
        e = { p, q, a, b, len, l: r.l, name: r.t.name || '' };
      edges.push(e);
      for (const k of [a, b]) {
        if (!adj.has(k)) adj.set(k, []);
        adj.get(k).push(e);
      }
    }
  }
  const used = new Set(),
    routes = [];
  const walk = (start, k) => {
    let e = start,
      parts = [],
      length = 0;
    while (e && !used.has(e)) {
      used.add(e);
      const forward = e.a === k,
        p = forward ? e.p : e.q,
        q = forward ? e.q : e.p;
      parts.push({ p, q, l: e.l, len: e.len, start: length, name: e.name });
      length += e.len;
      k = forward ? e.b : e.a;
      const options = (adj.get(k) || []).filter((n) => !used.has(n));
      const dx = q[0] - p[0],
        dy = q[1] - p[1];
      e = options.sort((a, b) => {
        const score = (n) => {
          const z = n.a === k ? n.q : n.p;
          return ((z[0] - q[0]) * dx + (z[1] - q[1]) * dy) / (n.len * Math.hypot(dx, dy));
        };
        return score(b) - score(a);
      })[0];
    }
    if (length >= 150) routes.push({ parts, length });
  };
  for (const e of edges) if (!used.has(e) && adj.get(e.a).length === 1) walk(e, e.a);
  for (const e of edges) if (!used.has(e) && adj.get(e.b).length === 1) walk(e, e.b);
  for (const e of edges) if (!used.has(e)) walk(e, e.a);
  return routes.sort((a, b) => b.length - a.length).slice(0, 4);
}
export function railPosition(route, d) {
  d = Math.max(0, Math.min(route.length, d));
  const s = route.parts.find((p) => d <= p.start + p.len) || route.parts.at(-1),
    f = (d - s.start) / s.len;
  return {
    x: s.p[0] + (s.q[0] - s.p[0]) * f,
    y: s.p[1] + (s.q[1] - s.p[1]) * f,
    l: s.l,
    angle: Math.atan2(s.q[1] - s.p[1], s.q[0] - s.p[0]),
  };
}
/**
 * Cores oficiais das linhas da CPTM (e do Metrô) pelo nome da via no OSM. Guaianases fica na
 * Linha 11-Coral (Expresso Leste).
 */
export const LINE_COLORS = {
  'Linha 7': '#ca016b', // Rubi
  'Linha 8': '#97a098', // Diamante
  'Linha 9': '#01a9a7', // Esmeralda
  'Linha 10': '#049fc3', // Turquesa
  'Linha 11': '#f04e23', // Coral
  'Linha 12': '#083e89', // Safira
  'Linha 13': '#00b352', // Jade
  'Linha 3': '#ee372f', // Vermelha (Metrô)
};
export function lineColor(name = '') {
  const m = /Linha\s*(\d+)/i.exec(name);
  return (m && LINE_COLORS['Linha ' + Number(m[1])]) || null;
}
export function makeTrains(rails, stations = []) {
  return railRoutes(rails).map((route, i) => {
    const stops = [];
    for (const s of stations) {
      let best = null;
      for (const p of route.parts) {
        const dx = p.q[0] - p.p[0],
          dy = p.q[1] - p.p[1],
          f = Math.max(
            0,
            Math.min(1, ((s.p[0] - p.p[0]) * dx + (s.p[1] - p.p[1]) * dy) / (p.len * p.len)),
          ),
          at = p.start + f * p.len,
          d = Math.hypot(s.p[0] - p.p[0] - f * dx, s.p[1] - p.p[1] - f * dy);
        if (!best || d < best.d) best = { at, d };
      }
      if (best && best.d < 100)
        stops.push({ ...s, at: Math.max(34, Math.min(route.length - 34, best.at)) });
    }
    // linha do trem: o nome mais comum entre os trechos da rota
    const names = new Map();
    for (const p of route.parts) if (p.name) names.set(p.name, (names.get(p.name) || 0) + p.len);
    const line = [...names].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    return {
      route,
      line,
      color: lineColor(line),
      stops,
      d: stops.length ? 34 : Math.min(route.length - 40, 70 + i * 100),
      dir: 1,
      paint: i % 3,
      speed: 0,
      wait: i * 3,
      lastStop: null,
      passengers: [],
    };
  });
}
/**
 * @param {(...args: any[]) => any} [onStop]
 */
export function stepTrains(trains, dt, onStop = () => {}) {
  for (const t of trains) {
    if (t.wait > 0) {
      t.wait = Math.max(0, t.wait - dt);
      continue;
    }
    t.atStation = null;
    const min = 34,
      max = t.route.length - 34,
      station = t.stops
        ?.filter((s) => s.id !== t.lastStop && (s.at - t.d) * t.dir >= 0)
        .sort((a, b) => (a.at - b.at) * t.dir)[0],
      end = station?.at ?? (t.dir > 0 ? max : min),
      remaining = Math.max(0, (end - t.d) * t.dir);
    t.speed = Math.min(15, t.speed + dt * 0.8, Math.sqrt(2 * 1.1 * remaining));
    t.d += t.dir * Math.min(remaining, t.speed * dt);
    if (remaining < 0.4 || Math.abs(end - t.d) < 0.05) {
      t.d = end;
      t.speed = 0;
      if (station) {
        t.lastStop = station.id;
        t.wait = 22;
        t.atStation = station.name;
        onStop(
          t,
          station,
          t.stops.filter((s) => (s.at - t.d) * t.dir > 1),
        );
      } else {
        t.dir *= -1;
        t.lastStop = null;
        t.wait = 12;
      }
    }
  }
}
export function drawTrains(g, trains, layer, b) {
  for (const t of trains)
    for (let i = -1; i <= 1; i++) {
      const p = railPosition(t.route, t.d + i * 21);
      if (p.l !== layer || p.x < b[0] - 25 || p.x > b[2] + 25 || p.y < b[1] - 25 || p.y > b[3] + 25)
        continue;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angle);
      g.fillStyle = '#202a2d88';
      g.fillRect(-10 + 0.5, -1.6 + 0.5, 20, 3.2);
      // Trem desenhado por artista: cada carro de 20 m são duas metades do desenho.
      if (hasSprite('train_head')) {
        g.save();
        g.translate(5, 0);
        drawSprite(g, 'train_head', null, 10, 3.2);
        g.restore();
        g.save();
        g.translate(-5, 0);
        drawSprite(g, 'train_tail', null, 10, 3.2);
        g.restore();
        // faixas na cor da linha (Coral na Linha 11) ao longo do teto e nas pontas
        const lc = t.color || '#c8202b';
        g.fillStyle = lc;
        g.fillRect(-9.6, -1.42, 19.2, 0.24);
        g.fillRect(-9.6, 1.18, 19.2, 0.24);
        if (i === 1) g.fillRect(9.2, -1.1, 0.5, 2.2);
        if (i === -1) g.fillRect(-9.7, -1.1, 0.5, 2.2);
        g.restore();
        continue;
      }
      const colors = ['#b93239', '#3175a0', '#d78c36'];
      g.fillStyle = '#c5cbd0';
      g.beginPath();
      g.roundRect(-10, -1.5, 20, 3, i === 0 ? 0.2 : 0.65);
      g.fill();
      g.fillStyle = t.color || colors[t.paint || 0];
      g.fillRect(-9.8, -1.45, 19.6, 0.45);
      g.fillRect(-9.8, 1, 19.6, 0.45);
      g.fillStyle = '#344d5d';
      for (let x = -8; x < 9; x += 2.5) {
        g.fillRect(x, -0.95, 1.6, 0.38);
        g.fillRect(x, 0.57, 1.6, 0.38);
      }
      g.fillStyle = '#75838a';
      g.fillRect(-2, -0.5, 4, 1);
      if (i !== 0) {
        g.fillStyle = '#263d4e';
        g.fillRect(i < 0 ? -9.7 : 8.6, -1.1, 1.1, 2.2);
        g.fillStyle = '#fff0cb';
        g.fillRect(i < 0 ? -9.95 : 9.7, -1.1, 0.18, 0.27);
        g.fillRect(i < 0 ? -9.95 : 9.7, 0.83, 0.18, 0.27);
      }
      g.restore();
    }
}
export function drawBus(g, b) {
  drawUrbanBus(g, b);
}
export function busRoad(r) {
  return (
    r.s.w >= 6.3 &&
    /^(primary|secondary|tertiary|trunk|residential|unclassified)(_link)?$/.test(
      r.s.t.highway || '',
    )
  );
}

// Render ballast, sleepers and two distinct steel rails on the mapped centreline.
export function drawTrack(g, o, zoom, ballast) {
  const p = o.p;
  if (
    p.length < 2 ||
    !['rail', 'light_rail', 'subway', 'tram', 'narrow_gauge'].includes(o.t.railway)
  )
    return;
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  const stroke = (pts, color, width) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  };
  stroke(p, zoom >= 2 ? ballast : '#777065', 3.7);
  if (zoom >= 2) {
    let carry = 0;
    g.strokeStyle = '#4b4137';
    g.lineWidth = 0.22;
    g.beginPath();
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy);
      if (len < 0.001) continue;
      for (let d = carry; d < len; d += 0.65) {
        const x = a[0] + (dx * d) / len,
          y = a[1] + (dy * d) / len,
          nx = (-dy / len) * 1.25,
          ny = (dx / len) * 1.25;
        g.moveTo(x - nx, y - ny);
        g.lineTo(x + nx, y + ny);
      }
      carry = (((carry - len) % 0.65) + 0.65) % 0.65;
    }
    g.stroke();
  }
  for (const side of [-1, 1]) {
    const pts = p.map((a, i) => {
      const u = p[Math.max(0, i - 1)],
        v = p[Math.min(p.length - 1, i + 1)],
        dx = v[0] - u[0],
        dy = v[1] - u[1],
        len = Math.hypot(dx, dy) || 1,
        off = 0.8 * side;
      return [a[0] - (dy / len) * off, a[1] + (dx / len) * off];
    });
    stroke(pts, '#333b3e', 0.28);
    stroke(pts, '#d7d9d5', 0.13);
  }
  g.restore();
}
