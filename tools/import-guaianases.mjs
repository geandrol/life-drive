import {mkdir,writeFile} from 'node:fs/promises';
const endpoints=process.env.OVERPASS_URL?[process.env.OVERPASS_URL]:['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
async function query(q){const errors=[];for(const endpoint of endpoints){try{console.log('Consultando',endpoint);const r=await fetch(endpoint+'?'+new URLSearchParams({data:q}),{headers:{Accept:'application/json','User-Agent':'LifeDrive-map-import (github.com/geandrol/life-drive)'},signal:AbortSignal.timeout(300000)});if(!r.ok)throw Error('HTTP '+r.status+' '+(await r.text()).slice(0,200));const data=await r.json();if(data.remark)throw Error(data.remark);if(!Array.isArray(data.elements)||!data.elements.length)throw Error('Consulta vazia');return data;}catch(e){errors.push(endpoint+': '+e.message);console.warn(errors.at(-1));}}throw Error(errors.join('\n'));}
const boundary=await query('[out:json][timeout:90];rel["boundary"="administrative"]["name"="Guaianases"](-23.65,-46.50,-23.45,-46.30);out geom;');
const candidates=boundary.elements.filter(e=>e.type==='relation'&&e.tags?.name==='Guaianases'&&e.tags?.boundary==='administrative');
const districts=candidates.filter(e=>e.tags?.admin_level==='9'||e.tags?.admin_level==='10');
const rel=districts.length===1?districts[0]:candidates.length===1?candidates[0]:null;
if(!rel)throw Error('Distrito ambíguo: '+JSON.stringify(candidates.map(e=>({id:e.id,tags:e.tags}))));
console.log('Relação candidata',rel.id,rel.tags);
const data=await query('[out:json][timeout:240];rel('+rel.id+');map_to_area->.a;(way(area.a)[highway];way(area.a)[building];way(area.a)[railway];way(area.a)[leisure];way(area.a)[waterway];nwr(area.a)[amenity];nwr(area.a)[shop];node(area.a)[highway=traffic_signals];node(area.a)[highway=crossing];nwr(area.a)[railway~"^(station|halt)$"];nwr(area.a)[public_transport=station][train=yes];);out geom;');
const roads=data.elements.filter(e=>e.type==='way'&&e.tags?.highway).length;
const buildings=data.elements.filter(e=>e.type==='way'&&e.tags?.building).length;
if(!roads||!buildings)throw Error('Mapa incompleto');
await mkdir('public/maps',{recursive:true});
await writeFile('public/maps/guaianases.json',JSON.stringify(data));
await writeFile('public/maps/boundary-osm.json',JSON.stringify({...boundary,elements:[rel]}));
console.log({roads,buildings,elements:data.elements.length});
