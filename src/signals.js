// @ts-check
import { directions, projection } from './roads.js';
// Ciclo de 46 s. Grupos 0 e 1: eixos de um cruzamento. Grupo 2: semáforo de pedestre no meio
// da quadra (verde longo para os carros, vermelho curto para a travessia).
export const PED_GREEN = 30;
export function phase(group, time, offset = 0) {
  const t = (((time + offset) % 46) + 46) % 46;
  if (group === 2) return t < PED_GREEN ? 'green' : t < PED_GREEN + 3 ? 'yellow' : 'red';
  return group === 0
    ? t < 18
      ? 'green'
      : t < 21
        ? 'yellow'
        : 'red'
    : t >= 23 && t < 41
      ? 'green'
      : t >= 41 && t < 44
        ? 'yellow'
        : 'red';
}
export function approachGroup(angle, axis = 0) {
  return Math.abs(Math.cos(angle - axis)) >= Math.abs(Math.sin(angle - axis)) ? 0 : 1;
}
export function collectSignals(data, segments, project, inside) {
  const byNode = new Map(),
    lights = new Map(),
    crossings = [],
    heads = [],
    stopByArc = new Map(),
    cells = new Map();
  for (const s of segments) {
    for (let i = 0; i < s.nodes.length; i++) {
      const id = s.nodes[i];
      if (!byNode.has(id)) byNode.set(id, []);
      byNode.get(id).push({ s, i });
    }
    const x0 = Math.floor((Math.min(s.p[0], s.q[0]) - 20) / 50),
      x1 = Math.floor((Math.max(s.p[0], s.q[0]) + 20) / 50),
      y0 = Math.floor((Math.min(s.p[1], s.q[1]) - 20) / 50),
      y1 = Math.floor((Math.max(s.p[1], s.q[1]) + 20) / 50);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) {
        const k = x + ',' + y;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(s);
      }
  }
  const nearest = (p, l, angle = null) => {
    let best = null,
      score = Infinity;
    for (const s of cells.get(Math.floor(p[0] / 50) + ',' + Math.floor(p[1] / 50)) || []) {
      if (s.l !== l) continue;
      const a = projection(...p, s);
      if (a.distance > Math.max(5, s.w / 2 + 2)) continue;
      const v = a.distance + (angle === null ? 0 : Math.abs(Math.sin(a.angle - angle)) * 8);
      if (v < score) {
        score = v;
        best = { s, ...a };
      }
    }
    return best;
  };
  const addCross = (p, s, angle) => {
    if (
      !inside(...p) ||
      crossings.some(
        (o) =>
          o.l === s.l &&
          Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 4 &&
          Math.abs(Math.cos(o.angle - angle)) > 0.85,
      )
    )
      return;
    crossings.push({ p, l: s.l, w: s.w, angle });
  };
  // Semáforo num nó do OSM: cabeças em cada aproximação que chega ao nó.
  const addLight = (e, p, connected, ped) => {
    const t = e.tags || {};
    const incoming = connected.filter(({ s, i }) =>
      directions(s.t || {}).includes(i === 1 ? 1 : -1),
    );
    if (!incoming.length) return;
    const first = incoming[0],
      axis = Math.atan2(first.s.q[1] - first.s.p[1], first.s.q[0] - first.s.p[0]);
    const light = { id: e.id, p, l: first.s.l, axis, offset: Number(e.id) % 46, ped };
    lights.set(e.id, light);
    for (const { s, i } of incoming) {
      if (
        (t['traffic_signals:direction'] === 'forward' && i !== 1) ||
        (t['traffic_signals:direction'] === 'backward' && i !== 0)
      )
        continue;
      const other = i ? s.p : s.q,
        angle = Math.atan2(s.q[1] - s.p[1], s.q[0] - s.p[0]) + (i ? 0 : Math.PI),
        len = Math.hypot(p[0] - other[0], p[1] - other[1]),
        back = Math.min(4, Math.max(0.4, len * 0.75));
      const stop = [p[0] - Math.cos(angle) * back, p[1] - Math.sin(angle) * back];
      const head = {
        ...light,
        light,
        p: stop,
        signalPoint: p,
        l: s.l,
        w: s.w,
        angle,
        group: ped ? 2 : approachGroup(angle, axis),
        back,
      };
      heads.push(head);
      stopByArc.set(s.nodes[1 - i] + ':' + e.id, head);
    }
  };
  const attach = (e, p) => {
    const t = e.tags || {};
    let connected = byNode.get(e.id) || [];
    if (!connected.length) {
      const hit = nearest(p, Number(t.layer) || 0);
      if (!hit || hit.distance > 3) return [];
      connected = [
        { s: hit.s, i: 0 },
        { s: hit.s, i: 1 },
      ];
    }
    return connected;
  };
  const pedSignals = [];
  for (const e of data.elements) {
    const t = e.tags || {};
    if (
      e.type === 'node' &&
      Number.isFinite(e.lat) &&
      Number.isFinite(e.lon) &&
      (t.highway === 'traffic_signals' || t.highway === 'crossing')
    ) {
      const p = project(e);
      const onRoad = byNode.has(e.id);
      // Semáforos em ruas da divisa ficam poucos metros fora do distrito: valem se o nó é da rua.
      if (!inside(...p) && !(onRoad && t.highway === 'traffic_signals')) continue;
      let connected = byNode.get(e.id) || [];
      if (t.highway === 'traffic_signals') {
        addLight(e, p, attach(e, p), false);
        if (t.crossing === 'traffic_signals' || t['crossing:signals'] === 'yes') {
          const hit = connected[0]?.s;
          if (hit) addCross(p, hit, Math.atan2(hit.q[1] - hit.p[1], hit.q[0] - hit.p[0]));
        }
      } else if (!['unmarked', 'no'].includes(t.crossing) && t['crossing:markings'] !== 'no') {
        const s = connected.find((o) => o.s.l === (Number(t.layer) || 0))?.s || connected[0]?.s;
        const hit = s ? { s, ...projection(...p, s) } : nearest(p, Number(t.layer) || 0);
        if (hit) addCross(hit.p, hit.s, hit.angle);
        if (t.crossing === 'traffic_signals' || t['crossing:signals'] === 'yes')
          pedSignals.push({ e, p });
      }
    } else if (
      e.type === 'way' &&
      t.highway === 'footway' &&
      t.footway === 'crossing' &&
      Array.isArray(e.geometry) &&
      e.geometry.length > 1 &&
      !['unmarked', 'no'].includes(t.crossing) &&
      t['crossing:markings'] !== 'no'
    ) {
      const ps = e.geometry.map(project),
        a = ps[0],
        b = ps.at(-1),
        len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 2 || len > 35) continue;
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2,
        hit = nearest(mid, Number(t.layer) || 0, angle);
      if (hit && Math.abs(Math.cos(hit.angle - angle)) > 0.65) addCross(hit.p, hit.s, hit.angle);
    }
  }
  // Travessia com semáforo longe de cruzamento semaforizado: semáforo de pedestre. Perto de um
  // cruzamento ela faz parte dele (o foco de pedestres segue o ciclo do cruzamento).
  const junctionLights = [...lights.values()];
  for (const { e, p } of pedSignals) {
    if (junctionLights.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 30)) continue;
    if ([...lights.values()].some((o) => o.ped && Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 12))
      continue;
    addLight(e, p, attach(e, p), true);
  }
  syncJunctions([...lights.values()], heads);
  for (const h of heads) assignStopLine(h, crossings);
  return { lights, crossings, heads, stopByArc };
}

/**
 * O OSM marca um nó por aproximação; num cruzamento real os focos são coordenados. Junta
 * semáforos a menos de 40 m (mesmo nível) num grupo com o mesmo ciclo e o mesmo eixo, para
 * vias perpendiculares nunca ficarem verdes juntas.
 */
export function syncJunctions(list, heads = [], radius = 40) {
  const groups = [];
  for (const o of list) {
    if (o.ped) continue;
    const g = groups.find((g) =>
      g.some((q) => q.l === o.l && Math.hypot(q.p[0] - o.p[0], q.p[1] - o.p[1]) < radius),
    );
    if (g) g.push(o);
    else groups.push([o]);
  }
  for (const g of groups) {
    const lead = g.reduce((a, b) => (Number(a.id) < Number(b.id) ? a : b));
    for (const o of g) {
      o.offset = lead.offset;
      o.axis = lead.axis;
      o.junction = g.length;
    }
  }
  for (const h of heads) {
    if (!h.light || h.light.ped) continue;
    h.offset = h.light.offset;
    h.axis = h.light.axis;
    h.group = approachGroup(h.angle, h.axis);
  }
  return groups;
}
export function assignStopLine(h, crossings) {
  const p = h.signalPoint || h.p,
    ux = Math.cos(h.angle),
    uy = Math.sin(h.angle);
  let best = null;
  for (const c of crossings) {
    if (c.l !== h.l || Math.abs(Math.cos(c.angle - h.angle)) < 0.8) continue;
    const dx = c.p[0] - p[0],
      dy = c.p[1] - p[1],
      along = dx * ux + dy * uy,
      side = Math.abs(-dx * uy + dy * ux);
    if (along < -25 || along > 2 || side > Math.min(2.5, h.w * 0.35)) continue;
    if (!best || along > best.along) best = { along, c };
  }
  const offset = best ? Math.max(h.back, best.along * -1 + 1.5 + 0.8) : h.back + 1.5;
  h.stopLine = [p[0] - ux * offset, p[1] - uy * offset];
  h.stopBack = offset;
  h.crosswalk = best?.c || null;
  return h;
}
export function signalClearance(vehicle, h, length) {
  const a = vehicle.r?.angle ?? vehicle.a ?? 0,
    ux = Math.cos(h.angle),
    uy = Math.sin(h.angle),
    p = h.stopLine || h.p,
    dx = p[0] - vehicle.x,
    dy = p[1] - vehicle.y,
    front = dx * ux + dy * uy,
    side = Math.abs(-dx * uy + dy * ux);
  if (
    vehicle.l !== h.l ||
    Math.cos(a - h.angle) < 0.8 ||
    front < 0 ||
    front > 40 ||
    side > h.w / 2 + 0.7
  )
    return Infinity;
  return Math.max(0, front - length / 2);
}
export function redSignalClearance(vehicle, heads, time, length) {
  let gap = Infinity;
  for (const h of heads)
    if (phase(h.group, time, h.offset) !== 'green')
      gap = Math.min(gap, signalClearance(vehicle, h, length));
  return gap;
}
