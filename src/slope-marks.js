// @ts-check
// Ladeiras visíveis: setas no asfalto apontando para o alto, calculadas uma vez a partir do
// relevo real (Copernicus GLO-30). Uma seta a partir de 8 %, duas a partir de 12 %, três a
// partir de 16 %, como nos mapas de ciclismo.
import { grade } from './terrain.js';
import { isAccessWay } from './roads.js';

export const STEEP = [0.08, 0.12, 0.16];
const SPACING = 14;

/** Quantas setas uma inclinação (subida ou descida) merece. */
export function chevrons(slope) {
  const g = Math.abs(slope ?? 0);
  return STEEP.filter((s) => g >= s).length;
}

/** Cor do indicador de inclinação do painel. */
export function inclineLevel(slope) {
  const g = Math.abs(slope ?? 0);
  return g < 0.03 ? 'flat' : g < 0.08 ? 'mild' : g < 0.12 ? 'steep' : 'very';
}

const skip = new Set(['footway', 'path', 'steps', 'cycleway', 'pedestrian', 'track', 'bridleway']);

/**
 * @param {any[]} segments trechos de rua do jogo ({p, q, w, l, t})
 * @param {any} terrain grade de relevo
 */
export function buildSlopeMarks(segments, terrain) {
  const marks = [];
  if (!terrain) return marks;
  for (const s of segments) {
    const t = s.t || {};
    if (s.l !== 0 || skip.has(t.highway) || isAccessWay(t) || t.bridge || t.tunnel) continue;
    const dx = s.q[0] - s.p[0],
      dy = s.q[1] - s.p[1],
      len = Math.hypot(dx, dy);
    if (len < SPACING * 0.7) continue;
    const angle = Math.atan2(dy, dx),
      count = Math.max(1, Math.floor(len / SPACING));
    for (let k = 0; k < count; k++) {
      const f = (k + 0.5) / count,
        x = s.p[0] + dx * f,
        y = s.p[1] + dy * f,
        g = grade(terrain, x, y, angle, 0);
      const n = chevrons(g);
      if (!n || g === null) continue;
      marks.push({ x, y, w: s.w, n, g, angle: g > 0 ? angle : angle + Math.PI });
    }
  }
  return marks;
}

/**
 * Setas nas duas bordas da pista, apontando para o alto.
 * @param {CanvasRenderingContext2D} g
 * @param {any[]} marks
 * @param {number[]} b caixa visível [x0, y0, x1, y1]
 */
export function drawSlopeMarks(g, marks, b) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const m of marks) {
    if (m.x < b[0] || m.x > b[2] || m.y < b[1] || m.y > b[3]) continue;
    g.save();
    g.translate(m.x, m.y);
    g.rotate(m.angle);
    const edge = Math.max(0.9, m.w / 2 - 0.7);
    for (const side of [-1, 1]) {
      for (let i = 0; i < m.n; i++) {
        const ox = (i - (m.n - 1) / 2) * 0.75;
        g.beginPath();
        g.moveTo(ox - 0.35, side * edge - 0.45);
        g.lineTo(ox + 0.2, side * edge);
        g.lineTo(ox - 0.35, side * edge + 0.45);
        g.strokeStyle = '#1c1f1c99';
        g.lineWidth = 0.34;
        g.stroke();
        g.strokeStyle = m.n >= 3 ? '#ff9b6ee6' : m.n === 2 ? '#ffc76ee0' : '#f4e7b8d0';
        g.lineWidth = 0.18;
        g.stroke();
      }
    }
    g.restore();
  }
  g.restore();
}
