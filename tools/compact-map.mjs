// Converte o mapa entre o formato Overpass (verboso) e o formato compacto do jogo.
//
//   node tools/compact-map.mjs                 # public/maps/guaianases.json -> guaianases.map.json
//   node tools/compact-map.mjs --expand        # guaianases.map.json -> guaianases.json (para importadores)
//   node tools/compact-map.mjs ENTRADA SAÍDA   # caminhos explícitos
//
// A compactação sempre confere a ida e volta antes de gravar e falha se algo divergir.
import { readFile, writeFile, rm } from 'node:fs/promises';
import { deepStrictEqual } from 'node:assert/strict';
import { encodeMap, decodeMap, stripUnused } from '../src/map-format.js';

const args = process.argv.slice(2);
const expand = args.includes('--expand');
const keepSource = args.includes('--keep-source');
const [input, output] = args.filter((a) => !a.startsWith('--'));
const VERBOSE = 'public/maps/guaianases.json';
const COMPACT = 'public/maps/guaianases.map.json';

const mb = (n) => (n / 1e6).toFixed(1) + ' MB';

if (expand) {
  const from = input || COMPACT,
    to = output || VERBOSE;
  const data = decodeMap(JSON.parse(await readFile(from, 'utf8')));
  await writeFile(to, JSON.stringify(data));
  console.log(`Expandido ${from} -> ${to} (${data.elements.length} elementos)`);
} else {
  const from = input || VERBOSE,
    to = output || COMPACT;
  const raw = await readFile(from, 'utf8');
  const data = JSON.parse(raw);
  const compact = encodeMap(data);
  const text = JSON.stringify(compact);
  deepStrictEqual(decodeMap(JSON.parse(text)), stripUnused(data));
  await writeFile(to, text);
  console.log(
    `Compactado ${from} (${mb(raw.length)}) -> ${to} (${mb(text.length)}), ` +
      `${data.elements.length} elementos, ida e volta conferida`,
  );
  if (!input && !keepSource) await rm(from);
}
