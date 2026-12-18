// @ts-check
// Pilotos e ciclistas vistos de cima, homens e mulheres: ombros com jaqueta, braços no
// guidão, capacete (ou cabeça com cabelo) e, em parte das mulheres, cabelo comprido saindo
// do capacete. Motoboys levam baú. Cada veículo guarda o seu piloto (aparência estável).

export const SKINS = ['#f0c9a7', '#e4b48b', '#c68e63', '#a86f48', '#79503b', '#5c3a28'];
export const HAIRS = ['#1b1b1b', '#2a1d16', '#4a3020', '#6e4626', '#a8743c', '#c9a15a', '#7a2f22'];
const JACKETS = [
  '#1f2428',
  '#2f3b4a',
  '#3a5f8a',
  '#7a2f2f',
  '#4c5a3a',
  '#6b4b7a',
  '#b8b2a5',
  '#c0612e',
  '#d9aa45',
];
const HELMETS = [
  '#f2f2ee',
  '#1d2023',
  '#c0262d',
  '#1f4fa0',
  '#e2b52d',
  '#8a8f94',
  '#e06a1f',
  '#2a6b38',
];
const BOXES = ['#e05a1f', '#c0262d', '#1d2023', '#f2b21c', '#2a6b38', '#f2f2ee'];

/** Aleatório estável a partir de um número (id do veículo). */
export function seeded(seed) {
  let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0 || 1;
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) / 2 ** 32;
  };
}

/**
 * Aparência de um piloto.
 * @param {number} seed
 * @param {string} model modelo do veículo (bike = ciclista)
 */
export function makeRider(seed, model = 'moto') {
  const r = seeded(seed);
  const female = r() < 0.42;
  const bike = model === 'bike';
  const at = (list) => list[Math.floor(r() * list.length) % list.length];
  return {
    female,
    skin: at(SKINS),
    hair: at(HAIRS),
    jacket: at(JACKETS),
    helmet: bike ? (r() < 0.35 ? at(HELMETS) : null) : at(HELMETS),
    longHair: female && r() < 0.75,
    // motoboy: baú na garupa (motos comuns, não esportivas nem bicicletas)
    box: !bike && model !== 'sportbike' && r() < 0.3 ? at(BOXES) : null,
  };
}

/**
 * Desenha o piloto sobre a moto/bicicleta, frente para +x, centrado no veículo.
 * @param {CanvasRenderingContext2D} g
 * @param {any} p aparência (makeRider)
 * @param {number} L comprimento do veículo
 * @param {string} model
 */
export function drawRider(g, p, L, model = 'moto') {
  const bike = model === 'bike',
    sx = bike ? -0.05 : model === 'scooter' ? -0.12 : -0.08; // onde o piloto senta
  const shoulder = p.female ? 0.21 : 0.25;
  g.save();
  // baú do motoboy atrás do piloto
  if (p.box) {
    g.fillStyle = 'rgba(15,20,22,0.35)';
    g.fillRect(-L / 2 + 0.08, -0.25, 0.56, 0.56);
    g.fillStyle = p.box;
    g.beginPath();
    g.roundRect(-L / 2 + 0.02, -0.28, 0.52, 0.56, 0.06);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(-L / 2 + 0.06, -0.24, 0.44, 0.08);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(-L / 2 + 0.05, -0.02, 0.46, 0.04);
  }
  // braços até o guidão
  g.strokeStyle = p.jacket;
  g.lineCap = 'round';
  g.lineWidth = p.female ? 0.085 : 0.1;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(sx + 0.05, s * shoulder * 0.85);
    g.lineTo(sx + 0.3, s * (shoulder + 0.05));
    g.lineTo(L * 0.3, s * (bike ? 0.26 : 0.3));
  }
  g.stroke();
  g.fillStyle = p.skin;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(L * 0.3, s * (bike ? 0.26 : 0.3), 0.045, 0, Math.PI * 2);
    g.fill();
  }
  // tronco/ombros
  g.fillStyle = p.jacket;
  g.beginPath();
  g.ellipse(sx, 0, p.female ? 0.15 : 0.17, shoulder, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.ellipse(sx + 0.03, -shoulder * 0.35, 0.08, shoulder * 0.4, 0, 0, Math.PI * 2);
  g.fill();
  // cabelo comprido escapando do capacete, sobre as costas
  if (p.longHair) {
    g.fillStyle = p.hair;
    g.beginPath();
    g.ellipse(sx - 0.1, 0, 0.16, 0.09, 0, 0, Math.PI * 2);
    g.fill();
  }
  const hx = sx + 0.07;
  if (p.helmet) {
    const grad = g.createRadialGradient(hx + 0.03, -0.04, 0.01, hx, 0, 0.16);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.35, p.helmet);
    grad.addColorStop(1, p.helmet);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(hx, 0, 0.15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#151d22';
    g.beginPath();
    g.arc(hx + 0.02, 0, 0.115, -0.85, 0.85);
    g.closePath();
    g.fill();
  } else {
    g.fillStyle = p.skin;
    g.beginPath();
    g.arc(hx, 0, 0.13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = p.hair;
    g.beginPath();
    g.arc(hx - 0.02, 0, 0.13, Math.PI * 0.45, Math.PI * 1.55);
    g.fill();
  }
  g.restore();
}
