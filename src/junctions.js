// @ts-check
// Preferência nos cruzamentos. Cada cruzamento (nó com mais de uma saída além da volta) só
// deixa entrar quem não cruza o caminho de quem já está dentro — e só se houver espaço do
// outro lado ("não fechar o cruzamento"). Sem isso, carros de ruas transversais entravam
// juntos, um parava na frente do outro e o cruzamento travava.

/** Ângulo entre direções, de 0 a π. */
function diff(a, b) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

/**
 * Dois movimentos no mesmo cruzamento podem acontecer juntos?
 * @param {{ entry: any, exit: any }} a
 * @param {{ entry: any, exit: any }} b
 */
export function compatible(a, b) {
  if (a.entry === b.entry) return true; // fila na mesma rua: um atrás do outro
  if (a.exit === b.exit) return false; // os dois querem a mesma saída
  const opposite = diff(a.entry.angle, b.entry.angle) > Math.PI * 0.78;
  const straight = (m) => diff(m.entry.angle, m.exit.angle) < 0.5;
  // conversão à direita (mão inglesa invertida: no Brasil, direita é ângulo positivo no
  // canvas com y para baixo) não cruza a pista oposta
  const right = (m) => {
    const turn = Math.atan2(
      Math.sin(m.exit.angle - m.entry.angle),
      Math.cos(m.exit.angle - m.entry.angle),
    );
    return turn > 0.5;
  };
  if (opposite && (straight(a) || right(a)) && (straight(b) || right(b))) return true;
  // duas conversões à direita vindas de ruas diferentes também não se cruzam
  if (right(a) && right(b) && !opposite && diff(a.exit.angle, b.exit.angle) > 0.8) return true;
  return false;
}

export function createJunctions() {
  /** @type {Map<any, any[]>} */
  return new Map();
}

/**
 * O veículo pode entrar no cruzamento? Se sim, fica com a vez até sair dele.
 * @param {Map<any, any[]>} j
 * @param {any} b veículo
 * @param {number} now segundos
 * @param {(arc: any) => boolean} exitBlocked há fila parada logo na saída
 */
export function requestJunction(j, b, now, exitBlocked) {
  const node = b.r.to,
    move = { v: b, entry: b.r, exit: b.nextArc, since: now };
  const list = j.get(node) || [];
  if (list.some((h) => h.v === b)) return true;
  if (exitBlocked(b.nextArc)) return false;
  if (!list.every((h) => compatible(move, h))) return false;
  list.push(move);
  j.set(node, list);
  return true;
}

/** Já está com a vez neste cruzamento? */
export function holdsJunction(j, b, node) {
  return (j.get(node) || []).some((h) => h.v === b);
}

/**
 * Libera a vez de quem já saiu do cruzamento, sumiu ou ficou tempo demais.
 * @param {Map<any, any[]>} j
 * @param {Set<any>} alive veículos ainda no trânsito
 * @param {number} now
 */
export function releaseJunctions(j, alive, now) {
  for (const [node, list] of j) {
    const keep = list.filter((h) => {
      const v = h.v;
      if (!alive.has(v) || v.dead || now - h.since > 15) return false;
      if (v.r === h.entry) return true; // ainda chegando
      if (v.r === h.exit) return v.d < Math.min(8, h.exit.len * 0.6);
      return false; // já passou adiante
    });
    if (keep.length) j.set(node, keep);
    else j.delete(node);
  }
}
