import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { encodeMap, decodeMap } from '../src/map-format.js';
const endpoints = process.env.OVERPASS_URL
  ? [process.env.OVERPASS_URL]
  : [
      'https://overpass.private.coffee/api/interpreter',
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
    ];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function query(q, allowEmpty = false) {
  const errors = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    for (const endpoint of endpoints) {
      try {
        console.log('Consultando', endpoint, 'tentativa', attempt + 1);
        const r = await fetch(endpoint + '?' + new URLSearchParams({ data: q }), {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'LifeDrive-map-import (github.com/geandrol/life-drive)',
          },
          signal: AbortSignal.timeout(90000),
        });
        const body = await r.text();
        if (!r.ok) throw Error('HTTP ' + r.status + ' ' + body.slice(0, 180));
        let data;
        try {
          data = JSON.parse(body);
        } catch {
          throw Error('Resposta não JSON: ' + body.slice(0, 180));
        }
        if (data.remark) throw Error(data.remark);
        if (!Array.isArray(data.elements) || (!allowEmpty && !data.elements.length))
          throw Error('Consulta vazia');
        return data;
      } catch (e) {
        errors.push(endpoint + ': ' + e.message);
        console.warn(errors.at(-1));
        await sleep(4000);
      }
    }
    if (attempt < 3) await sleep(15000 * 2 ** attempt);
  }
  throw Error(errors.join('\n'));
}
const original = JSON.parse(await readFile('public/maps/boundary-osm.json', 'utf8'));
const rel = (original.districts || original.elements).find(
  (e) => e.id === 3049443 && e.tags?.name === 'Guaianases',
);
if (!rel) throw Error('Limite original de Guaianases ausente');
const extra = await query('[out:json][timeout:60];rel(3049504);out geom;');
const lajeado = extra.elements.find(
  (e) => e.id === 3049504 && e.tags?.name === 'Lajeado' && e.tags?.boundary === 'administrative',
);
if (!lajeado) throw Error('Limite de Lajeado não confirmado');
const outer = rel.members.filter((m) => m.role === 'outer' && m.geometry?.length > 1),
  other = lajeado.members.filter((m) => m.role === 'outer' && m.geometry?.length > 1),
  shared = new Set(outer.filter((m) => other.some((n) => n.ref === m.ref)).map((m) => m.ref));
if (!shared.has(228284873)) throw Error('Divisa comum Guaianases/Lajeado não confirmada');
const merged = {
  ...rel,
  tags: { ...rel.tags, name: 'Guaianases e Lajeado' },
  members: [...outer, ...other].filter((m) => !shared.has(m.ref)),
};
const boundary = {
  ...original,
  elements: [merged],
  districts: [rel, lajeado],
  coverage: ['Guaianases', 'Lajeado'],
};
const { makeBoundary } = await import('../src/boundary.js');
makeBoundary(boundary, (p) => [p.lon * 100000, p.lat * 100000]);
console.log('Distritos', rel.id, lajeado.id);
// Smaller independent queries reduce memory pressure; no partial map is published.
const categories = [
  'way(area.a)[highway];node(area.a)[highway=traffic_signals];node(area.a)[highway=crossing];',
  'way(area.a)[railway];way(area.a)[leisure];way(area.a)[landuse];way(area.a)[natural];way(area.a)[waterway];',
  'nwr(area.a)[amenity];nwr(area.a)[shop];nwr(area.a)[railway~"^(station|halt)$"];nwr(area.a)[public_transport=station][train=yes];',
];
const elements = new Map();
const add = (data) => {
  for (const e of data.elements) elements.set(e.type + ':' + e.id, e);
};
for (const category of categories) {
  add(
    await query(
      '[out:json][timeout:75];rel(3049504);map_to_area->.a;(' + category + ');out geom;',
      true,
    ),
  );
  await sleep(4000);
}
const points = other.flatMap((m) => m.geometry),
  south = Math.min(...points.map((p) => p.lat)),
  north = Math.max(...points.map((p) => p.lat)),
  west = Math.min(...points.map((p) => p.lon)),
  east = Math.max(...points.map((p) => p.lon));
const rows = Math.ceil((north - south) / 0.012),
  cols = Math.ceil((east - west) / 0.012);
for (let i = 0; i < rows; i++)
  for (let j = 0; j < cols; j++) {
    const box = [
      south + ((north - south) * i) / rows,
      west + ((east - west) * j) / cols,
      south + ((north - south) * (i + 1)) / rows,
      west + ((east - west) * (j + 1)) / cols,
    ].join(',');
    console.log('Construções setor', i + 1, j + 1, 'de', rows, cols);
    add(
      await query(
        '[out:json][timeout:75];rel(3049504);map_to_area->.a;way(area.a)(' +
          box +
          ')[building];out geom;',
        true,
      ),
    );
    await sleep(4000);
  }
const additional = { elements: [...elements.values()] };
const existing = decodeMap(JSON.parse(await readFile('public/maps/guaianases.map.json', 'utf8')));
const unique = new Map(existing.elements.map((e) => [e.type + ':' + e.id, e]));
for (const e of additional.elements) unique.set(e.type + ':' + e.id, e);
const data = { ...existing, elements: [...unique.values()], coverage: ['Guaianases', 'Lajeado'] };
if (
  additional.elements.filter((e) => e.type === 'way' && e.tags?.building).length < 100 ||
  additional.elements.filter((e) => e.type === 'way' && e.tags?.highway).length < 20
)
  throw Error('Dados de Lajeado insuficientes');
const roads = data.elements.filter((e) => e.type === 'way' && e.tags?.highway).length;
const buildings = data.elements.filter((e) => e.type === 'way' && e.tags?.building).length;
if (!roads || !buildings) throw Error('Mapa incompleto');
await mkdir('public/maps', { recursive: true });
await writeFile('public/maps/guaianases.map.json', JSON.stringify(encodeMap(data)));
await writeFile('public/maps/boundary-osm.json', JSON.stringify(boundary));
console.log({ roads, buildings, elements: data.elements.length });
