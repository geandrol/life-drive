// @ts-check
// Formato compacto do mapa (life-drive-map v1).
//
// O mapa original vem no formato do Overpass, muito verboso: cada ponto é um
// objeto {"lat":…,"lon":…}, cada via traz uma caixa `bounds` e a lista de IDs
// de nós. Aqui as vias viram arrays curtos:
//
//   [idDelta, tagIndex, coords, nodes]
//
// - idDelta: diferença para o ID da via anterior;
// - tagIndex: posição na tabela `tags` (conjuntos de tags deduplicados) ou -1;
// - coords: lat/lon como inteiros (× 1e7, a precisão do OSM), em deltas — o
//   primeiro ponto em relação ao primeiro ponto da via anterior, os demais em
//   relação ao ponto anterior;
// - nodes: IDs de nós em deltas, ou 0 quando omitidos.
//
// O que é descartado (o jogo não usa): `bounds` de qualquer elemento e a lista
// de nós de construções. Nós e relações (poucos) ficam como estão.
// As coordenadas voltam exatamente iguais às originais.

export const MAP_FORMAT = 'life-drive-map';
export const MAP_FORMAT_VERSION = 1;
const SCALE = 1e7;

/** @param {any} e */
const keepsNodes = (e) => !(e.tags && e.tags.building);

/**
 * Remove o que o formato compacto descarta, para comparar com o resultado de decodeMap.
 * @param {any} data mapa no formato Overpass
 */
export function stripUnused(data) {
  return {
    ...data,
    elements: data.elements.map((/** @type {any} */ e) => {
      const { bounds, ...rest } = e;
      if (rest.type === 'way' && !keepsNodes(rest)) delete rest.nodes;
      return rest;
    }),
  };
}

/** @param {any} e */
const compactWay = (e) => {
  const keys = Object.keys(e);
  return (
    e.type === 'way' &&
    keys.every((k) => ['type', 'id', 'tags', 'geometry', 'nodes', 'bounds'].includes(k)) &&
    Number.isSafeInteger(e.id) &&
    (e.geometry === undefined ||
      (Array.isArray(e.geometry) &&
        e.geometry.every(
          (/** @type {any} */ p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon),
        ))) &&
    (e.nodes === undefined || (Array.isArray(e.nodes) && e.nodes.every(Number.isSafeInteger)))
  );
};

/**
 * Converte um mapa no formato Overpass para o formato compacto.
 * @param {any} data
 */
export function encodeMap(data) {
  const { elements, ...meta } = data;
  /** @type {any[]} */
  const tags = [];
  const tagIndex = new Map();
  /** @type {any[]} */
  const out = [];
  let lastId = 0,
    lastLat = 0,
    lastLon = 0;
  for (const e of elements) {
    if (!compactWay(e)) {
      const { bounds, ...rest } = e;
      out.push(rest);
      continue;
    }
    let t = -1;
    if (e.tags) {
      const key = JSON.stringify(e.tags);
      t = tagIndex.get(key);
      if (t === undefined) {
        t = tags.length;
        tags.push(e.tags);
        tagIndex.set(key, t);
      }
    }
    let coords = null;
    if (e.geometry) {
      coords = [];
      let pLat = lastLat,
        pLon = lastLon;
      e.geometry.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
        const lat = Math.round(p.lat * SCALE),
          lon = Math.round(p.lon * SCALE);
        coords.push(lat - pLat, lon - pLon);
        pLat = lat;
        pLon = lon;
        if (i === 0) {
          lastLat = lat;
          lastLon = lon;
        }
      });
    }
    let nodes = 0;
    if (e.nodes && keepsNodes(e)) {
      let prev = 0;
      nodes = e.nodes.map((/** @type {number} */ n) => {
        const d = n - prev;
        prev = n;
        return d;
      });
    }
    out.push([e.id - lastId, t, coords, nodes]);
    lastId = e.id;
  }
  return { format: MAP_FORMAT, version: MAP_FORMAT_VERSION, meta, tags, elements: out };
}

/**
 * Converte o formato compacto de volta para a estrutura do Overpass usada pelo jogo.
 * Aceita também um mapa já no formato Overpass (devolvido sem alterações).
 * @param {any} compact
 */
export function decodeMap(compact) {
  if (!compact || compact.format !== MAP_FORMAT) {
    if (compact && Array.isArray(compact.elements)) return compact;
    throw Error('Formato de mapa desconhecido');
  }
  if (compact.version !== MAP_FORMAT_VERSION)
    throw Error('Versão de mapa não suportada: ' + compact.version);
  const { tags } = compact;
  /** @type {any[]} */
  const elements = new Array(compact.elements.length);
  let lastId = 0,
    lastLat = 0,
    lastLon = 0;
  compact.elements.forEach((/** @type {any} */ c, /** @type {number} */ k) => {
    if (!Array.isArray(c)) {
      elements[k] = c;
      return;
    }
    const [idDelta, t, coords, nodes] = c;
    const id = lastId + idDelta;
    lastId = id;
    /** @type {any} */
    const e = { type: 'way', id };
    if (t >= 0) e.tags = { ...tags[t] };
    if (coords) {
      const geometry = new Array(coords.length / 2);
      let lat = lastLat,
        lon = lastLon;
      for (let i = 0; i < coords.length; i += 2) {
        lat += coords[i];
        lon += coords[i + 1];
        geometry[i / 2] = { lat: lat / SCALE, lon: lon / SCALE };
        if (i === 0) {
          lastLat = lat;
          lastLon = lon;
        }
      }
      e.geometry = geometry;
    }
    if (nodes) {
      let n = 0;
      e.nodes = nodes.map((/** @type {number} */ d) => (n += d));
    }
    elements[k] = e;
  });
  return { ...compact.meta, elements };
}
