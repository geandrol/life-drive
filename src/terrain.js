// @ts-check
export function makeTerrain(d) {
  if (
    d.schema !== 1 ||
    !Number.isFinite(d.step) ||
    d.step <= 0 ||
    !Number.isInteger(d.width) ||
    !Number.isInteger(d.height) ||
    d.width < 2 ||
    d.height < 2 ||
    d.values?.length !== d.width * d.height
  )
    throw Error('Grade de relevo inválida');
  return d;
}
export function altitude(t, x, y) {
  if (!t) return null;
  const u = (x - t.x0) / t.step,
    v = (y - t.y0) / t.step;
  if (u < 0 || v < 0 || u > t.width - 1 || v > t.height - 1) return null;
  const i = Math.min(t.width - 2, Math.floor(u)),
    j = Math.min(t.height - 2, Math.floor(v)),
    a = u - i,
    b = v - j,
    k = j * t.width + i,
    z = [t.values[k], t.values[k + 1], t.values[k + t.width], t.values[k + t.width + 1]];
  if (!z.every(Number.isFinite)) return null;
  return z[0] * (1 - a) * (1 - b) + z[1] * a * (1 - b) + z[2] * (1 - a) * b + z[3] * a * b;
}
export function grade(t, x, y, angle, layer = 0) {
  if (!t || layer !== 0) return null;
  const d = Math.max(8, t.step / 2),
    dx = Math.cos(angle) * d,
    dy = Math.sin(angle) * d,
    a = altitude(t, x - dx, y - dy),
    b = altitude(t, x + dx, y + dy);
  return a === null || b === null ? null : (b - a) / (2 * d);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Grade is rise/run, signed in the direction of travel. Cap DSM artifacts.
export function gravityOnSlope(slope) {
  const g = clamp(Number.isFinite(slope) ? slope : 0, -0.35, 0.35);
  return g === 0 ? 0 : (-9.81 * g) / Math.hypot(1, g);
}
export function playerSpeed(v, throttle, brake, dt, slope, perf = null) {
  const accel = perf?.accel ?? 5,
    top = perf?.top ?? 23,
    reverse = perf?.reverse ?? 5;
  if (brake) {
    const dec = (perf?.brake ?? 9) * dt;
    return Math.sign(v) * Math.max(0, Math.abs(v) - dec) || 0;
  }
  const gravity = gravityOnSlope(slope);
  let next = v + (accel * throttle + gravity) * dt;
  if (!throttle && Math.abs(v) < 0.08 && Math.abs(gravity) < 0.2) return 0;
  next *= Math.exp(-dt * (throttle ? 0.13 : 1.1));
  return clamp(next, -reverse, top);
}
export function slopeTarget(base, slope, kind = 'car') {
  const g = clamp(Number.isFinite(slope) ? slope : 0, -0.35, 0.35),
    factor = kind === 'bus' ? 2.6 : kind === 'moto' ? 1.25 : 1.8;
  return base * clamp(1 - Math.max(0, g) * factor, 0.35, 1);
}
export function slopeAcceleration(base, slope) {
  return Math.max(0.2, base + gravityOnSlope(slope));
}
export function walkingSpeed(base, slope) {
  const g = clamp(Number.isFinite(slope) ? slope : 0, -0.35, 0.35);
  return base * clamp(Math.exp(-3.5 * (Math.abs(g + 0.05) - 0.05)), 0.35, 1.2);
}
