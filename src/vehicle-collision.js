// @ts-check
import { vehicleSize } from './vehicle-art.js';
export function vehicleBox(v) {
  const [rawLength, rawWidth] = v.pedestrian
    ? [0.65, 0.65]
    : v.bus
      ? [11, 2.6]
      : vehicleSize(v.model || (v.moto ? 'moto' : 'sedan'));
  const large = rawLength >= 5.8,
    length = rawLength * (large ? 0.9 : 1),
    width = rawWidth * (large ? 0.88 : 1);
  return { x: v.x, y: v.y, a: v.a ?? v.r?.angle ?? 0, length, width, l: v.l ?? 0 };
}
function axes(b) {
  const c = Math.cos(b.a),
    s = Math.sin(b.a);
  return [
    [c, s],
    [-s, c],
  ];
}
export function projectedRadius(b, axis) {
  const [u, v] = axes(b);
  return (
    (Math.abs(u[0] * axis[0] + u[1] * axis[1]) * b.length) / 2 +
    (Math.abs(v[0] * axis[0] + v[1] * axis[1]) * b.width) / 2
  );
}
export function overlapDepth(a, b) {
  if (a.l !== b.l || ![a.x, a.y, b.x, b.y].every(Number.isFinite)) return 0;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  let depth = Infinity;
  for (const axis of [...axes(a), ...axes(b)]) {
    const d =
      projectedRadius(a, axis) + projectedRadius(b, axis) - Math.abs(dx * axis[0] + dy * axis[1]);
    if (d <= 1e-6) return 0;
    depth = Math.min(depth, d);
  }
  return depth;
}
export function boxesOverlap(a, b) {
  return overlapDepth(a, b) > 0;
}
export function pointHitsVehicle(x, y, v, r = 0.28) {
  const b = vehicleBox(v),
    dx = x - b.x,
    dy = y - b.y,
    c = Math.cos(b.a),
    s = Math.sin(b.a),
    u = Math.max(0, Math.abs(dx * c + dy * s) - b.length / 2),
    w = Math.max(0, Math.abs(-dx * s + dy * c) - b.width / 2);
  return Math.hypot(u, w) < r;
}
export function movingCollision(old, next, others) {
  const a = vehicleBox(old),
    b = vehicleBox(next),
    dist = Math.hypot(b.x - a.x, b.y - a.y),
    turn = Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)),
    steps = Math.max(
      1,
      Math.ceil((dist + (Math.abs(turn) * Math.hypot(a.length, a.width)) / 2) / 0.24),
    );
  for (const t of others) {
    if ((t.l ?? 0) !== b.l || Math.abs(t.x - a.x) > dist + 20 || Math.abs(t.y - a.y) > dist + 20)
      continue;
    const q = vehicleBox(t);
    const radius = (Math.hypot(a.length, a.width) + Math.hypot(q.length, q.width)) / 2 + dist;
    if (Math.hypot(q.x - a.x, q.y - a.y) > radius) continue;
    const initial = a.l === b.l ? overlapDepth(a, q) : 0;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps,
        p = { ...b, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: a.a + turn * f };
      if (a.l !== b.l && i < steps) continue;
      const d = overlapDepth(p, q);
      if (d > initial + 1e-5) return t;
      if (initial > 0 && d > 0 && i === steps) {
        const before = Math.hypot(a.x - q.x, a.y - q.y),
          after = Math.hypot(b.x - q.x, b.y - q.y);
        if (after < before - 1e-5) return t;
      }
    }
  }
  return null;
}
export function followingGap(vehicle, other, range = 35) {
  if (
    (vehicle.l ?? 0) !== (other.l ?? 0) ||
    Math.abs(vehicle.x - other.x) > range + 15 ||
    Math.abs(vehicle.y - other.y) > range + 15
  )
    return Infinity;
  const a = vehicleBox(vehicle),
    b = vehicleBox(other);
  if (a.l !== b.l) return Infinity;
  const [u, v] = axes(a),
    dx = b.x - a.x,
    dy = b.y - a.y,
    front = dx * u[0] + dy * u[1],
    side = Math.abs(dx * v[0] + dy * v[1]);
  if (front <= 0 || front > range || side >= a.width / 2 + projectedRadius(b, v) + 0.12)
    return Infinity;
  return front - a.length / 2 - projectedRadius(b, u);
}
export function drawCollisionBox(g, v, zoom) {
  const b = vehicleBox(v);
  g.save();
  g.translate(b.x, b.y);
  g.rotate(b.a);
  g.strokeStyle = '#ff5252';
  g.lineWidth = 1.4 / zoom;
  g.strokeRect(-b.length / 2, -b.width / 2, b.length, b.width);
  g.restore();
}
