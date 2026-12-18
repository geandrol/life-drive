// @ts-check
import { projection, directions } from './roads.js';
// Match stop to a surface road aligned with the actual service direction.
/**
 * @param {(...args: any[]) => any} [allowed]
 */
export function placeStop(original, base, candidates, allowed = () => true) {
  let best = null;
  for (const r of candidates) {
    if (r.l !== 0 || r.w < 3.1) continue;
    const h = projection(base.x, base.y, r),
      cos = Math.cos(h.angle - base.r.angle);
    if (
      Math.abs(cos) < 0.85 ||
      !directions(r.t || {}).includes(cos > 0 ? 1 : -1) ||
      h.distance > r.w / 2 + 5
    )
      continue;
    const n = [-Math.sin(h.angle) * Math.sign(cos), Math.cos(h.angle) * Math.sign(cos)],
      q = projection(...original, r),
      p = [q.p[0] + n[0] * (r.w / 2 + 0.55), q.p[1] + n[1] * (r.w / 2 + 0.55)];
    const shift = Math.hypot(p[0] - original[0], p[1] - original[1]);
    if (shift > 18 || !allowed(...p)) continue;
    const score =
      h.distance * 2 + shift + Math.abs(q.t - h.t) * Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]);
    if (!best || score < best.score) best = { p, score };
  }
  return best;
}
export function alignStops(data, position, roadsAt, allowed) {
  const choices = new Map();
  for (const route of data.routes)
    for (const s of route.halt) {
      const base = position(route, s.at),
        match = placeStop(s.p, base, roadsAt(base.x, base.y), allowed);
      if (match && (!choices.has(s.id) || match.score < choices.get(s.id).score))
        choices.set(s.id, match);
    }
  for (const s of data.stops) {
    s.originalP = [...s.p];
    const m = choices.get(s.id);
    if (m) {
      s.p = m.p;
      s.adjusted = true;
    }
  }
  const byId = new Map(data.stops.map((s) => [s.id, s]));
  for (const route of data.routes)
    for (const s of route.halt) {
      const master = byId.get(s.id);
      s.originalP = master.originalP;
      s.p = master.p;
      s.adjusted = master.adjusted;
    }
  return data;
}
