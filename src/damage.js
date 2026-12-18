// @ts-check
const hitZones = ['front', 'rear', 'left', 'right'];
export function vehicleCondition(saved) {
  const health = Number.isFinite(saved?.health) ? Math.max(0, Math.min(100, saved.health)) : 100;
  const hits = Object.fromEntries(
    hitZones.map((k) => [
      k,
      Number.isFinite(saved?.hits?.[k]) ? Math.max(0, Math.min(100, saved.hits[k])) : 0,
    ]),
  );
  if (health === 100) for (const k of hitZones) hits[k] = 0;
  else if (!Object.values(hits).some(Boolean)) hits.front = 100 - health;
  return { health, hits };
}
export function impactZone(angle, dx, dy) {
  const u = dx * Math.cos(angle) + dy * Math.sin(angle),
    v = -dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(u) >= Math.abs(v) ? (u >= 0 ? 'front' : 'rear') : v >= 0 ? 'right' : 'left';
}
// Colisões tiram bem menos condição (antes 0,18): uma batida a 50 km/h custa ~10 %.
export const IMPACT_FACTOR = 0.07;
export function impactDamage(state, speed, zone = 'front') {
  const d = Math.max(0, Math.abs(speed) - 1.8);
  const loss = Math.min(state.health, d * d * IMPACT_FACTOR);
  state.health = Math.max(0, state.health - loss);
  if (!state.hits) state.hits = { front: 0, rear: 0, left: 0, right: 0 };
  const k = hitZones.includes(zone) ? zone : 'front';
  state.hits[k] = Math.min(100, (state.hits[k] || 0) + loss);
  return loss;
}
/**
 * Dano leve e direto (arranhão), sem a curva de impacto das colisões.
 * @param {any} state
 * @param {number} amount pontos de condição
 * @param {string} [zone]
 */
export function scrapeDamage(state, amount, zone = 'front') {
  const loss = Math.min(state.health, Math.max(0, amount));
  state.health = Math.max(0, state.health - loss);
  if (!state.hits) state.hits = { front: 0, rear: 0, left: 0, right: 0 };
  const k = hitZones.includes(zone) ? zone : 'front';
  state.hits[k] = Math.min(100, (state.hits[k] || 0) + loss);
  return loss;
}
/** Potência conforme a condição: o carro avariado perde pouca força e só para quando zera. */
export function powerFactor(state) {
  return state.health <= 0 ? 0 : 0.6 + (0.4 * state.health) / 100;
}
export function repairVehicle(state, dt) {
  const before = 100 - state.health;
  state.health = Math.min(100, state.health + Math.max(0, dt) * 12);
  const ratio = before > 0 ? (100 - state.health) / before : 0;
  if (state.hits) for (const k of hitZones) state.hits[k] = (state.hits[k] || 0) * ratio;
  return state.health;
}
