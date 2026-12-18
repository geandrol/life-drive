// @ts-check
import { vehicleBox, boxesOverlap, movingCollision } from './vehicle-collision.js';
import { angleDelta, turnSpeed, busStep, smoothHeading, followLimit } from './bus-motion.js';
import { busLateralPosition, mergeClear } from './bus-curb.js';
import { grade, slopeTarget, slopeAcceleration } from './terrain.js';
import { pedestrianLimit } from './pedestrians.js';
// Official geometry, simulated service frequency and dwell times.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function prepareBusData(data, project) {
  const xy = (p) => project({ lon: p[0], lat: p[1] }),
    stops = new Map(data.stops.map((s) => [s.id, { ...s, p: xy(s.p) }]));
  const routes = [];
  for (const r of data.routes) {
    const points = r.p.map(xy),
      parts = [];
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        len = dist(a, b);
      if (len < 0.1) continue;
      parts.push({ a, b, len, start: length });
      length += len;
    }
    if (length < 35) continue;
    const halt = [];
    for (const id of r.stops) {
      const s = stops.get(id);
      if (!s) continue;
      let best = null;
      for (const p of parts) {
        const dx = p.b[0] - p.a[0],
          dy = p.b[1] - p.a[1],
          f = Math.max(
            0,
            Math.min(1, ((s.p[0] - p.a[0]) * dx + (s.p[1] - p.a[1]) * dy) / (p.len * p.len)),
          ),
          d = dist(s.p, [p.a[0] + dx * f, p.a[1] + dy * f]);
        if (!best || d < best.d) best = { d, at: p.start + f * p.len };
      }
      if (best && best.d < 22 && best.at > 5 && best.at < length - 5)
        halt.push({ ...s, at: best.at });
    }
    halt.sort((a, b) => a.at - b.at);
    routes.push({
      ...r,
      parts,
      length,
      halt: halt.filter((s, i) => !i || s.at - halt[i - 1].at > 7),
    });
  }
  return { routes, stops: [...stops.values()] };
}
export function busPosition(r, d) {
  const p = r.parts.find((p) => d <= p.start + p.len) || r.parts.at(-1),
    f = Math.max(0, Math.min(1, (d - p.start) / p.len)),
    angle = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]);
  return {
    x: p.a[0] + (p.b[0] - p.a[0]) * f,
    y: p.a[1] + (p.b[1] - p.a[1]) * f,
    r: { angle },
    l: 0,
    bus: true,
  };
}
/**
 * @param {(...args: any[]) => any} [onStop]
 * @param {(bus: any) => number | {speed: number, gap: number}} [signalLimit]
 */
export function stepOfficial(
  state,
  dt,
  x,
  y,
  traffic,
  player,
  roadAt,
  people = [],
  terrain = null,
  onStop = () => {},
  signalLimit = () => Infinity,
) {
  state.clock += dt;
  const max = 18;
  state.buses = state.buses.filter((b) => b.playerRiding || b.d < b.route.length);
  if (state.clock > 2) {
    state.clock = 0;
    const pool = state.routes.filter(
      (r) =>
        !state.buses.some((b) => b.route === r) && r.parts.some((p) => dist(p.a, [x, y]) < 850),
    );
    if (pool.length && state.buses.length < max) {
      const route = pool[(Math.random() * pool.length) | 0];
      /** @type {any} */
      const candidate = {
        route,
        paintVariant: Math.random() < 0.5 ? 0 : 1,
        d: 0,
        speed: 0,
        wait: 0,
        next: 0,
        ...busPosition(route, 0),
      };
      const road = roadAt(candidate.x, candidate.y, candidate, null);
      candidate.road = road;
      candidate.l = road?.l ?? 0;
      Object.assign(candidate, busLateralPosition(candidate, road, null, null, 0));
      candidate.l = road?.l ?? 0;
      if (
        ![...traffic, ...state.buses, player].some((t) =>
          boxesOverlap(vehicleBox(candidate), vehicleBox(t)),
        )
      )
        state.buses.push(candidate);
    }
  }
  for (const b of state.buses) {
    if (b.wait > 0) {
      b.wait = Math.max(0, b.wait - dt);
      continue;
    }
    if (b.atStop) {
      b.mergeWait = (b.mergeWait || 0) + dt;
      const others = [...traffic, ...state.buses, player];
      if (!mergeClear(b, others) && b.mergeWait < 8) continue;
      const blocked = others.some(
        (t) => t !== b && t.l === b.l && boxesOverlap(vehicleBox(t), vehicleBox(b)),
      );
      if (blocked) continue;
      b.atStop = false;
      b.mergeWait = 0;
    }
    const old = { ...b };
    const s = b.route.halt[b.next];
    const slope = grade(terrain, b.x, b.y, b.r.angle, b.l);
    const signal = signalLimit(b),
      signalSpeed = typeof signal === 'number' ? signal : signal.speed,
      signalGap = typeof signal === 'number' ? Infinity : signal.gap;
    let target = Math.min(
      slopeTarget(9, slope, 'bus'),
      pedestrianLimit(b, people, b.r.angle),
      signalSpeed,
    );
    const ahead = busPosition(b.route, Math.min(b.route.length, b.d + 12));
    target = Math.min(target, turnSpeed(angleDelta(b.r.angle, ahead.r.angle), 10));
    for (const t of [...traffic, ...state.buses, player])
      target = Math.min(target, followLimit(b, t));
    if (s) target = Math.min(target, Math.sqrt(Math.max(0, 4 * (s.at - b.d))));
    b.speed = busStep(b.speed, target, dt, slope);
    const advance = Math.min(b.speed * dt, signalGap);
    if (advance < b.speed * dt) b.speed = 0;
    b.d = Math.min(b.route.length, s?.at ?? Infinity, b.d + advance);
    let arrived = null;
    if (s && b.d >= s.at - 0.12) {
      b.d = s.at;
      b.speed = 0;
      b.wait = 12;
      b.atStop = true;
      b.mergeWait = 0;
      b.next++;
      arrived = s;
    }
    const base = busPosition(b.route, b.d),
      road = roadAt(base.x, base.y, base, b.road);
    const pos = busLateralPosition(
      base,
      road,
      arrived || b.route.halt[b.next],
      b.route.halt[b.next - 1],
      b.d,
    );
    const oldAngle = b.r.angle;
    pos.r.angle = smoothHeading(oldAngle, pos.r.angle, dt);
    const maxMove = Math.max(0.08, b.speed * dt + dt * 1.2),
      delta = Math.hypot(pos.x - b.x, pos.y - b.y);
    if (delta > maxMove) {
      pos.x = b.x + ((pos.x - b.x) * maxMove) / delta;
      pos.y = b.y + ((pos.y - b.y) * maxMove) / delta;
    }
    Object.assign(b, pos);
    b.road = road;
    b.l = road?.l ?? old.l;
    if (
      movingCollision(
        old,
        b,
        [...traffic, ...state.buses, player].filter((t) => t !== b),
      )
    ) {
      const heading = b.r.angle;
      Object.assign(b, old);
      b.speed = 0;
      const rotated = { ...b, r: { angle: heading } };
      if (
        !movingCollision(
          b,
          rotated,
          [...traffic, ...state.buses, player].filter((t) => t !== b),
        )
      )
        b.r = rotated.r;
      continue;
    }
    if (arrived) onStop(b, arrived, b.route.halt.slice(b.next));
  }
}
export function drawStops(g, stops, b, zoom) {
  if (zoom < 2) return;
  for (const s of stops) {
    const [x, y] = s.p;
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
    g.save();
    g.translate(x, y);
    g.fillStyle = '#203c52';
    g.fillRect(-0.8, -0.8, 1.6, 1.6);
    g.strokeStyle = '#fff';
    g.lineWidth = 0.12;
    g.strokeRect(-0.8, -0.8, 1.6, 1.6);
    g.fillStyle = '#fff';
    g.font = 'bold 1px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('B', 0, 0);
    if (zoom >= 5) {
      // Etiqueta com tamanho fixo na tela (~11 px), não em metros do mundo.
      const px = 1 / zoom,
        name = s.name.length > 32 ? s.name.slice(0, 31) + '…' : s.name;
      g.font = `600 ${11 * px}px system-ui, sans-serif`;
      const w = g.measureText(name).width + 10 * px,
        h = 16 * px,
        top = -0.8 - 4 * px - h;
      g.fillStyle = 'rgba(18,32,30,0.82)';
      g.beginPath();
      g.roundRect(-w / 2, top, w, h, 5 * px);
      g.fill();
      g.fillStyle = '#e9f1ec';
      g.fillText(name, 0, top + h / 2 + 0.5 * px);
    }
    g.restore();
  }
}
export function drawLine(g, b, zoom) {
  if (zoom < 2.5) return;
  g.save();
  g.translate(b.x, b.y - 3);
  g.scale(1 / zoom, 1 / zoom);
  g.font = 'bold 11px system-ui';
  g.textAlign = 'center';
  const label = b.route.line + ' · ' + b.route.destination.slice(0, 35),
    w = g.measureText(label).width;
  g.fillStyle = '#183040ee';
  g.fillRect(-w / 2 - 4, -14, w + 8, 16);
  g.fillStyle = '#fff';
  g.fillText(label, 0, -2);
  g.restore();
}
