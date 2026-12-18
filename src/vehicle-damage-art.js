// @ts-check
// Procedural top-down damage in vehicle-local coordinates (+x is the nose).
export const damageStage = (h) =>
  h >= 100 ? 0 : h > 75 ? 1 : h > 50 ? 2 : h > 25 ? 3 : h > 0 ? 4 : 5;
export const damageLabels = [
  'Intacto',
  'Arranhado',
  'Danos leves',
  'Danos médios',
  'Danos graves',
  'Motor inoperante',
];
const zones = ['front', 'rear', 'left', 'right'];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function damageProfile(state) {
  const h = Number.isFinite(state?.health) ? clamp(state.health, 0, 100) : 100,
    total = (100 - h) / 100;
  const values = zones.map((k) =>
      Number.isFinite(state?.hits?.[k]) ? clamp(state.hits[k], 0, 100) : 0,
    ),
    sum = values.reduce((a, b) => a + b, 0);
  return {
    health: h,
    stage: damageStage(h),
    total,
    areas: Object.fromEntries(
      zones.map((k, i) => [
        k,
        sum ? Math.min(1, (values[i] / sum) * total * 2.1) : k === 'front' ? total : total * 0.25,
      ]),
    ),
  };
}
function line(g, points, color, w) {
  g.beginPath();
  points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}
function scar(g, x, y, dx, dy, intensity) {
  g.save();
  g.translate(x, y);
  g.globalAlpha = clamp(0.35 + intensity, 0, 1);
  line(
    g,
    [
      [0, 0],
      [dx * 0.4, dy * 0.6],
      [dx, dy],
    ],
    '#263038',
    0.07,
  );
  line(
    g,
    [
      [0.025, -0.025],
      [dx * 0.4 + 0.025, dy * 0.6 - 0.025],
      [dx + 0.025, dy - 0.025],
    ],
    '#e9e1ca',
    0.035,
  );
  g.restore();
}
function dent(g, x, y, sx, sy, p) {
  g.save();
  g.translate(x, y);
  g.scale(sx, sy);
  g.fillStyle = 'rgba(22,27,30,' + (0.2 + p * 0.55) + ')';
  g.beginPath();
  g.moveTo(-0.5, -0.32);
  g.lineTo(-0.22, -0.48);
  g.lineTo(0.44, -0.3);
  g.lineTo(0.5, 0.1);
  g.lineTo(0.12, 0.46);
  g.lineTo(-0.38, 0.34);
  g.closePath();
  g.fill();
  line(
    g,
    [
      [-0.44, -0.27],
      [-0.17, -0.38],
      [0.3, -0.23],
    ],
    '#c9c6ae88',
    0.06,
  );
  line(
    g,
    [
      [-0.35, 0.16],
      [-0.08, -0.12],
      [0.18, 0.15],
      [0.38, -0.1],
    ],
    '#202426',
    0.07,
  );
  g.restore();
}
function glass(g, x, y, w, h, p) {
  if (w <= 0 || h <= 0) return;
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(-w / 2, -h / 2, w, h);
  g.clip();
  if (p > 0.55) {
    g.fillStyle = '#151d21';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = '#96bfce99';
    g.beginPath();
    g.moveTo(-w / 2, -h / 2);
    g.lineTo(w * 0.15, -h / 2);
    g.lineTo(-w * 0.12, h * 0.2);
    g.lineTo(-w / 2, h * 0.3);
    g.closePath();
    g.fill();
  }
  const center = [w * 0.07, h * 0.08];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.22;
    const dx = Math.cos(a) * w,
      dy = Math.sin(a) * h;
    line(g, [center, [dx * 0.28, dy * 0.25], [dx * 0.55, dy * 0.65]], '#d8edf1', 0.035);
  }
  g.restore();
}
export function paintVehicleDamage(g, L, W, model, state, time = 0) {
  const p = damageProfile(state);
  if (!p.stage) return;
  const moto = W < 1,
    heavy = L > 5.5,
    bus = model === 'bus',
    f = p.areas.front,
    b = p.areas.rear,
    l = p.areas.left,
    r = p.areas.right;
  g.save();
  g.beginPath();
  g.rect(-L / 2, -W / 2, L, W);
  g.clip();
  for (const [amount, side] of [
    [f, 1],
    [b, -1],
  ]) {
    if (amount <= 0.001) continue;
    const n = Math.min(5, 1 + Math.floor(amount * 5));
    for (let i = 0; i < n; i++)
      scar(
        g,
        side * (L * 0.43 - i * 0.09),
        W * (-0.33 + i * 0.14),
        -side * Math.min(L * 0.13, 0.3),
        W * 0.12,
        amount,
      );
    if (amount > 0.12)
      dent(
        g,
        side * L * 0.41,
        0,
        Math.min(L * 0.2, 0.85) * Math.min(1, 0.4 + amount),
        W * (0.38 + amount * 0.45),
        amount,
      );
    if (amount > 0.35) {
      g.fillStyle = '#22292b';
      g.fillRect(side > 0 ? L * 0.42 : -L * 0.48, -W * 0.43, L * 0.06, W * 0.25);
    }
    if (amount > 0.62) {
      g.fillStyle = '#151c20';
      g.fillRect(side > 0 ? L * 0.46 : -L * 0.49, W * 0.22, L * 0.035, W * 0.22);
    }
  }
  for (const [amount, side] of [
    [l, -1],
    [r, 1],
  ]) {
    if (amount <= 0.001) continue;
    const count = 1 + Math.floor(amount * 7);
    for (let i = 0; i < count; i++)
      scar(
        g,
        -L * 0.29 + i * L * 0.08,
        side * W * 0.38,
        Math.min(L * 0.1, 0.5),
        -side * W * 0.1,
        amount,
      );
    if (amount > 0.12)
      dent(
        g,
        L * 0.02,
        side * W * 0.39,
        Math.min(L * 0.45, 2) * Math.min(1, 0.4 + amount),
        W * 0.35,
        amount,
      );
  }
  if (!moto && p.stage >= 2) {
    const wind =
      heavy || bus
        ? L / 2 - 0.43
        : (model === 'van' || model === 'minivan'
            ? L * 0.28
            : model === 'pickup'
              ? L * 0.23
              : L * 0.24) - 0.19;
    glass(g, wind, 0, heavy ? 0.4 : 0.18, W * 0.7, Math.max(f, p.total * 0.45));
    if (p.stage >= 3) {
      if (!heavy && !bus) glass(g, -L * 0.19, 0, 0.2, W * 0.68, Math.max(b, p.total * 0.45));
      if (l > 0.18) glass(g, L * 0.05, -W * 0.38, Math.min(1, L * 0.24), W * 0.1, l);
      if (r > 0.18) glass(g, L * 0.05, W * 0.38, Math.min(1, L * 0.24), W * 0.1, r);
    }
  }
  if (p.stage >= 3) {
    const hot = heavy || bus ? L / 2 - 0.8 : L * 0.34;
    const radius = Math.min(W * 0.5, L * 0.22);
    const grad = g.createRadialGradient(hot, 0, 0.02, hot, 0, radius);
    grad.addColorStop(0, 'rgba(19,22,25,' + p.total * 0.85 + ')');
    grad.addColorStop(1, 'rgba(19,22,25,0)');
    g.fillStyle = grad;
    g.fillRect(hot - radius, -radius, radius * 2, radius * 2);
  }
  g.restore();
  // External bent bumper, damaged mirror and engine smoke; no change to physical dimensions.
  if (p.stage >= 3 && !moto) {
    const side = f >= b ? 1 : -1;
    g.save();
    g.translate(side * L * 0.47, 0);
    g.rotate(side * 0.12 * p.total);
    line(
      g,
      [
        [0, -W * 0.44],
        [side * 0.13, -W * 0.12],
        [-side * 0.05, W * 0.42],
      ],
      '#30363a',
      0.13,
    );
    g.restore();
  }
  if (p.stage >= 4 && !moto) {
    g.fillStyle = '#23282b';
    g.fillRect(L * 0.19, (l >= r ? -1 : 1) * W * 0.49 - 0.06, 0.22, 0.12);
  }
  if (p.stage >= 3) {
    const engine = heavy || bus ? L / 2 - 0.9 : L * 0.34;
    const count = p.stage === 3 ? 3 : p.stage === 4 ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const t = (((time * 0.6 + i / count) % 1) + 1) % 1,
        radius = (0.13 + t * 0.52) * Math.min(1.35, W);
      g.fillStyle = 'rgba(43,47,49,' + (1 - t) * (0.16 + p.total * 0.44) + ')';
      g.beginPath();
      g.arc(engine - t * L * 0.28, Math.sin(t * 5 + i * 2) * W * 0.32, radius, 0, Math.PI * 2);
      g.fill();
    }
  }
}
