// @ts-check
// Peças puras do Modo 3D (sem Three.js, testáveis no Node): altura e cores das construções
// com cara de periferia de São Paulo, faixas de rua a partir das linhas do mapa e o modelo
// 3D de cada tipo de veículo do jogo.

/** Inteiro pseudoaleatório estável a partir de um número (id do OSM, posição...). */
export function seedOf(n) {
  let h = Math.imul((Number(n) | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Altura da construção em metros. Usa height/building:levels do mapa quando existem; senão
 * estima pelo tipo (casa de 1–2 lajes, comércio, galpão, prédio).
 */
export function height3d(t = {}, seed = 0) {
  const raw = String(t.height ?? '').trim();
  const explicit = /^\d+(\.\d+)?\s*(m)?$/i.test(raw) ? parseFloat(raw) : NaN;
  if (explicit > 0) return Math.min(80, Math.max(2.4, explicit));
  const levels = Number(t['building:levels']);
  if (levels > 0) return Math.min(80, levels * 2.9 + 0.4);
  const b = t.building || 'yes';
  if (t.amenity === 'fuel' || /roof|carport/.test(b)) return 4.2;
  if (/industrial|warehouse|supermarket/.test(b)) return 7 + (seed % 3);
  if (/apartments|office|hospital|hotel/.test(b)) return 3 * (4 + (seed % 9)) + 0.4;
  if (/school|church|commercial|retail|train_station|public/.test(b)) return 6 + (seed % 3);
  if (b === 'shed' || b === 'garage' || b === 'garages') return 2.6;
  // casas: térreo, sobrado ou "puxadinho" de três lajes
  return [3.1, 3.1, 5.9, 5.9, 5.9, 8.8][seed % 6];
}

// Reboco, tijolo baiano aparente e pinturas comuns no bairro.
const WALLS = [
  '#d9d2c3',
  '#cfc6b4',
  '#b55a3c',
  '#a9533a',
  '#e6d7a6',
  '#e8c88a',
  '#b9d3c4',
  '#d7b2ad',
  '#a9c2d6',
  '#efece4',
  '#bfb8a8',
  '#c98f6b',
];
const SHOPS = ['#e8e4da', '#d7dde2', '#f0e1b8', '#c9d6cf', '#e2c3a3'];
/** Cor das paredes. */
export function wallColor(t = {}, seed = 0) {
  if (t.amenity === 'fuel' || /roof|carport/.test(t.building || '')) return '#e9e9e4';
  if (/industrial|warehouse/.test(t.building || '')) return ['#c8ccc9', '#b9c1c4'][seed % 2];
  if (t.shop || /commercial|retail|supermarket/.test(t.building || ''))
    return SHOPS[seed % SHOPS.length];
  return WALLS[seed % WALLS.length];
}
/** Cor do telhado/laje conforme o tipo que o 2D já usa. */
export function roofColor(roof, seed = 0) {
  if (roof === 'clay') return ['#b4553a', '#a24c33', '#bd6a46'][seed % 3];
  if (roof === 'metal') return ['#9aa1a4', '#8f979a', '#a7adad'][seed % 3];
  if (roof === 'commercial') return '#8d969b';
  return ['#a9a59c', '#9e9a90', '#b3ad9f'][seed % 3]; // laje
}

/**
 * Faixa ao longo de uma linha (rua, calçada, rio): pontos à esquerda e à direita, com
 * emenda em ângulo limitada nas curvas fechadas.
 * @param {number[][]} p
 * @param {number} half meia largura
 */
export function ribbon(p, half) {
  const pts = p.filter(
    (q, i) => i === 0 || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.05,
  );
  const left = [],
    right = [];
  if (pts.length < 2) return { left, right };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      c = pts[i];
    let d0 = dir(i > 0 ? a : c, i > 0 ? c : b),
      d1 = dir(i < pts.length - 1 ? c : a, i < pts.length - 1 ? b : c);
    let nx = -(d0[1] + d1[1]),
      ny = d0[0] + d1[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    // fator de emenda: 1/cos(meio ângulo), limitado para não espetar em curvas fechadas
    const cos = nx * -d0[1] + ny * d0[0];
    const k = half / Math.max(0.45, cos);
    left.push([c[0] + nx * k, c[1] + ny * k]);
    right.push([c[0] - nx * k, c[1] - ny * k]);
  }
  return { left, right };
}
function dir(a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

/** Traços da faixa central: segmentos [inicio, fim] ao longo da linha. */
export function dashes(p, on = 3, off = 4) {
  const out = [];
  let t = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let s = 0;
    while (s < len) {
      const phase = t % (on + off);
      const step = phase < on ? Math.min(on - phase, len - s) : Math.min(on + off - phase, len - s);
      if (phase < on && step > 0.1) {
        const f0 = s / len,
          f1 = (s + step) / len;
        out.push([
          [a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0],
          [a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1],
        ]);
      }
      s += step;
      t += step;
    }
  }
  return out;
}

/** Área com sinal (positiva = sentido anti-horário no plano x/y). */
export function signedArea(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

/** Contorno sem o ponto final repetido. */
export function openRing(p) {
  const q = p.slice();
  if (q.length > 1 && q[0][0] === q.at(-1)[0] && q[0][1] === q.at(-1)[1]) q.pop();
  return q;
}

// Modelo do Car Kit para cada tipo de veículo do jogo (motos, bicicletas e ônibus ficam
// como formas simples até chegarem os modelos).
const CAR_MODEL = {
  hatch: 'hatchback-sports',
  compact: 'hatchback-sports',
  sedan: 'sedan',
  wagon: 'sedan',
  taxi: 'taxi',
  sport: 'sedan-sports',
  coupe: 'sedan-sports',
  convertible: 'sedan-sports',
  suv: 'suv',
  minivan: 'suv-luxury',
  pickup: 'truck',
  van: 'van',
  police: 'police',
  delivery: 'delivery',
  boxtruck: 'delivery',
  semi: 'delivery',
  flatbed: 'delivery-flat',
  tanker: 'delivery-flat',
  dump: 'garbage-truck',
};
/** Nome do arquivo do Car Kit para o tipo do jogo, ou null (forma simples). */
export function carModel3d(model) {
  return CAR_MODEL[model] || null;
}
export const CAR_MODELS_3D = [...new Set(Object.values(CAR_MODEL))];

// Altura real (m) de cada tipo, com as rodas: os modelos da Kenney são "fofinhos" e saem altos
// e largos demais se só o comprimento for ajustado.
const HEIGHT = {
  suv: 1.75,
  minivan: 1.8,
  pickup: 1.8,
  van: 2.1,
  police: 1.65,
  delivery: 2.7,
  boxtruck: 3.4,
  semi: 3.6,
  flatbed: 2.6,
  tanker: 2.9,
  dump: 3.1,
};
/** Altura em metros do veículo 3D. */
export function carHeight3d(model) {
  return HEIGHT[model] || 1.5;
}
