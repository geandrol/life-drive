// @ts-check
// Sprites de veículos desenhados por artista (folha public/sprites/vehicles.png + JSON).
// Carrega uma vez; cada sprite pode ser recolorido (lataria branca ou de uma cor só) e o
// resultado por modelo e cor fica em cache. Sem folha (ou sem o modelo nela), quem desenha
// usa o desenho vetorial de sempre.

/** Modelo do jogo → sprite da folha. Modelos sem sprite continuam vetoriais. */
export const SPRITE_FOR_MODEL = {
  hatch: 'car',
  compact: 'car',
  sedan: 'car',
  coupe: 'car',
  wagon: 'car',
  convertible: 'car',
  suv: 'suv',
  minivan: 'suv',
  van: 'suv',
  pickup: 'pickup',
  sport: 'sport',
  taxi: 'taxi',
  police: 'suv',
  moto: 'moto',
  sportbike: 'sportbike',
  trail: 'trail',
  cruiser: 'cruiser',
  scooter: 'scooter',
  bike: 'bike',
  boxtruck: 'boxtruck',
  delivery: 'delivery',
  tanker: 'tanker',
};

/** @type {{ img: any, meta: any } | null} */
let sheet = null;
const cache = new Map();

/**
 * Carrega a folha de sprites. Falha em silêncio: o jogo segue com os desenhos vetoriais.
 * @param {string} base pasta pública (ex.: '/sprites/')
 */
export async function loadVehicleSprites(base = '/sprites/') {
  try {
    const res = await fetch(base + 'vehicles.json');
    if (!res.ok) throw Error('sem sprites');
    const meta = await res.json();
    if (meta.format !== 'life-drive-sprites') throw Error('formato desconhecido');
    const img = new Image();
    img.src = base + 'vehicles.png';
    await img.decode();
    sheet = { img, meta };
    cache.clear();
    return true;
  } catch {
    sheet = null;
    return false;
  }
}

/** Para testes e para desligar os sprites. */
export function setVehicleSheet(value) {
  sheet = value;
  cache.clear();
}

export function hasSprite(name) {
  return !!sheet?.meta.sprites[name];
}

/** #rrggbb → [r, g, b] (0–255). */
export function hexRgb(hex) {
  const m = /^#?([0-9a-f]{6})/i.exec(hex || '');
  const n = m ? parseInt(m[1], 16) : 0x888888;
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/**
 * Recolore os pixels de lataria de uma imagem RGBA (em lugar), preservando brilho e sombra.
 * - 'white': lataria clara e sem saturação (carros brancos) é multiplicada pela cor nova;
 * - 'hue': lataria de uma cor só (vermelho, verde, azul) troca de cor pela luminância.
 * @param {Uint8ClampedArray | number[]} d dados RGBA
 * @param {'white' | 'hue'} mode
 * @param {string} color
 */
export function recolorPixels(d, mode, color) {
  const [tr, tg, tb] = hexRgb(color);
  const lumOf = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  let base = 0.92,
    hx = 0,
    hy = 0;
  const hueOf = (r, g, b) => {
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b);
    if (mx === mn) return 0;
    const h =
      mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn);
    return (h * Math.PI) / 3;
  };
  if (mode === 'hue') {
    // cor-base da lataria: luminância e matiz médios dos pixels bem saturados
    let sum = 0,
      n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2],
        sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      if (d[i + 3] > 128 && sat > 0.35) {
        sum += lumOf(r, g, b);
        const h = hueOf(r, g, b);
        hx += Math.cos(h);
        hy += Math.sin(h);
        n++;
      }
    }
    base = n ? sum / n : 0.5;
  }
  const baseHue = Math.atan2(hy, hx);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2],
      L = lumOf(r, g, b),
      sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    const w =
      mode === 'white'
        ? Math.max(0, Math.min(1, (L - 0.5) / 0.25)) * Math.max(0, 1 - sat * 5)
        : Math.max(0, Math.min(1, (sat - 0.06) / 0.14)) *
          Math.max(0, Math.min(1, (Math.cos(hueOf(r, g, b) - baseHue) - 0.75) / 0.2));
    if (w <= 0) continue;
    const k = L / base,
      spec = Math.max(0, L - 0.93) * 2.5 * 255;
    const nr = Math.min(255, tr * k + spec),
      ng = Math.min(255, tg * k + spec),
      nb = Math.min(255, tb * k + spec);
    d[i] = r + (nr - r) * w;
    d[i + 1] = g + (ng - g) * w;
    d[i + 2] = b + (nb - b) * w;
  }
  return d;
}

/**
 * Sprite pronto (canvas) de um nome da folha numa cor, ou null.
 * @param {string} name
 * @param {string | null} color null = cores originais
 * @param {number} [mix] 0–1: quanto da cor nova aplicar (ônibus usam meia tinta)
 */
export function spriteImage(name, color = null, mix = 1) {
  const s = sheet?.meta.sprites[name];
  if (!s || typeof document === 'undefined') return null;
  const paint = s.paint === 'none' || !color ? 'none' : s.paint;
  const key = name + '|' + (paint === 'none' ? '' : color + '|' + mix);
  let hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = s.w;
  c.height = s.h;
  const g = c.getContext('2d', { willReadFrequently: paint !== 'none' });
  if (!g) return null;
  g.drawImage(sheet.img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
  if (paint !== 'none' && color) {
    const im = g.getImageData(0, 0, s.w, s.h);
    const before = mix < 1 ? im.data.slice() : null;
    recolorPixels(im.data, paint, color);
    if (before)
      for (let i = 0; i < im.data.length; i++)
        im.data[i] = before[i] + (im.data[i] - before[i]) * mix;
    g.putImageData(im, 0, 0);
  }
  hit = { c, length: s.length, width: s.width };
  if (cache.size > 300) cache.clear();
  cache.set(key, hit);
  return hit;
}

/**
 * Desenha um sprite centrado na origem, frente para +x, com o comprimento pedido. A
 * largura segue a proporção do desenho, limitada a `maxWidth` (retrovisores incluídos).
 * @param {CanvasRenderingContext2D} g
 * @returns {boolean} se desenhou
 */
export function drawSprite(g, name, color, length, maxWidth, mix = 1) {
  const sp = spriteImage(name, color, mix);
  if (!sp) return false;
  const width = Math.min((sp.width * length) / sp.length, maxWidth);
  g.drawImage(sp.c, -length / 2, -width / 2, length, width);
  return true;
}

export function spriteCredit() {
  return sheet?.meta.credit || '';
}
