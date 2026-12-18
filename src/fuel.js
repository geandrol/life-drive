// @ts-check
export const TANK = 50,
  INITIAL = 25,
  RESERVE = 5,
  REFUEL_RATE = 3;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export function fuelState(saved) {
  const liters =
    typeof saved?.liters === 'number' && Number.isFinite(saved.liters)
      ? clamp(saved.liters, 0, TANK)
      : INITIAL;
  return { liters, capacity: TANK, used: 0, filled: 0 };
}
export function consumeFuel(f, { distance = 0, speed = 0, throttle = 0, slope = 0, dt = 0 } = {}) {
  const d = Math.max(0, distance),
    g = Number.isFinite(slope) ? slope : 0;
  const factor =
    1 +
    Math.min(0.35, Math.abs(speed) / 65) +
    Math.max(0, Math.min(0.35, g)) * 2.8 +
    Math.abs(throttle) * 0.22;
  const amount = Math.min(f.liters, d * 0.000105 * factor + Math.max(0, dt) * 0.00022);
  f.liters = Math.max(0, f.liters - amount);
  f.used += amount;
  return amount;
}
export function fillFuel(f, dt, rate = REFUEL_RATE) {
  const amount = Math.max(0, Math.min(f.capacity - f.liters, Math.max(0, dt) * rate));
  f.liters = Math.min(f.capacity, f.liters + amount);
  f.filled += amount;
  return amount;
}
export function fuelRange(f) {
  return Math.floor(f.liters / 0.12);
}
export function nearestFuel(places, x, y, max = Infinity) {
  let best = null,
    d = max;
  for (const p of places) {
    if (p.kind?.[0] !== 'fuel') continue;
    const points = [p.p];
    if (p.interior?.door?.outer) points.push(p.interior.door.outer);
    for (const q of points) {
      const n = Math.hypot(x - q[0], y - q[1]);
      if (n <= d) {
        d = n;
        best = p;
      }
    }
  }
  return best ? { place: best, distance: d } : null;
}
export function canRefuel(mode, speed, layer, station) {
  return mode === 'drive' && Math.abs(speed) < 0.25 && layer === 0 && !!station;
}
export function fuelStatus(f) {
  return f.liters <= 0.00001 ? 'empty' : f.liters <= RESERVE ? 'low' : 'normal';
}
