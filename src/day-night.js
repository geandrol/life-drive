// @ts-check
import { sunlight } from './lighting.js';
export const DAY_SECONDS = 1440,
  START_HOUR = 8;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function gameHour(seconds, mode = 'auto') {
  return mode === 'day'
    ? 12
    : mode === 'night'
      ? 23
      : mode === 'sunset'
        ? 18
        : (START_HOUR + (Math.max(0, seconds) * 24) / DAY_SECONDS) % 24;
}
export function skyAt(hour) {
  hour = ((hour % 24) + 24) % 24;
  const day = smooth(5, 7, hour) * (1 - smooth(17.5, 20, hour)),
    warm = Math.max(0, 1 - Math.abs(hour - 6) / 1.65, 1 - Math.abs(hour - 18) / 1.7),
    dark = 1 - day;
  const elevation = Math.max(20, Math.sin(((hour - 6) / 12) * Math.PI) * 65),
    light = sunlight(80 + (hour - 6) * 15, elevation);
  light.alpha *= day;
  return {
    hour,
    day,
    dark,
    warm,
    light,
    lamps: dark > 0.38,
    period:
      hour < 5
        ? 'Madrugada'
        : hour < 7
          ? 'Amanhecer'
          : hour < 12
            ? 'Manhã'
            : hour < 17.5
              ? 'Tarde'
              : hour < 20
                ? 'Anoitecer'
                : 'Noite',
  };
}
export function clockText(hour) {
  const m = Math.floor(hour * 60 + 1e-7) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
export function paintSky(g, W, H, sky) {
  g.save();
  if (sky.warm > 0.01) {
    g.fillStyle = 'rgba(232,130,53,' + sky.warm * 0.12 + ')';
    g.fillRect(0, 0, W, H);
  }
  if (sky.dark > 0.01) {
    g.fillStyle = 'rgba(12,25,57,' + sky.dark * 0.62 + ')';
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}
export function lampGlow(g, x, y, r, strength = 1) {
  g.save();
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, 'rgba(255,218,142,' + 0.34 * strength + ')');
  grad.addColorStop(0.45, 'rgba(255,203,119,' + 0.17 * strength + ')');
  grad.addColorStop(1, 'rgba(255,203,119,0)');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}
export function headlight(g, x, y, a, L, W, strength = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  for (const side of [-1, 1]) {
    const yy = side * W * 0.32,
      xx = L / 2;
    const grad = g.createLinearGradient(xx, yy, xx + 11, yy);
    grad.addColorStop(0, 'rgba(255,244,191,' + 0.32 * strength + ')');
    grad.addColorStop(1, 'rgba(255,244,191,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(xx, yy - 0.13);
    g.lineTo(xx + 11, yy - 2);
    g.lineTo(xx + 11, yy + 2);
    g.lineTo(xx, yy + 0.13);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff0be';
    g.fillRect(xx - 0.13, yy - 0.12, 0.22, 0.24);
    g.fillStyle = '#c34c43';
    g.fillRect(-L / 2, yy - 0.1, 0.15, 0.2);
  }
  g.restore();
}
export function windowGlow(g, o, lift, strength) {
  if (lift < 0.45 || !o.visualStyle) return;
  const p = o.p;
  let area = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  g.save();
  g.fillStyle = 'rgba(255,220,138,' + 0.58 * strength + ')';
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    if (dx * (area >= 0 ? 1 : -1) >= -0.25) continue;
    const n = Math.min(8, Math.floor(Math.hypot(dx, dy) / 2.5));
    if (n < 1) continue;
    g.save();
    g.transform(dx, dy, 0, -lift, a[0], a[1]);
    for (let k = 0; k < n; k++)
      if ((o.visualStyle.seed + k * 7 + i) % 3 === 0)
        g.fillRect((k + 0.28) / n, 0.35, 0.38 / n, 0.28);
    g.restore();
  }
  g.restore();
}
