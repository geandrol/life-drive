// @ts-check
// Calçadas: o carro pode subir no meio-fio, com solavanco. A calçada é a faixa de
// SIDEWALK_WIDTH metros depois da borda do asfalto, nas vias que têm calçada (a mesma regra
// usada para desenhá-las em road-art.js). Além dela (grama, muros, prédios) o carro continua
// bloqueado.
import { projection } from './roads.js';
import { roadStyle } from './road-art.js';

export const SIDEWALK_WIDTH = 1.1;
/** Velocidade máxima sobre a calçada, em m/s (~22 km/h). */
export const SIDEWALK_MAX_SPEED = 6;
/** Distância além da borda que ainda conta como asfalto (mesma folga de pickRoad). */
const ROAD_EDGE = 0.2;

/** @param {any} r */
export const hasSidewalk = (r) => !!r && roadStyle(r).sidewalk;

/**
 * Via cuja calçada contém o ponto, ou null. Só vias de calçada no mesmo nível do carro.
 * @param {number} X
 * @param {number} Y
 * @param {Iterable<any>} candidates
 * @param {number} [level]
 */
export function sidewalkAt(X, Y, candidates, level = 0) {
  let best = null;
  for (const r of candidates) {
    if (r.l !== level) continue;
    const edge = projection(X, Y, r).distance - r.w / 2;
    // Ainda no asfalto de alguma via: não é calçada.
    if (edge <= ROAD_EDGE) return null;
    if (edge > SIDEWALK_WIDTH || !hasSidewalk(r)) continue;
    if (!best || edge < best.d) best = { s: r, d: edge };
  }
  return best;
}

/**
 * Efeito de subir (ou descer) o meio-fio.
 * @param {number} speed velocidade em m/s (com sinal)
 * @param {boolean} [up] true ao subir na calçada, false ao descer para a rua
 * @returns {{speed: number, damage: number}}
 */
export function curbBump(speed, up = true) {
  const s = Math.abs(speed);
  if (!up) return { speed: speed * 0.9, damage: 0 };
  if (s < 2) return { speed: speed * 0.85, damage: 0 };
  return { speed: speed * 0.55, damage: Math.min(2.5, 0.3 + (s - 2) * 0.1) };
}

/**
 * Freia o carro sobre a calçada até SIDEWALK_MAX_SPEED, sem parada brusca.
 * @param {number} speed
 * @param {number} dt
 */
export function sidewalkDrag(speed, dt) {
  const s = Math.abs(speed);
  if (s <= SIDEWALK_MAX_SPEED) return speed;
  const slowed = SIDEWALK_MAX_SPEED + (s - SIDEWALK_MAX_SPEED) * Math.exp(-dt * 3);
  return Math.sign(speed) * slowed;
}

/**
 * Algum pedestre perto demais da posição do carro?
 * @param {number} X
 * @param {number} Y
 * @param {Iterable<{x: number, y: number, l?: number}>} people
 * @param {number} [level]
 * @param {number} [radius]
 */
export function pedestrianInTheWay(X, Y, people, level = 0, radius = 1.4) {
  for (const p of people)
    if ((p.l ?? 0) === level && Math.hypot(p.x - X, p.y - Y) < radius) return true;
  return false;
}
