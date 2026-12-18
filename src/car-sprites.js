// @ts-check
// Carros vistos de cima com acabamento: lataria com volume (laterais mais escuras, centro com
// brilho), vincos do capô, portas, retrovisores, para-brisa e vidros com reflexo, faróis e
// lanternas desenhados. Cada modelo e cor é pintado uma vez numa imagem em cache e depois só
// copiado, o que deixa o trânsito mais bonito e mais leve de desenhar.

/** Escala das imagens em cache (pixels por metro). */
export const SPRITE_SCALE = 40;
const PAD = 0.35;

/**
 * Mistura uma cor #rrggbb com preto (t < 0) ou branco (t > 0).
 * @param {string} hex
 * @param {number} t -1…1
 */
export function tone(hex, t) {
  const m = /^#?([0-9a-f]{6})/i.exec(hex || '');
  const n = m ? parseInt(m[1], 16) : 0x888888,
    to = t < 0 ? 0 : 255,
    k = Math.min(1, Math.abs(t));
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * k));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/**
 * Proporções de cada modelo (frações do comprimento, a partir da traseira = 0).
 * glass: início do vidro traseiro, início do teto, fim do teto, fim do para-brisa.
 */
export const carShapes = {
  hatch: { glass: [0.07, 0.15, 0.52, 0.66], nose: 0.3, tail: 0.22 },
  compact: { glass: [0.06, 0.14, 0.5, 0.66], nose: 0.36, tail: 0.3 },
  sedan: { glass: [0.17, 0.27, 0.58, 0.7], nose: 0.28, tail: 0.22 },
  coupe: { glass: [0.2, 0.32, 0.56, 0.7], nose: 0.32, tail: 0.28 },
  sport: { glass: [0.24, 0.34, 0.54, 0.68], nose: 0.4, tail: 0.3, spoiler: true, dark: true },
  wagon: { glass: [0.05, 0.12, 0.6, 0.71], nose: 0.28, tail: 0.16, rails: true },
  suv: { glass: [0.05, 0.12, 0.62, 0.72], nose: 0.24, tail: 0.16, rails: true, sunroof: true },
  minivan: { glass: [0.04, 0.1, 0.68, 0.79], nose: 0.3, tail: 0.14 },
  van: { glass: [0.03, 0.06, 0.74, 0.82], nose: 0.2, tail: 0.08, rails: true },
  pickup: { glass: [0.4, 0.44, 0.62, 0.72], nose: 0.24, tail: 0.1, bed: true },
  convertible: { glass: [0.3, 0.3, 0.58, 0.7], nose: 0.32, tail: 0.26, open: true },
};

/** @param {CanvasRenderingContext2D} g */
function round(g, x, y, w, h, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  g.fill();
}

/** Contorno da lataria: frente mais arredondada que a traseira, laterais levemente abauladas. */
function bodyPath(g, L, W, nose, tail) {
  const x0 = -L / 2,
    x1 = L / 2,
    y0 = -W / 2,
    y1 = W / 2,
    rf = W * nose,
    rr = W * tail,
    bulge = W * 0.025;
  g.beginPath();
  g.moveTo(x0 + rr, y0);
  g.quadraticCurveTo(0, y0 - bulge, x1 - rf, y0);
  g.bezierCurveTo(x1 - rf * 0.35, y0, x1, y0 + rf * 0.35, x1, y0 + rf);
  g.lineTo(x1, y1 - rf);
  g.bezierCurveTo(x1, y1 - rf * 0.35, x1 - rf * 0.35, y1, x1 - rf, y1);
  g.quadraticCurveTo(0, y1 + bulge, x0 + rr, y1);
  g.bezierCurveTo(x0 + rr * 0.4, y1, x0, y1 - rr * 0.4, x0, y1 - rr);
  g.lineTo(x0, y0 + rr);
  g.bezierCurveTo(x0, y0 + rr * 0.4, x0 + rr * 0.4, y0, x0 + rr, y0);
  g.closePath();
}

/** Vidro com degradê escuro e uma faixa de reflexo do céu. */
function glass(g, pts, from, to) {
  const grad = g.createLinearGradient(from[0], from[1], to[0], to[1]);
  grad.addColorStop(0, '#0b1419');
  grad.addColorStop(0.6, '#1d313b');
  grad.addColorStop(1, '#34505d');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
  g.fill();
  g.save();
  g.clip();
  const [ax, ay] = pts[0],
    [cx, cy] = pts[2];
  g.strokeStyle = 'rgba(220,240,250,0.16)';
  g.lineWidth = Math.abs(cx - ax) * 0.18 + 0.05;
  g.beginPath();
  g.moveTo(ax + (cx - ax) * 0.2, ay + (cy - ay) * 1.2);
  g.lineTo(ax + (cx - ax) * 0.75, ay - (cy - ay) * 0.2);
  g.stroke();
  g.restore();
}

/**
 * Pinta um carro detalhado centrado na origem, frente para +x. Usado para gerar o cache e,
 * sem canvas disponível, diretamente.
 * @param {CanvasRenderingContext2D} g
 * @param {string} model
 * @param {number} L
 * @param {number} W
 * @param {string} color
 */
export function paintCar(g, model, L, W, color) {
  const s = carShapes[model] || carShapes.sedan,
    X = (f) => -L / 2 + f * L,
    [rg, rs, re, wf] = s.glass.map(X);
  // pneus aparecendo sob os para-lamas
  for (const xx of [-L * 0.31, L * 0.3])
    for (const side of [-1, 1]) {
      round(g, xx - 0.36, side * W * 0.5 - 0.15 + side * 0.02, 0.72, 0.3, 0.1, '#111619');
      round(g, xx - 0.3, side * W * 0.5 - 0.06 + side * 0.06, 0.6, 0.05, 0.02, '#2e3639');
    }
  // retrovisores
  for (const side of [-1, 1]) {
    round(g, wf - 0.2, side * (W / 2 + 0.1) - 0.09, 0.26, 0.18, 0.07, tone(color, -0.2));
    round(g, wf - 0.18, side * (W / 2 + 0.1) - 0.05, 0.2, 0.1, 0.04, '#26343b');
  }
  // lataria: base + volume lateral + escurecimento nas pontas
  bodyPath(g, L, W, s.nose, s.tail);
  const side = g.createLinearGradient(0, -W / 2, 0, W / 2);
  side.addColorStop(0, tone(color, -0.42));
  side.addColorStop(0.16, tone(color, -0.08));
  side.addColorStop(0.42, tone(color, 0.16));
  side.addColorStop(0.58, tone(color, 0.1));
  side.addColorStop(0.84, tone(color, -0.1));
  side.addColorStop(1, tone(color, -0.48));
  g.fillStyle = side;
  g.fill();
  g.save();
  g.clip();
  const ends = g.createLinearGradient(-L / 2, 0, L / 2, 0);
  ends.addColorStop(0, 'rgba(0,0,0,0.34)');
  ends.addColorStop(0.07, 'rgba(0,0,0,0)');
  ends.addColorStop(0.93, 'rgba(0,0,0,0)');
  ends.addColorStop(1, 'rgba(0,0,0,0.3)');
  g.fillStyle = ends;
  g.fillRect(-L / 2, -W / 2 - 0.1, L, W + 0.2);
  // para-choques
  g.fillStyle = 'rgba(15,20,24,0.32)';
  g.fillRect(L / 2 - 0.12, -W / 2, 0.12, W);
  g.fillRect(-L / 2, -W / 2, 0.1, W);
  // brilho do verniz no capô (luz vindo de cima à esquerda)
  const hood = g.createRadialGradient(
    (wf + L / 2) / 2,
    -W * 0.18,
    0.05,
    (wf + L / 2) / 2,
    -W * 0.12,
    W * 0.6,
  );
  hood.addColorStop(0, 'rgba(255,255,255,0.34)');
  hood.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hood;
  g.fillRect(wf, -W / 2, L / 2 - wf, W);
  g.restore();
  // vincos e emendas
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(10,14,16,0.42)';
  g.lineWidth = 0.035;
  g.beginPath();
  // emenda do capô e da tampa traseira
  g.moveTo(wf + 0.12, -W * 0.4);
  g.quadraticCurveTo(wf + 0.18, 0, wf + 0.12, W * 0.4);
  if (!s.bed) {
    g.moveTo(rg - 0.1, -W * 0.38);
    g.quadraticCurveTo(rg - 0.15, 0, rg - 0.1, W * 0.38);
  }
  // portas (perto das laterais)
  for (const sd of [-1, 1]) {
    const y = sd * W * 0.47;
    g.moveTo(rs + (re - rs) * 0.48, y);
    g.lineTo(rs + (re - rs) * 0.48, y - sd * 0.12);
    g.moveTo(re + 0.05, y);
    g.lineTo(re + 0.05, y - sd * 0.12);
  }
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.16)';
  g.beginPath();
  for (const sd of [-1, 1]) {
    g.moveTo(wf + 0.35, sd * W * 0.17);
    g.lineTo(L / 2 - 0.3, sd * W * 0.2);
  }
  g.stroke();
  // maçanetas
  for (const sd of [-1, 1])
    for (const f of [0.3, 0.78])
      round(g, rs + (re - rs) * f - 0.08, sd * W * 0.455 - 0.02, 0.16, 0.04, 0.02, '#1a2226aa');
  // vidros
  const inset = W * 0.1,
    roofW = W * 0.33;
  if (s.open) {
    // conversível: cabine aberta, bancos e painel
    round(g, rs, -W * 0.4, re - rs + 0.1, W * 0.8, 0.2, '#2a2f33');
    for (const yy of [-W * 0.3, W * 0.04])
      for (const xx of [rs + 0.15, rs + (re - rs) * 0.55])
        round(g, xx, yy, 0.5, W * 0.26, 0.1, '#8c6a4c');
    round(g, re - 0.05, -W * 0.38, 0.12, W * 0.76, 0.04, '#15191c');
    glass(
      g,
      [
        [re + 0.06, -W / 2 + inset],
        [wf, -W / 2 + inset * 1.3],
        [wf, W / 2 - inset * 1.3],
        [re + 0.06, W / 2 - inset],
      ],
      [wf, 0],
      [re, 0],
    );
  } else {
    // vidros laterais (faixas junto ao teto)
    for (const sd of [-1, 1])
      glass(
        g,
        [
          [rs, sd * roofW],
          [re, sd * roofW],
          [re + 0.12, sd * (W / 2 - inset * 0.4)],
          [rs - 0.08, sd * (W / 2 - inset * 0.4)],
        ],
        [0, sd * roofW],
        [0, sd * W * 0.5],
      );
    // para-brisa
    glass(
      g,
      [
        [re, -roofW],
        [wf, -W / 2 + inset],
        [wf, W / 2 - inset],
        [re, roofW],
      ],
      [wf, 0],
      [re, 0],
    );
    // vidro traseiro
    if (rs - rg > 0.05)
      glass(
        g,
        [
          [rs, -roofW],
          [rg, -W / 2 + inset * 1.4],
          [rg, W / 2 - inset * 1.4],
          [rs, roofW],
        ],
        [rg, 0],
        [rs, 0],
      );
    // teto com brilho
    const roofColor = s.dark ? '#1e2327' : color;
    const roof = g.createLinearGradient(0, -roofW, 0, roofW);
    roof.addColorStop(0, tone(roofColor, -0.18));
    roof.addColorStop(0.35, tone(roofColor, 0.22));
    roof.addColorStop(1, tone(roofColor, -0.12));
    round(g, rs, -roofW - 0.02, re - rs, roofW * 2 + 0.04, 0.22, roof);
    if (s.sunroof)
      round(
        g,
        rs + (re - rs) * 0.45,
        -roofW * 0.55,
        (re - rs) * 0.38,
        roofW * 1.1,
        0.08,
        '#1b2a32',
      );
    if (s.rails)
      for (const sd of [-1, 1])
        round(g, rs + 0.1, sd * roofW * 0.86 - 0.03, re - rs - 0.2, 0.06, 0.03, '#b8bcbe');
  }
  if (s.bed) {
    // caçamba com piso frisado
    round(g, -L / 2 + 0.12, -W * 0.4, rg - (-L / 2 + 0.12) - 0.06, W * 0.8, 0.1, '#2c3236');
    g.fillStyle = '#4a5257';
    for (let x = -L / 2 + 0.3; x < rg - 0.15; x += 0.22) g.fillRect(x, -W * 0.34, 0.05, W * 0.68);
  }
  if (s.spoiler) {
    round(g, -L / 2 + 0.06, -W * 0.44, 0.16, W * 0.88, 0.05, '#171c20');
    round(g, -L / 2 + 0.09, -W * 0.4, 0.06, W * 0.8, 0.03, '#3a434a');
  }
  // faróis, grade, lanternas e placa
  round(g, L / 2 - 0.1, -W * 0.22, 0.08, W * 0.44, 0.03, '#11171a');
  for (const sd of [-1, 1]) {
    g.fillStyle = '#e9edea';
    g.beginPath();
    g.moveTo(L / 2 - 0.05, sd * W * 0.25);
    g.lineTo(L / 2 - 0.12, sd * W * 0.44);
    g.lineTo(L / 2 - 0.36, sd * W * 0.43);
    g.lineTo(L / 2 - 0.28, sd * W * 0.26);
    g.closePath();
    g.fill();
    round(g, L / 2 - 0.2, sd * W * 0.34 - 0.05, 0.12, 0.1, 0.04, '#fff7d4');
    g.fillStyle = '#b4232d';
    g.beginPath();
    g.moveTo(-L / 2 + 0.03, sd * W * 0.24);
    g.lineTo(-L / 2 + 0.1, sd * W * 0.47);
    g.lineTo(-L / 2 + 0.3, sd * W * 0.46);
    g.lineTo(-L / 2 + 0.2, sd * W * 0.26);
    g.closePath();
    g.fill();
    round(g, -L / 2 + 0.08, sd * W * 0.36 - 0.04, 0.1, 0.08, 0.03, '#ff5a5f');
  }
  round(g, -L / 2 + 0.01, -0.2, 0.06, 0.4, 0.02, '#e8e6da');
  // contorno fino
  bodyPath(g, L, W, s.nose, s.tail);
  g.strokeStyle = 'rgba(8,12,14,0.55)';
  g.lineWidth = 0.035;
  g.stroke();
}

const cache = new Map();
/**
 * Imagem em cache do carro (ou null sem canvas, como nos testes).
 * @param {string} model
 * @param {number} L
 * @param {number} W
 * @param {string} color
 */
export function carSprite(model, L, W, color) {
  const key = model + '|' + color;
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.ceil((L + PAD * 2) * SPRITE_SCALE);
  c.height = Math.ceil((W + PAD * 2) * SPRITE_SCALE);
  const g = c.getContext('2d');
  if (!g) return null;
  g.scale(SPRITE_SCALE, SPRITE_SCALE);
  g.translate(L / 2 + PAD, W / 2 + PAD);
  paintCar(g, model, L, W, color);
  const sprite = {
    c,
    x: -L / 2 - PAD,
    y: -W / 2 - PAD,
    w: c.width / SPRITE_SCALE,
    h: c.height / SPRITE_SCALE,
  };
  if (cache.size > 400) cache.clear();
  cache.set(key, sprite);
  return sprite;
}
