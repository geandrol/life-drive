// @ts-check
const clamp = (x) => Math.max(0, Math.min(1, x));
const profiles = { clear: [0, 0, 0], rain: [0.6, 0.08, 0], storm: [1, 0.18, 1], fog: [0, 0.72, 0] };
export const WEATHER_NAMES = {
  clear: 'Ensolarado',
  rain: 'Chuva',
  storm: 'Tempestade',
  fog: 'Neblina',
};
export function weatherState() {
  return {
    kind: 'clear',
    rain: 0,
    fog: 0,
    storm: 0,
    wet: 0,
    flash: 0,
    time: 0,
    nextFlash: 0,
    thunder: false,
  };
}
export function weatherTarget(seconds, mode = 'auto') {
  return mode === 'auto'
    ? ['clear', 'rain', 'clear', 'fog', 'storm', 'rain', 'clear'][
        Math.floor(Math.max(0, seconds) / 95) % 7
      ]
    : Object.hasOwn(profiles, mode)
      ? mode
      : 'clear';
}
export function stepWeather(w, dt, mode = 'auto') {
  w.time += dt;
  w.kind = weatherTarget(w.time, mode);
  const [rain, fog, storm] = profiles[w.kind],
    k = 1 - Math.exp(-dt / 4);
  w.rain += (rain - w.rain) * k;
  w.fog += (fog - w.fog) * k;
  w.storm += (storm - w.storm) * k;
  w.wet = clamp(w.wet + dt * (w.rain * 0.045 - (1 - w.rain) * 0.008));
  w.flash = Math.max(0, w.flash - dt * 2.5);
  w.thunder = false;
  if (w.storm > 0.65 && w.time >= w.nextFlash) {
    w.flash = 0.65;
    w.thunder = true;
    w.nextFlash = w.time + 9 + (Math.sin(w.time * 17) + 1) * 5;
  }
  return w;
}
export function drawWetRoad(g, o, wet) {
  if (wet < 0.02) return;
  g.save();
  g.strokeStyle = 'rgba(112,149,166,' + wet * 0.2 + ')';
  g.lineWidth = o.w * 0.88;
  g.lineCap = 'round';
  g.beginPath();
  o.p.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
  g.restore();
}
export function drawWetReflection(g, x, y, a, wet, night) {
  if (wet < 0.04 || night < 0.1) return;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const grad = g.createLinearGradient(0, 0, 8, 0);
  grad.addColorStop(0, 'rgba(255,221,157,' + wet * night * 0.22 + ')');
  grad.addColorStop(1, 'rgba(255,221,157,0)');
  g.fillStyle = grad;
  g.fillRect(0, -0.7, 8, 1.4);
  g.restore();
}
export function paintWeather(g, W, H, w) {
  g.save();
  if (w.rain > 0.02) {
    g.fillStyle = 'rgba(48,65,79,' + w.rain * 0.12 + ')';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(196,222,239,' + (0.12 + w.rain * 0.24) + ')';
    g.lineWidth = 1;
    g.beginPath();
    const count = Math.min(280, Math.floor(((W * H) / 4200) * w.rain));
    for (let i = 0; i < count; i++) {
      const x = ((((i * 137.39 + w.time * 115) % (W + 40)) + W + 40) % (W + 40)) - 20,
        y = ((i * 89.71 + w.time * (420 + w.rain * 160)) % (H + 50)) - 25;
      g.moveTo(x, y);
      g.lineTo(x - 5, y + 12 + w.rain * 12);
    }
    g.stroke();
  }
  if (w.fog > 0.01) {
    g.fillStyle = 'rgba(193,207,210,' + w.fog * 0.53 + ')';
    g.fillRect(0, 0, W, H);
    const r = Math.max(W, H) * 0.65,
      grad = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.12, W / 2, H / 2, r);
    grad.addColorStop(0, 'rgba(218,224,224,0)');
    grad.addColorStop(1, 'rgba(218,224,224,' + w.fog * 0.35 + ')');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }
  if (w.flash > 0.01) {
    g.fillStyle = 'rgba(226,237,255,' + w.flash * 0.35 + ')';
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}
