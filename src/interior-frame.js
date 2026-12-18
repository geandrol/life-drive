// @ts-check
// Local orthogonal coordinates follow the entrance facade, not the global map axes.
export function interiorFrame(b, door) {
  const n = door.n,
    u = [-n[1], n[0]],
    v = [-n[0], -n[1]],
    origin = door.mid;
  const toLocal = (p) => [
      (p[0] - origin[0]) * u[0] + (p[1] - origin[1]) * u[1],
      (p[0] - origin[0]) * v[0] + (p[1] - origin[1]) * v[1],
    ],
    toWorld = (p) => [origin[0] + p[0] * u[0] + p[1] * v[0], origin[1] + p[0] * u[1] + p[1] * v[1]];
  return {
    toLocal,
    toWorld,
    angle: Math.atan2(u[1], u[0]),
    box: b.p
      .map(toLocal)
      .reduce(
        (q, p) => [
          Math.min(q[0], p[0]),
          Math.min(q[1], p[1]),
          Math.max(q[2], p[0]),
          Math.max(q[3], p[1]),
        ],
        [Infinity, Infinity, -Infinity, -Infinity],
      ),
  };
}
export function fixtureContains(f, x, y, pad = 0.3) {
  if (f.frame) [x, y] = f.frame.toLocal([x, y]);
  return x > f.x - pad && x < f.x + f.w + pad && y > f.y - pad && y < f.y + f.h + pad;
}
