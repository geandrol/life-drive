// @ts-check
// Fora do asfalto: o carro pode subir na calçada e andar na grama/terra, com solavanco e
// velocidade limitada. A calçada é a faixa de SIDEWALK_WIDTH metros depois da borda do
// asfalto, nas vias que têm calçada (mesma regra do desenho em road-art.js); o resto do
// chão é "terreno". Prédios, trilhos, pedestres e a divisa do mapa continuam bloqueando.
import { projection } from './roads.js';
import { roadStyle, SIDEWALK_WIDTH } from './road-art.js';

export { SIDEWALK_WIDTH };
/** Velocidade máxima fora do asfalto (calçada ou terreno), em m/s (~22 km/h). */
export const SIDEWALK_MAX_SPEED = 6;
/** Distância além da borda que ainda conta como asfalto (mesma folga de pickRoad). */
const ROAD_EDGE = 0.2;

/** @param {any} r */
export const hasSidewalk = (r) => !!r && roadStyle(r).sidewalk;

/**
 * Tipo de superfície num ponto: asfalto de alguma via, calçada ou terreno.
 * @param {number} X
 * @param {number} Y
 * @param {Iterable<any>} candidates vias próximas
 * @param {number} [level]
 * @returns {{kind: 'road' | 'sidewalk' | 'ground', s: any, d: number}}
 */
export function surfaceAt(X, Y, candidates, level = 0) {
  let road = null,
    walk = null;
  for (const r of candidates) {
    if (r.l !== level) continue;
    const edge = projection(X, Y, r).distance - r.w / 2;
    if (edge <= ROAD_EDGE) {
      if (!road || edge < road.d) road = { kind: 'road', s: r, d: edge };
    } else if (edge <= SIDEWALK_WIDTH && hasSidewalk(r) && (!walk || edge < walk.d))
      walk = { kind: 'sidewalk', s: r, d: edge };
  }
  return /** @type {any} */ (road || walk || { kind: 'ground', s: null, d: Infinity });
}

/**
 * Via cuja calçada contém o ponto, ou null (compatibilidade).
 * @param {number} X
 * @param {number} Y
 * @param {Iterable<any>} candidates
 * @param {number} [level]
 */
export function sidewalkAt(X, Y, candidates, level = 0) {
  const s = surfaceAt(X, Y, candidates, level);
  return s.kind === 'sidewalk' ? { s: s.s, d: s.d } : null;
}

/**
 * Efeito de passar de uma superfície para outra.
 * Da rua para calçada/terreno: subir o meio-fio (solavanco; arranhão leve acima de ~7 km/h).
 * Entre calçada e terreno: tranco leve. Voltando para a rua: desce o meio-fio, sem dano.
 * @param {number} speed velocidade em m/s (com sinal)
 * @param {string} from 'road' | 'sidewalk' | 'ground'
 * @param {string} to
 * @returns {{speed: number, damage: number}}
 */
export function surfaceBump(speed, from, to) {
  if (from === to) return { speed, damage: 0 };
  const s = Math.abs(speed);
  if (from === 'road') {
    if (s < 2) return { speed: speed * 0.85, damage: 0 };
    return { speed: speed * 0.55, damage: Math.min(2.5, 0.3 + (s - 2) * 0.1) };
  }
  return { speed: speed * 0.9, damage: 0 };
}

/**
 * Efeito de subir (true) ou descer (false) o meio-fio — atalho de surfaceBump.
 * @param {number} speed
 * @param {boolean} [up]
 */
export function curbBump(speed, up = true) {
  return up ? surfaceBump(speed, 'road', 'sidewalk') : surfaceBump(speed, 'sidewalk', 'road');
}

/**
 * Freia o carro fora do asfalto até SIDEWALK_MAX_SPEED, sem parada brusca.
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
