// @ts-check
// Original harmonic engine models, not recordings. Fundamental = firing pulses/s.
const profiles = {
  car: {
    idle: 28,
    max: 155,
    gears: [5, 10, 17, 25, 36, 50],
    ratios: [3.6, 2.2, 1.5, 1.1, 0.85, 0.68],
    harmonics: [1, 0.65, 0.36, 0.17, 0.12, 0.08, 0.035, 0.025],
    cutoff: 680,
    noise: 0.055,
  },
  sport: {
    idle: 42,
    max: 260,
    gears: [7, 14, 23, 34, 46, 60],
    ratios: [4, 2.55, 1.85, 1.4, 1.08, 0.85],
    harmonics: [1, 0.45, 0.52, 0.28, 0.19, 0.12, 0.08, 0.04],
    cutoff: 1300,
    noise: 0.045,
  },
  suv: {
    idle: 27,
    max: 138,
    gears: [5, 11, 18, 27, 38, 52],
    ratios: [3.4, 2.1, 1.45, 1, 0.78, 0.64],
    harmonics: [1, 0.8, 0.25, 0.24, 0.08, 0.07, 0.03, 0.02],
    cutoff: 550,
    noise: 0.075,
  },
  moto: {
    idle: 36,
    max: 275,
    gears: [6, 13, 21, 30, 42, 60],
    ratios: [4.8, 3.2, 2.4, 1.8, 1.4, 1.1],
    harmonics: [1, 0.85, 0.7, 0.48, 0.35, 0.23, 0.16, 0.1],
    cutoff: 1800,
    noise: 0.08,
  },
  truck: {
    idle: 29,
    max: 110,
    gears: [3, 6, 10, 15, 21, 30],
    ratios: [4.5, 3, 2, 1.45, 1.05, 0.8],
    harmonics: [1, 0.85, 0.42, 0.31, 0.21, 0.12, 0.09, 0.06],
    cutoff: 450,
    noise: 0.16,
  },
  bus: {
    idle: 32,
    max: 105,
    gears: [4, 8, 13, 20, 28, 40],
    ratios: [4, 2.6, 1.8, 1.25, 0.95, 0.72],
    harmonics: [1, 0.73, 0.48, 0.22, 0.18, 0.13, 0.06, 0.04],
    cutoff: 580,
    noise: 0.13,
  },
  train: {
    idle: 35,
    max: 145,
    gears: [50],
    ratios: [1],
    harmonics: [1, 0.12, 0.04, 0.18, 0.025, 0.02, 0.01, 0.01],
    cutoff: 1100,
    noise: 0.24,
  },
};
export function engineKind(v = {}) {
  if (v.model === 'bike') return 'bike'; // bicicleta: sem motor
  if (v.train) return 'train';
  if (v.bus) return 'bus';
  if (v.moto || ['moto', 'scooter', 'cruiser', 'sportbike', 'trail'].includes(v.model))
    return 'moto';
  if (['boxtruck', 'flatbed', 'dump', 'tanker', 'semi', 'delivery'].includes(v.model))
    return 'truck';
  if (['sport', 'coupe', 'convertible'].includes(v.model)) return 'sport';
  if (['suv', 'pickup', 'van', 'minivan'].includes(v.model)) return 'suv';
  return 'car';
}
export function engineProfile(kind) {
  return profiles[kind] || profiles.car;
}
export function engineFrame(kind, speed = 0, throttle = 0) {
  const p = engineProfile(kind),
    s = Math.min(65, Math.abs(speed)),
    load = Math.min(1, Math.abs(throttle)),
    gear = Math.min(
      p.ratios.length - 1,
      p.gears.findIndex((x) => s < x) < 0 ? p.ratios.length - 1 : p.gears.findIndex((x) => s < x),
    );
  const freq = Math.min(
    p.max,
    p.idle +
      s * p.ratios[gear] * (kind === 'train' ? 5 : 3.6) +
      load * (kind === 'moto' ? 32 : kind === 'sport' ? 24 : 12),
  );
  return {
    freq,
    gear,
    cutoff: p.cutoff * (0.65 + 0.35 * load + Math.min(s / 35, 0.4)),
    noise: p.noise * (0.3 + 0.7 * Math.min(s / 18 + load * 0.3, 1)),
  };
}
export function mixTraffic(sources, x, y, mode, ownEngine) {
  const range = 85,
    near = sources
      .filter((v) => Number.isFinite(v.x) && Number.isFinite(v.y))
      .map((v) => {
        const dx = v.x - x,
          dy = v.y - y,
          d = Math.hypot(dx, dy);
        return {
          v,
          kind: engineKind(v),
          gain: Math.pow(Math.max(0, 1 - d / range), 2),
          pan: Math.max(-1, Math.min(1, dx / Math.max(12, d))),
        };
      })
      .filter((n) => n.gain > 0.015 && n.kind !== 'bike')
      .sort((a, b) => b.gain - a.gain)
      .slice(0, 4);
  const cap = mode === 'interior' ? 0.018 : ownEngine ? 0.075 : 0.15,
    total = near.reduce((a, n) => a + n.gain, 0);
  return near.map((n) => ({ ...n, gain: n.gain * Math.min(0.075, cap / Math.max(total, 0.001)) }));
}
