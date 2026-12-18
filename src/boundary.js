// @ts-check
// OSM relation 3049443. Shared outer ways, named by geographic side.
const names = {
  228284916: 'Ferraz de Vasconcelos',
  228284852: 'Cidade Tiradentes',
  228284824: 'José Bonifácio',
  228284873: 'Lajeado',
};
export function makeBoundary(data, project) {
  const rel = data.elements?.find((e) => e.id === 3049443 && e.type === 'relation');
  if (!rel) throw Error('Limite distrital ausente');
  const parts = rel.members
    .filter((m) => m.role === 'outer' && m.geometry?.length > 1)
    .map((m) => ({ name: names[m.ref] || 'Nova região', p: m.geometry.map(project) }));
  const remaining = parts.map((m) => m.p.slice()),
    ring = remaining.shift();
  if (!ring) throw Error('Limite vazio');
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
  while (remaining.length) {
    const end = ring.at(-1);
    let i = remaining.findIndex((p) => same(end, p[0]) || same(end, p.at(-1)));
    if (i < 0) throw Error('Limite desconectado');
    let p = remaining.splice(i, 1)[0];
    if (!same(end, p[0])) p.reverse();
    ring.push(...p.slice(1));
  }
  if (!same(ring[0], ring.at(-1))) throw Error('Limite aberto');
  // Ponto no polígono por contagem de cruzamentos. Só arestas cuja faixa vertical contém y
  // podem cruzar, então elas são indexadas em faixas horizontais de BAND metros: o resultado
  // é o mesmo do teste com todas as arestas, mas cada consulta olha só algumas.
  const BAND = 25;
  let minY = Infinity,
    maxY = -Infinity;
  for (const p of ring) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  /** @type {number[][]} */
  const bands = Array.from({ length: Math.floor((maxY - minY) / BAND) + 1 }, () => []);
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const lo = Math.min(ring[i][1], ring[j][1]),
      hi = Math.max(ring[i][1], ring[j][1]);
    if (lo === hi) continue;
    for (let k = Math.floor((lo - minY) / BAND); k <= Math.floor((hi - minY) / BAND); k++)
      bands[k].push(i);
  }
  function inside(x, y) {
    const band = bands[Math.floor((y - minY) / BAND)];
    if (!band) return false;
    let yes = false;
    for (const i of band) {
      const j = i === 0 ? ring.length - 1 : i - 1,
        a = ring[i],
        b = ring[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
        yes = !yes;
    }
    return yes;
  }
  const edges = parts.flatMap((o) => o.p.slice(1).map((q, i) => ({ p: o.p[i], q, name: o.name })));
  function crossings(p, q) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      hits = [];
    for (const e of edges) {
      const ex = e.q[0] - e.p[0],
        ey = e.q[1] - e.p[1],
        den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-8) continue;
      const ax = e.p[0] - p[0],
        ay = e.p[1] - p[1],
        t = (ax * ey - ay * ex) / den,
        u = (ax * dy - ay * dx) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1)
        hits.push({
          x: p[0] + t * dx,
          y: p[1] + t * dy,
          name: e.name,
          angle: Math.atan2(dy, dx),
          t,
        });
    }
    return hits.sort((a, b) => a.t - b.t);
  }
  return { ring, parts, inside, crossings, coverage: data.coverage || ['Guaianases'] };
}
