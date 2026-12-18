// @ts-check
import { projection, directions, laneCount } from './roads.js';
// The GTFS shape is retained as longitudinal reference; lateral position is inferred from OSM.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
export function curbOffset(position, road, stop = null) {
  if (!road || road.w < 3.1) return 0;
  const h = projection(position.x, position.y, road),
    ux = Math.cos(position.r.angle),
    uy = Math.sin(position.r.angle);
  if (Math.abs(Math.cos(h.angle - position.r.angle)) < 0.72) return 0;
  const center = (position.x - h.p[0]) * -uy + (position.y - h.p[1]) * ux;
  const limit = Math.max(0, road.w / 2 - 1.45),
    twoWay = directions(road.t || {}).length === 2;
  const normal = twoWay
    ? Math.min(limit, Math.max(1.45, road.w / 4))
    : laneCount(road.t || {}) > 1
      ? Math.min(limit, road.w / 4)
      : 0;
  let desired = normal;
  if (stop) {
    const side = (stop.p[0] - h.p[0]) * -uy + (stop.p[1] - h.p[1]) * ux;
    if (side > 0.4)
      desired = limit; /* wrong-side stops never cause crossing into opposing traffic */
  }
  return desired - center;
}
export function busLateralPosition(base, road, next, previous, d) {
  const normal = curbOffset(base, road);
  let offset = normal;
  if (next && next.at >= d && next.at - d < 28) {
    const w = smooth(1 - (next.at - d) / 28);
    offset = normal + (curbOffset(base, road, next) - normal) * w;
  } else if (previous && d >= previous.at && d - previous.at < 22) {
    const w = 1 - smooth((d - previous.at) / 22);
    offset = normal + (curbOffset(base, road, previous) - normal) * w;
  }
  if (road) {
    const h = projection(base.x, base.y, road),
      sign = Math.cos(h.angle - base.r.angle) >= 0 ? 1 : -1;
    if (Math.abs(Math.cos(h.angle - base.r.angle)) >= 0.72) {
      const nx = -Math.sin(h.angle) * sign,
        ny = Math.cos(h.angle) * sign,
        center = (base.x - h.p[0]) * nx + (base.y - h.p[1]) * ny,
        limit = Math.max(0, road.w / 2 - 1.35),
        minimum = directions(road.t || {}).length === 2 ? Math.min(limit, 1.35) : -limit;
      const desired = clamp(center + offset, minimum, limit);
      return { ...base, x: base.x + nx * (desired - center), y: base.y + ny * (desired - center) };
    }
  }
  return {
    ...base,
    x: base.x - Math.sin(base.r.angle) * offset,
    y: base.y + Math.cos(base.r.angle) * offset,
  };
}
export function mergeClear(b, others) {
  const ux = Math.cos(b.r.angle),
    uy = Math.sin(b.r.angle);
  return !others.some((t) => {
    if (t === b || t.l !== b.l) return false;
    const dx = t.x - b.x,
      dy = t.y - b.y,
      along = dx * ux + dy * uy,
      side = -dx * uy + dy * ux;
    return (
      along < 10 &&
      side < 0.6 &&
      side > -4 &&
      (along >= -3 ||
        (along > -13 &&
          (t.speed ?? 1) > 0.5 &&
          Math.cos((t.r?.angle ?? b.r.angle) - b.r.angle) > 0.5))
    );
  });
}
