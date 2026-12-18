// @ts-check
import { planWalk, makeWalker } from './pedestrians.js';
export function collectStations(data, project, inside) {
  const out = [];
  for (const e of data.elements) {
    const t = e.tags || {};
    // Estações: railway=station/halt, public_transport=station com train=yes ou, quando o
    // mapa só tem o prédio (caso da CPTM Guaianases), building=train_station.
    if (
      !['station', 'halt'].includes(t.railway) &&
      !(t.public_transport === 'station' && t.train === 'yes') &&
      t.building !== 'train_station'
    )
      continue;
    let p;
    if (Number.isFinite(e.lat) && Number.isFinite(e.lon)) p = project(e);
    else if (e.center && Number.isFinite(e.center.lat) && Number.isFinite(e.center.lon))
      p = project(e.center);
    else if (e.geometry?.length) {
      const q = e.geometry
        .filter((v) => v && Number.isFinite(v.lat) && Number.isFinite(v.lon))
        .map(project);
      if (q.length)
        p = [
          q.reduce((s, v) => s + v[0], 0) / q.length,
          q.reduce((s, v) => s + v[1], 0) / q.length,
        ];
    }
    if (!p && e.members?.length) {
      const q = e.members
        .flatMap((m) => m.geometry || [])
        .filter((v) => v && Number.isFinite(v.lat) && Number.isFinite(v.lon))
        .map(project);
      if (q.length)
        p = [
          q.reduce((s, v) => s + v[0], 0) / q.length,
          q.reduce((s, v) => s + v[1], 0) / q.length,
        ];
    }
    if (!p || !inside(...p) || out.some((s) => Math.hypot(s.p[0] - p[0], s.p[1] - p[1]) < 70))
      continue;
    out.push({ id: 'rail:' + e.id, name: t.name || 'Estação', p });
  }
  return out;
}
export function exchangePassengers(
  vehicle,
  stop,
  future,
  state,
  graph,
  capacity = 40,
  rng = Math.random,
) {
  vehicle.passengers ??= [];
  let boarded = 0,
    alighted = 0;
  const leaving = vehicle.passengers.filter((p) => p.destination === stop.id);
  vehicle.passengers = vehicle.passengers.filter((p) => p.destination !== stop.id);
  for (const p of leaving) {
    alighted++;
    let n = null,
      best = 45;
    for (const e of graph.edges) {
      for (const v of [e.a, e.b]) {
        if (v.l !== 0) continue;
        const d = Math.hypot(v.p[0] - stop.p[0], v.p[1] - stop.p[1]);
        if (d < best) {
          best = d;
          n = v;
        }
      }
    }
    if (n) {
      const plan = planWalk(n, 100, 450, rng);
      if (plan.route.length && plan.total >= 65) state.people.push(makeWalker(plan.route));
    }
  }
  const destinations = future.filter((s) => s.id !== stop.id);
  for (const p of state.people) {
    if (
      p.stop !== stop.id ||
      p.onboard ||
      p.done ||
      !destinations.length ||
      vehicle.passengers.length >= capacity
    )
      continue;
    const destination = destinations[Math.floor(rng() * destinations.length)];
    p.onboard = true;
    p.done = true;
    vehicle.passengers.push({ destination: destination.id });
    boarded++;
  }
  return { boarded, alighted };
}
