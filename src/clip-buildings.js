// @ts-check
// Casas que invadem a rua: no OSM muitos contornos de casa avançam sobre o leito da via (ou
// a via desenhada com a largura do jogo fica mais larga que a real). Recorta do contorno a
// parte que cai sobre o asfalto, para a casa terminar na calçada.
import polygonClipping from 'polygon-clipping';
import { projection } from './roads.js';

const FOOT = new Set(['footway', 'path', 'steps', 'cycleway', 'pedestrian', 'bridleway', 'track']);

/** Área (com sinal) de um anel. */
export function ringArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i],
      r = p[(i + 1) % p.length];
    a += q[0] * r[1] - r[0] * q[1];
  }
  return a / 2;
}

/** Retângulo do asfalto de um trecho (meia largura `half`), com as pontas um pouco esticadas. */
export function roadRect(r, half) {
  const dx = r.q[0] - r.p[0],
    dy = r.q[1] - r.p[1],
    len = Math.hypot(dx, dy) || 1,
    ux = dx / len,
    uy = dy / len,
    nx = -uy * half,
    ny = ux * half,
    ex = ux * half * 0.5,
    ey = uy * half * 0.5;
  const a = [r.p[0] - ex, r.p[1] - ey],
    b = [r.q[0] + ex, r.q[1] + ey];
  return [
    [
      [a[0] + nx, a[1] + ny],
      [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny],
      [a[0] - nx, a[1] - ny],
      [a[0] + nx, a[1] + ny],
    ],
  ];
}

/**
 * Recorta a parte do prédio sobre o asfalto das vias térreas próximas.
 * @param {number[][]} poly contorno fechado do prédio
 * @param {any[]} roads trechos próximos ({p, q, w, l, t})
 * @param {number | ((r: any) => number)} margin folga além da borda do asfalto (m), fixa ou por trecho
 * @returns {{ p: number[][], cut: number } | null} novo contorno e área cortada, ou null se não invade
 */
export function clipToRoads(poly, roads, margin = 0.15) {
  const extra = typeof margin === 'function' ? margin : () => margin;
  const near = roads.filter((r) => {
    if (r.l !== 0 || FOOT.has(r.t?.highway) || r.t?.covered === 'yes') return false;
    const half = r.w / 2 + extra(r);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      for (const f of [0, 0.5]) {
        const x = a[0] + (b[0] - a[0]) * f,
          y = a[1] + (b[1] - a[1]) * f;
        if (projection(x, y, r).distance < half) return true;
      }
    }
    return false;
  });
  if (!near.length) return null;
  const ring =
    poly[0][0] === poly.at(-1)[0] && poly[0][1] === poly.at(-1)[1] ? poly : [...poly, poly[0]];
  const before = Math.abs(ringArea(ring));
  let result;
  try {
    result = polygonClipping.difference(
      /** @type {any} */ ([ring]),
      .../** @type {any[]} */ (near.map((r) => roadRect(r, r.w / 2 + extra(r)))),
    );
  } catch {
    return null;
  }
  if (!result.length) return { p: [], cut: before };
  // fica o maior pedaço (a casa); lascas soltas somem
  let best = null,
    bestArea = 0;
  for (const piece of result) {
    const area = Math.abs(ringArea(piece[0]));
    if (area > bestArea) {
      best = piece[0];
      bestArea = area;
    }
  }
  const cut = before - bestArea;
  if (cut < 0.5) return null;
  return { p: best, cut };
}
