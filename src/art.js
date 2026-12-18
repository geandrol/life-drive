// @ts-check
// Small deterministic repeating textures, in world metres. No external assets.
export function makeTextures(ctx) {
  const tile = (base, seed, draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d');
    let n = seed;
    const rnd = () => ((n = (Math.imul(1664525, n) + 1013904223) | 0) >>> 0) / 4294967296;
    g.fillStyle = base;
    g.fillRect(0, 0, 96, 96);
    draw(g, rnd);
    const p = ctx.createPattern(c, 'repeat');
    p.setTransform(new DOMMatrix().scale(1 / 12));
    return p;
  };
  const grain = (g, r, n = 1300) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() > 0.5 ? '#ffffff13' : '#00000016';
      g.fillRect(r() * 96, r() * 96, 1 + r() * 3, 1 + r() * 2);
    }
  };
  const roof = (base, seed, type) =>
    tile(base, seed, (g, r) => {
      grain(g, r);
      g.strokeStyle = '#00000030';
      g.lineWidth = 1;
      for (let y = 0; y < 96; y += type === 'clay' ? 12 : 8) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(96, y);
        g.stroke();
        if (type === 'clay')
          for (let x = y % 24 ? 6 : 0; x < 96; x += 12) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x, y + 12);
            g.stroke();
          }
      }
    });
  const asphalt = (base, seed) =>
    tile(base, seed, (g, r) => {
      grain(g, r, 1700);
      for (let i = 0; i < 7; i++) {
        const x = r() * 96,
          y = r() * 96;
        g.fillStyle = '#c9c5b415';
        g.fillRect(x, y, 1.2, 1.2);
      }
    });
  const sidewalk = tile('#bdb8a8', 51, (g, r) => {
    grain(g, r, 1100);
    g.strokeStyle = '#77776f77';
    g.lineWidth = 0.7;
    for (let y = 0; y < 96; y += 16) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(96, y);
      g.stroke();
      for (let x = y % 32 ? 8 : 0; x < 96; x += 16) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 16);
        g.stroke();
      }
    }
  });
  return {
    roadAsphaltLight: asphalt('#4d5151', 52),
    roadAsphaltDark: asphalt('#414648', 53),
    roadSidewalk: sidewalk,
    roadEarth: tile('#92826a', 54, (g, r) => grain(g, r, 1700)),
    roadPavers: tile('#85837a', 55, (g, r) => {
      grain(g, r, 1100);
      g.strokeStyle = '#474b4955';
      for (let i = 0; i < 96; i += 8) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 96);
        g.moveTo(0, i);
        g.lineTo(96, i);
        g.stroke();
      }
    }),
    roadCement: tile('#a3a196', 56, (g, r) => grain(g, r, 1100)),
    grass: tile('#758759', 1, (g, r) => grain(g, r, 2200)),
    park: tile('#527845', 2, (g, r) => grain(g, r, 1800)),
    asphalt: tile('#45494a', 3, (g, r) => {
      grain(g, r, 1800);
      g.strokeStyle = '#30363855';
      g.beginPath();
      g.moveTo(12, 0);
      g.lineTo(18, 28);
      g.lineTo(9, 54);
      g.stroke();
    }),
    walk: tile('#b6b1a3', 4, (g, r) => {
      grain(g, r);
      g.strokeStyle = '#817e7355';
      for (let i = 0; i < 96; i += 24) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 96);
        g.moveTo(0, i);
        g.lineTo(96, i);
        g.stroke();
      }
    }),
    concrete: roof('#9c9b91', 5, 'flat'),
    clay: roof('#aa654a', 6, 'clay'),
    metal: roof('#84949a', 7, 'metal'),
    commercial: roof('#75848b', 8, 'metal'),
    ballast: tile('#736b5b', 9, (g, r) => grain(g, r, 2200)),
  };
}
export function roofType(t, seed) {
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
    let p;
    if (Number.isFinite(e.lat) && Number.isFinite(e.lon)) p = project(e);
    else if (e.geometry?.length) {
      const ps = e.geometry
        .filter((q) => q && Number.isFinite(q.lat) && Number.isFinite(q.lon))
        .map(project);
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
      name: t.name || t.brand || kind[1],
      brand: t.brand || null,
      named: !!(t.name || t.brand),
    });
  }
  return out;
}
