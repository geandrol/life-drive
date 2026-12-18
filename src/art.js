// @ts-check
// Small deterministic repeating textures, in world metres. No external assets.
import { placeSubtype } from './storefront.js';
// Texturas em src/textures.js (alta resolução, sem emenda na repetição).
export { makeTextures } from './textures.js';
/**
 * Cobertura aberta (bombas de posto, garagem coberta): telhado sobre pilares, sem paredes.
 * Carros e pessoas passam por baixo.
 * @param {Record<string, string>} t
 */
export function isCanopy(t) {
  return (
    t.building === 'roof' ||
    t.building === 'carport' ||
    (t.amenity === 'fuel' && !!t.building && !t.shop && t.building !== 'retail')
  );
}
export function roofType(t, seed) {
  if (isCanopy(t)) return 'metal';
  const m = t['roof:material'] || '';
  if (/tile/.test(m)) return 'clay';
  if (/metal|tin|eternit/.test(m)) return 'metal';
  if (/concrete/.test(m) || t['roof:shape'] === 'flat') return 'concrete';
  if (['commercial', 'retail', 'industrial', 'warehouse', 'supermarket'].includes(t.building))
    return 'commercial';
  return ['clay', 'clay', 'metal', 'concrete'][Math.abs(seed) % 4];
}
export function placeType(t) {
  if (t.amenity === 'fuel') return ['fuel', 'Posto', '#eab34a', 'P'];
  if (['supermarket', 'wholesale'].includes(t.shop))
    return ['market', 'Supermercado', '#7cb76b', 'M'];
  if (t.amenity === 'pharmacy' || t.shop === 'chemist')
    return ['pharmacy', 'Farmácia', '#db776e', '+'];
  if (t.amenity === 'place_of_worship') return ['church', 'Templo / igreja', '#d9c294', 'C'];
  if (['school', 'college', 'kindergarten', 'university'].includes(t.amenity))
    return ['school', 'Escola', '#e6c564', 'E'];
  if (['hospital', 'clinic', 'doctors'].includes(t.amenity) || t.healthcare)
    return ['health', 'Saúde', '#e98989', '+'];
  if (t.shop === 'car_repair' || t.amenity === 'car_repair' || t.craft === 'mechanic')
    return ['repair', 'Oficina', '#9bb2bc', 'O'];
  if (['restaurant', 'fast_food', 'cafe', 'bar'].includes(t.amenity))
    return ['food', 'Alimentação', '#e5a16a', 'R'];
  if (['bank', 'atm'].includes(t.amenity)) return ['bank', 'Banco', '#87afd8', 'B'];
  if (t.railway === 'station' || t.public_transport === 'station')
    return ['station', 'Estação', '#9ab3dc', 'T'];
  if (t.amenity === 'parking') return ['parking', 'Estacionamento', '#a5b8c5', 'P'];
  if (
    t.shop ||
    t.craft ||
    t.office ||
    t.tourism ||
    [
      'community_centre',
      'library',
      'police',
      'fire_station',
      'post_office',
      'townhall',
      'social_facility',
    ].includes(t.amenity)
  )
    return ['shop', 'Comércio', '#91c0a1', 'L'];
  return null;
}
export function collectPlaces(data, project, inside) {
  const out = [],
    seen = new Set();
  for (const e of data.elements) {
    const t = e.tags || {},
      kind = placeType(t);
    if (!kind) continue;
    let p,
      shape = null;
    if (Number.isFinite(e.lat) && Number.isFinite(e.lon)) p = project(e);
    else if (e.geometry?.length) {
      const ps = e.geometry
        .filter((q) => q && Number.isFinite(q.lat) && Number.isFinite(q.lon))
        .map(project);
      // área real do local (polígono fechado do mapa), usada por exemplo no pátio do posto
      if (ps.length > 3 && Math.hypot(ps[0][0] - ps.at(-1)[0], ps[0][1] - ps.at(-1)[1]) < 0.5)
        shape = ps;
      if (ps.length)
        p = [
          ps.reduce((s, q) => s + q[0], 0) / ps.length,
          ps.reduce((s, q) => s + q[1], 0) / ps.length,
        ];
    } else if (e.center) p = project(e.center);
    if (!p || !p.every(Number.isFinite) || !inside(...p)) continue;
    const k =
      kind[0] +
      ':' +
      (t.name || t.brand || '') +
      ':' +
      Math.round(p[0] / 12) +
      ':' +
      Math.round(p[1] / 12);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({
      p,
      kind,
      sub: placeSubtype(t, t.name || ''),
      shape,
      name: t.name || t.brand || kind[1],
      brand: t.brand || null,
      named: !!(t.name || t.brand),
    });
  }
  return out;
}
