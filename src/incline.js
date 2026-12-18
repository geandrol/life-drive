// @ts-check
// Inclinação da via no sentido do movimento (sobe/desce) para o painel.

/** Faixa de cor do indicador ▲/▼ do painel. */
export function inclineLevel(slope) {
  const g = Math.abs(slope ?? 0);
  return g < 0.03 ? 'flat' : g < 0.08 ? 'mild' : g < 0.12 ? 'steep' : 'very';
}

/**
 * Zoom da câmera que segue o relevo: subir acima da altitude de referência aproxima o chão.
 * @param {number} elev altitude atual (m)
 * @param {number} ref altitude de referência, que acompanha o terreno devagar (m)
 */
export function terrainZoom(elev, ref) {
  return Math.max(0.86, Math.min(1.16, 1 + (elev - ref) * 0.012));
}
