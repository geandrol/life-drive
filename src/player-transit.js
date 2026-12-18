// @ts-check
import { railPosition } from './transit.js';
export function ridePosition(v) {
  return v.bus ? { x: v.x, y: v.y, l: v.l, angle: v.r.angle } : railPosition(v.route, v.d);
}
export function openStop(v) {
  if (v.bus) return v.wait > 0 && v.atStop ? v.route.halt[v.next - 1] : null;
  return v.wait > 0 && v.atStation ? v.stops.find((s) => s.id === v.lastStop) : null;
}
export function rideOptions(buses, trains, x, y) {
  return [...buses, ...trains].flatMap((v) => {
    const s = openStop(v);
    if (!s || Math.hypot(x - s.p[0], y - s.p[1]) > (v.bus ? 9 : 30)) return [];
    const p = ridePosition(v);
    if (Math.hypot(p.x - s.p[0], p.y - s.p[1]) > (v.bus ? 25 : 105)) return [];
    return [
      {
        v,
        s,
        label: v.bus ? 'Ônibus ' + v.route.line + ' · ' + v.route.destination : 'Trem · ' + s.name,
      },
    ];
  });
}
export function exitCandidates(v, s) {
  const p = ridePosition(v),
    out = [];
  for (const d of [0, 1, 2, 3, 5, 8, 12, 18, 25])
    for (let i = 0; i < (d ? 12 : 1); i++) {
      const a = (i * Math.PI) / 6;
      out.push([s.p[0] + Math.cos(a) * d, s.p[1] + Math.sin(a) * d]);
    }
  return out.sort(
    (a, b) => Math.hypot(a[0] - s.p[0], a[1] - s.p[1]) - Math.hypot(b[0] - s.p[0], b[1] - s.p[1]),
  );
}
