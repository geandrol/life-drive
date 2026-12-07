import {mkdir,writeFile} from 'node:fs/promises';
const endpoint=process.env.OVERPASS_URL||'https://overpass-api.de/api/interpreter';
async function query(q){const r=await fetch(endpoint,{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(300000)});if(!r.ok)throw Error('Overpass HTTP '+r.status);const data=await r.json();if(data.remark)throw Error(data.remark);if(!Array.isArray(data.elements)||!data.elements.length)throw Error('Consulta vazia');return data;}
const boundary=await query('[out:json][timeout:90];rel(3049443);out geom;');
const rel=boundary.elements.find(e=>e.type==='relation'&&e.id===3049443);
if(!rel||rel.tags?.name?.toLowerCase()!=='guaianases'||rel.tags?.boundary!=='administrative')throw Error('Relação não confirmada como distrito administrativo: '+JSON.stringify(rel?.tags));
const data=await query('[out:json][timeout:240];rel(3049443);map_to_area->.a;(way(area.a)[highway];way(area.a)[building];way(area.a)[railway];way(area.a)[leisure];way(area.a)[waterway];nwr(area.a)[amenity];nwr(area.a)[shop];node(area.a)[highway=traffic_signals];);out geom;');
const roads=data.elements.filter(e=>e.type==='way'&&e.tags?.highway).length;
const buildings=data.elements.filter(e=>e.type==='way'&&e.tags?.building).length;
if(!roads||!buildings)throw Error('Mapa incompleto');
await mkdir('public/maps',{recursive:true});
await writeFile('public/maps/guaianases.json',JSON.stringify(data));
await writeFile('public/maps/boundary-osm.json',JSON.stringify(boundary));
console.log({roads,buildings,elements:data.elements.length});
