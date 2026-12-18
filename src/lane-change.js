// @ts-check
// Troca de faixa e desvio: quando um obstáculo parado (carro batido, largado, fila que não
// anda) fecha a faixa, o veículo sai para a faixa ao lado (ou para a contramão livre, numa
// rua de mão dupla), passa e volta. O deslocamento lateral é `shift`, em metros, medido
// para a direita de quem anda (negativo = esquerda).
import { laneOffset, directions } from './roads.js';
import { followingGap, vehicleBox } from './vehicle-collision.js';

/**
 * Deslocamentos possíveis para desviar, em ordem de preferência (esquerda primeiro, como
 * numa ultrapassagem), dentro da largura da rua.
 * @param {any} arc trecho onde o veículo está
 * @param {number} width largura do veículo
 */
export function bypassOptions(arc, width) {
  const t = arc.s.t || {},
    w = arc.s.w,
    base = laneOffset(t, w),
    half = w / 2 - width / 2 - 0.2,
    out = [];
  const left = -Math.min(Math.max(w / 2, width + 1), base + half);
  if (left <= -(width * 0.8 + 0.6)) out.push(left);
  const right = half - base;
  if (directions(t).length === 1 && right >= width * 0.8 + 0.6) out.push(right);
  return out;
}

/** Normal à direita da direção do trecho. */
export function rightNormal(arc) {
  return [-Math.sin(arc.angle), Math.cos(arc.angle)];
}

/** O veículo como se estivesse deslocado `shift` metros (para testar se cabe). */
export function shifted(b, shift) {
  const [nx, ny] = rightNormal(b.r),
    d = shift - (b.shift || 0);
  return { ...b, x: b.x + nx * d, y: b.y + ny * d, a: b.r.angle };
}

/**
 * A faixa deslocada está livre? Nada parado à frente no corredor (35 m na contramão, 14 m na
 * mesma mão), nada vindo logo atrás e ninguém lado a lado.
 * @param {any} b veículo
 * @param {number} shift
 * @param {any[]} others veículos próximos
 */
export function laneClear(b, shift, others) {
  const v = shifted(b, shift),
    twoWay = directions(b.r.s.t || {}).length === 2,
    intoOncoming = twoWay && shift < -0.5,
    ahead = intoOncoming ? 35 : 14;
  const box = vehicleBox(v);
  for (const t of others) {
    if (t === b || (t.l ?? 0) !== (b.l ?? 0)) continue;
    if (Math.abs(t.x - v.x) > 45 || Math.abs(t.y - v.y) > 45) continue;
    if (followingGap(v, t, ahead + 5) < ahead) return false;
    // quem vem atrás na faixa de destino
    if (!t.pedestrian && followingGap({ ...t, a: t.a ?? t.r?.angle }, v, 12) < 9) return false;
    // lado a lado
    const o = vehicleBox(t),
      dx = o.x - box.x,
      dy = o.y - box.y,
      c = Math.cos(box.a),
      s = Math.sin(box.a),
      along = dx * c + dy * s,
      side = -dx * s + dy * c;
    if (
      Math.abs(along) < (box.length + o.length) / 2 + 0.5 &&
      Math.abs(side) < (box.width + o.width) / 2 + 0.25
    )
      return false;
  }
  return true;
}

/** Quem está à frente está mesmo travado (e não esperando semáforo)? */
export function blockedFor(t) {
  if (t.pedestrian) return false;
  if (t.r) return (t.stuck || 0) > 1.2; // trânsito: parado sem semáforo há um tempo
  if (t.route || t.bus) return false; // ônibus parado no ponto: espera
  return (t.speed ?? 0) < 0.3; // carro largado, estacionado na pista, jogador parado
}

/**
 * Atualiza a troca de faixa de um veículo do trânsito.
 * @param {any} b veículo
 * @param {number} dt
 * @param {{ t: any, gap: number } | null} blocker quem está logo à frente
 * @param {any[]} others
 * @param {boolean} nearRed semáforo fechado logo à frente (fila normal: não desvia)
 */
export function updateLaneChange(b, dt, blocker, others, nearRed) {
  const [, width] = [0, vehicleBox(b).width];
  b.shift ??= 0;
  b.shiftTarget ??= 0;
  if (b.bypass) {
    b.bypass.hold -= Math.max(0, b.speed) * dt;
    // depois de passar, volta para a faixa assim que estiver livre
    if (b.bypass.hold <= 0 && laneClear(b, 0, others)) {
      b.shiftTarget = 0;
      b.bypass = null;
    }
  } else if (
    blocker &&
    blocker.gap < 12 &&
    !nearRed &&
    (b.speed < 1.5 || blocker.gap < 6) &&
    blockedFor(blocker.t)
  ) {
    for (const sh of bypassOptions(b.r, width))
      if (laneClear(b, sh, others)) {
        b.shiftTarget = sh;
        b.bypass = { hold: blocker.gap + vehicleBox(blocker.t).length + 8 };
        break;
      }
  }
  // a faixa pode estreitar no trecho seguinte
  const half = b.r.s.w / 2 - width / 2 - 0.1,
    base = laneOffset(b.r.s.t || {}, b.r.s.w);
  if (Math.abs(base + b.shiftTarget) > half + 0.01) {
    b.shiftTarget = 0;
    b.bypass = null;
  }
  const rate = Math.min(1.8, 0.9 + b.speed * 0.3) * dt,
    before = b.shift;
  b.shift += Math.max(-rate, Math.min(rate, b.shiftTarget - b.shift));
  b.yaw = Math.max(
    -0.3,
    Math.min(0.3, Math.atan2(b.shift - before, Math.max(b.speed, 2) * dt || 1)),
  );
  return b.shift !== before;
}
