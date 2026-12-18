// @ts-check
// Identidade visual de cada tipo de estabelecimento: letreiro, toldo na fachada da porta,
// marcas no telhado e mesinhas na calçada. Tudo genérico por tipo — o nome vem do OSM,
// mas nada imita logotipos de marcas reais (ver docs/BRANDS.md).

/**
 * @typedef {object} StoreStyle
 * @property {string} label nome do tipo, para locais sem nome
 * @property {string} bg cor de fundo do letreiro
 * @property {string} fg cor do texto e símbolo do letreiro
 * @property {string} symbol símbolo do letreiro (urban.js)
 * @property {string[] | 'glass' | null} awning cores do toldo listrado, vidro, ou nenhum
 * @property {string | null} [roof] marca no telhado
 * @property {boolean} [tables] mesinhas na calçada
 * @property {string} [interior] layout de interior (establishment-art.js)
 */

/** @type {Record<string, StoreStyle>} */
export const STORE_STYLES = {
  // tipos principais
  pharmacy: {
    label: 'Farmácia',
    bg: '#1f7a52',
    fg: '#fff',
    symbol: 'plus',
    awning: ['#1f7a52', '#f4f7f2'],
    roof: 'ac',
    interior: 'pharmacy',
  },
  market: {
    label: 'Supermercado',
    bg: '#21734b',
    fg: '#fff3c2',
    symbol: 'basket',
    awning: ['#c33d2d', '#f3e7cf'],
    roof: 'market',
    interior: 'market',
  },
  fuel: {
    label: 'Posto',
    bg: '#e5b23b',
    fg: '#263c43',
    symbol: 'drop',
    awning: null,
    interior: 'fuel',
  },
  bank: {
    label: 'Banco',
    bg: '#24407a',
    fg: '#fff',
    symbol: 'coin',
    awning: 'glass',
    roof: 'ac',
    interior: 'bank',
  },
  church: {
    label: 'Igreja',
    bg: '#645746',
    fg: '#f8e4b0',
    symbol: 'cross',
    awning: null,
    roof: 'cross',
    interior: 'church',
  },
  school: {
    label: 'Escola',
    bg: '#275d79',
    fg: '#fff3bd',
    symbol: 'book',
    awning: null,
    roof: 'school',
    interior: 'school',
  },
  health: {
    label: 'Saúde',
    bg: '#ffffff',
    fg: '#c8312f',
    symbol: 'plus',
    awning: 'glass',
    roof: 'redcross',
    interior: 'health',
  },
  food: {
    label: 'Lanchonete',
    bg: '#b4492f',
    fg: '#fff0bd',
    symbol: 'burger',
    awning: ['#d86a1f', '#fff2d6'],
    tables: true,
    interior: 'food',
  },
  repair: {
    label: 'Oficina',
    bg: '#35485e',
    fg: '#f7c66c',
    symbol: 'tool',
    awning: null,
    roof: null,
    interior: 'repair',
  },
  station: { label: 'Estação', bg: '#38506d', fg: '#fff', symbol: 'train', awning: null },
  parking: { label: 'Estacionamento', bg: '#455767', fg: '#fff', symbol: 'P', awning: null },
  shop: {
    label: 'Comércio',
    bg: '#714a85',
    fg: '#fff',
    symbol: 'bag',
    awning: ['#7a4a8c', '#f4eee6'],
    interior: 'shop',
  },
  house: {
    label: 'Casa',
    bg: '#5b6b5f',
    fg: '#fff',
    symbol: 'bag',
    awning: null,
    interior: 'house',
  },
  // subtipos (tags do OSM ou nome)
  bakery: {
    label: 'Padaria',
    bg: '#7a4a1f',
    fg: '#ffe6b0',
    symbol: 'bread',
    awning: ['#8a5a2b', '#f3d9a0'],
    tables: true,
    interior: 'bakery',
  },
  butcher: {
    label: 'Açougue',
    bg: '#8f1d24',
    fg: '#fff',
    symbol: 'meat',
    awning: ['#a8202a', '#ffffff'],
    interior: 'butcher',
  },
  hardware: {
    label: 'Material de construção',
    bg: '#e0a11b',
    fg: '#1f2a30',
    symbol: 'brick',
    awning: ['#e0a11b', '#2c3a44'],
    interior: 'hardware',
  },
  department_store: {
    label: 'Loja de departamentos',
    bg: '#2c6fa8',
    fg: '#fff',
    symbol: 'shirt',
    awning: ['#2c6fa8', '#ffffff'],
    interior: 'clothes',
  },
  clothes: {
    label: 'Loja de roupas',
    bg: '#b03a6b',
    fg: '#fff',
    symbol: 'shirt',
    awning: ['#b03a6b', '#fbe9f0'],
    interior: 'clothes',
  },
  convenience: {
    label: 'Mercadinho',
    bg: '#2f7d32',
    fg: '#fff',
    symbol: 'basket',
    awning: ['#2f7d32', '#fff6d8'],
    interior: 'market',
  },
  police: {
    label: 'Polícia',
    bg: '#1d3557',
    fg: '#fff',
    symbol: 'shield',
    awning: null,
    roof: 'police',
    interior: 'office',
  },
  library: {
    label: 'Biblioteca',
    bg: '#5b3a7a',
    fg: '#fff',
    symbol: 'book',
    awning: null,
    interior: 'library',
  },
  furniture: {
    label: 'Móveis',
    bg: '#6d4c35',
    fg: '#fff',
    symbol: 'sofa',
    awning: ['#6d4c35', '#efe3d2'],
    interior: 'furniture',
  },
  community_centre: {
    label: 'Centro comunitário',
    bg: '#3e7a5a',
    fg: '#fff',
    symbol: 'people',
    awning: null,
    interior: 'office',
  },
  locksmith: {
    label: 'Chaveiro',
    bg: '#4a5560',
    fg: '#ffd257',
    symbol: 'key',
    awning: ['#4a5560', '#ffd257'],
    interior: 'shop',
  },
  optician: {
    label: 'Ótica',
    bg: '#1e5c8a',
    fg: '#fff',
    symbol: 'glasses',
    awning: 'glass',
    interior: 'shop',
  },
  car_parts: {
    label: 'Autopeças',
    bg: '#35485e',
    fg: '#f7c66c',
    symbol: 'tool',
    awning: ['#35485e', '#f7c66c'],
    interior: 'hardware',
  },
  beauty: {
    label: 'Salão de beleza',
    bg: '#c2557f',
    fg: '#fff',
    symbol: 'scissors',
    awning: ['#c2557f', '#fde8f0'],
    interior: 'salon',
  },
  hairdresser: {
    label: 'Cabeleireiro',
    bg: '#2f3640',
    fg: '#fff',
    symbol: 'scissors',
    awning: ['#c0392b', '#ffffff'],
    interior: 'salon',
  },
  post_office: {
    label: 'Correios',
    bg: '#f2c230',
    fg: '#1d3f8a',
    symbol: 'mail',
    awning: null,
    interior: 'office',
  },
  gas: {
    label: 'Gás de cozinha',
    bg: '#e46b1c',
    fg: '#fff',
    symbol: 'drop',
    awning: null,
    interior: 'shop',
  },
  bar: {
    label: 'Bar',
    bg: '#3b2a22',
    fg: '#ffcf6e',
    symbol: 'cup',
    awning: ['#7b2e1f', '#f6e1b9'],
    tables: true,
    interior: 'bar',
  },
  restaurant: {
    label: 'Restaurante',
    bg: '#8c2f24',
    fg: '#fff3d6',
    symbol: 'burger',
    awning: ['#8c2f24', '#fff3d6'],
    tables: true,
    interior: 'food',
  },
  cafe: {
    label: 'Café',
    bg: '#5a3b2a',
    fg: '#f6e1b9',
    symbol: 'cup',
    awning: ['#5a3b2a', '#f6e1b9'],
    tables: true,
    interior: 'bakery',
  },
  pizza: {
    label: 'Pizzaria',
    bg: '#2e7d32',
    fg: '#fff',
    symbol: 'burger',
    awning: ['#2e7d32', '#ffffff'],
    tables: true,
    interior: 'food',
  },
  hospital: {
    label: 'Hospital',
    bg: '#ffffff',
    fg: '#c8312f',
    symbol: 'plus',
    awning: 'glass',
    roof: 'helipad',
    interior: 'health',
  },
  dentist: {
    label: 'Dentista',
    bg: '#ffffff',
    fg: '#2a7f9e',
    symbol: 'plus',
    awning: 'glass',
    interior: 'health',
  },
  kindergarten: {
    label: 'Creche',
    bg: '#e8833a',
    fg: '#fff',
    symbol: 'book',
    awning: null,
    roof: 'school',
    interior: 'school',
  },
  atm: {
    label: 'Caixa eletrônico',
    bg: '#24407a',
    fg: '#fff',
    symbol: 'coin',
    awning: 'glass',
    interior: 'bank',
  },
  wholesale: {
    label: 'Atacadista',
    bg: '#21734b',
    fg: '#fff3c2',
    symbol: 'basket',
    awning: null,
    roof: 'market',
    interior: 'market',
  },
};

// Subtipo pelo nome, quando o OSM não diz.
/** @type {[RegExp, string][]} */
const BY_NAME = [
  [/padaria|panifica/i, 'bakery'],
  [/a[çc]ougue|casa de carnes/i, 'butcher'],
  [/materia(l|is) de constru|home ?center|dep[óo]sito/i, 'hardware'],
  [/pizzaria/i, 'pizza'],
  [/lanchonete|pastelaria|hamburg/i, 'food'],
  [/\bbar\b|boteco|choperia/i, 'bar'],
  [/caf[ée]\b|cafeteria/i, 'cafe'],
  [/restaurante/i, 'restaurant'],
  [/sal[ãa]o|cabeleireir|barbearia/i, 'hairdresser'],
  [/est[ée]tica|beleza/i, 'beauty'],
  [/mercadinho|mercearia|minimercado/i, 'convenience'],
  [/m[óo]veis/i, 'furniture'],
  [/[óo]tica/i, 'optician'],
  [/chaveiro/i, 'locksmith'],
  [/autope[çc]as/i, 'car_parts'],
  [/roupas|moda|confec/i, 'clothes'],
  [/hospital/i, 'hospital'],
  [/odonto|dentist/i, 'dentist'],
];

/**
 * Subtipo de um local a partir das tags do OSM e do nome.
 * @param {Record<string, string>} t
 * @param {string} [name]
 */
export function placeSubtype(t, name = '') {
  const sub = rawSubtype(t, name);
  // O subtipo só existe quando acrescenta algo ao tipo principal (farmácia já é farmácia).
  return sub && !MAIN_KINDS.has(sub) ? sub : null;
}
const MAIN_KINDS = new Set([
  'pharmacy',
  'market',
  'fuel',
  'bank',
  'church',
  'school',
  'health',
  'repair',
  'food',
  'station',
  'parking',
  'shop',
  'house',
]);
/** @param {Record<string, string>} t @param {string} name */
function rawSubtype(t, name) {
  for (const v of [t.healthcare, t.shop, t.amenity, t.craft, t.office, t.leisure]) {
    if (!v) continue;
    if (v === 'hairdresser' || v === 'beauty') return v;
    if (v === 'fast_food' || v === 'food_court') return 'food';
    if (v === 'pub' || v === 'biergarten') return 'bar';
    if (v === 'clinic' || v === 'doctors') return 'health';
    if (v === 'kitchen' || v === 'houseware' || v === 'hobby') return null;
    if (STORE_STYLES[v]) return v;
  }
  for (const [re, sub] of BY_NAME) if (re.test(name)) return sub;
  return null;
}

/**
 * Estilo visual de um local (subtipo, se houver; senão o tipo principal).
 * @param {{kind: any[], sub?: string | null}} place
 * @returns {StoreStyle}
 */
export function storeStyle(place) {
  return (
    (place.sub && STORE_STYLES[place.sub]) || STORE_STYLES[place.kind?.[0]] || STORE_STYLES.shop
  );
}

/** Aresta do polígono mais próxima de um ponto. */
function nearestEdge(poly, pt) {
  let best = null;
  for (let i = 1; i < poly.length; i++) {
    const p = poly[i - 1],
      q = poly[i],
      dx = q[0] - p[0],
      dy = q[1] - p[1],
      len2 = dx * dx + dy * dy || 1,
      t = Math.max(0, Math.min(1, ((pt[0] - p[0]) * dx + (pt[1] - p[1]) * dy) / len2)),
      d = Math.hypot(pt[0] - p[0] - t * dx, pt[1] - p[1] - t * dy);
    if (!best || d < best.d) best = { p, q, d, len: Math.sqrt(len2) };
  }
  return best;
}

/** Horário de funcionamento por layout de interior: [abre, fecha] (fecha > 24 = madrugada). */
const HOURS = {
  bakery: [6, 21],
  bar: [17, 26],
  market: [7, 22],
  pharmacy: [7, 23],
  fuel: [0, 24],
  bank: [10, 16],
  school: [7, 18],
  church: [7, 20],
  health: [7, 19],
  food: [10, 23],
  salon: [9, 19],
  house: [0, 0],
};
/**
 * O estabelecimento está aberto nesta hora do jogo?
 * @param {StoreStyle} style
 * @param {number} hour 0–24
 */
export function isOpen(style, hour) {
  const [a, b] = HOURS[style.interior || ''] || [8, 20];
  return (hour >= a && hour < b) || (b > 24 && hour < b - 24);
}

/**
 * Geometria da fachada da porta: toldo e, se houver espaço até a rua, mesinhas e cadeiras.
 * Coordenadas do mundo; o toldo é desenhado elevado (câmera inclinada), as mesas no chão.
 * @param {{p: number[][]}} building
 * @param {{mid: number[], n: number[], angle: number, score?: number}} door
 * @param {StoreStyle} style
 */
export function frontGeometry(building, door, style) {
  const edge = nearestEdge(building.p, door.mid);
  if (!edge || !style.awning) return null;
  const width = Math.max(2.4, Math.min(edge.len * 0.8, 9)),
    depth = style.awning === 'glass' ? 0.5 : 1.15,
    ux = Math.cos(door.angle),
    uy = Math.sin(door.angle),
    [nx, ny] = door.n,
    at = (a, b) => [door.mid[0] + ux * a + nx * b, door.mid[1] + uy * a + ny * b];
  /** @type {{p: number[], seats: {p: number[], a: number}[]}[]} */
  const tables = [];
  if (style.tables && (door.score ?? 0) > 2.6) {
    const count = Math.min(3, Math.floor(width / 2.6));
    for (let i = 0; i < count; i++) {
      const tx = -((count - 1) * 2.6) / 2 + i * 2.6,
        ty = depth + 1.3;
      tables.push({
        p: at(tx, ty),
        seats: [
          [-0.55, 0],
          [0.55, 0],
          [0, -0.55],
          [0, 0.55],
        ].map(([a, b]) => ({
          p: at(tx + a, ty + b),
          a: Math.atan2(-(uy * a + ny * b), -(ux * a + nx * b)),
        })),
      });
    }
  }
  return { width, depth, ux, uy, nx, ny, mid: door.mid, tables };
}

/**
 * Toldo sobre a calçada, na parede da porta.
 * @param {CanvasRenderingContext2D} g
 * @param {ReturnType<typeof frontGeometry>} f
 * @param {StoreStyle} style
 * @param {number} zoom
 */
export function drawStorefront(g, f, style, zoom) {
  if (zoom < 2.5 || !f || !style.awning) return;
  const { width, depth, ux, uy, nx, ny, mid } = f;
  g.save();
  g.translate(mid[0], mid[1]);
  // eixo x ao longo da parede, eixo y para fora do prédio
  g.transform(ux, uy, nx, ny, 0, 0);
  g.fillStyle = 'rgba(20,25,24,0.28)';
  g.fillRect(-width / 2 + 0.15, 0.2, width, depth + 0.3);
  if (style.awning === 'glass') {
    g.fillStyle = '#2d3a40';
    g.fillRect(-width / 2, 0, width, depth);
    g.fillStyle = 'rgba(160,205,225,0.85)';
    g.fillRect(-width / 2 + 0.12, 0.08, width - 0.24, depth - 0.16);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillRect(-width / 2 + 0.3, 0.1, width * 0.25, 0.08);
  } else {
    const [a, b] = style.awning,
      stripe = 0.42,
      n = Math.ceil(width / stripe);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.fillRect(-width / 2 + i * stripe, 0, Math.min(stripe, width - i * stripe) + 0.01, depth);
    }
    const grad = g.createLinearGradient(0, 0, 0, depth);
    grad.addColorStop(0, 'rgba(0,0,0,0.25)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(255,255,255,0.12)');
    g.fillStyle = grad;
    g.fillRect(-width / 2, 0, width, depth);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.beginPath();
      g.arc(-width / 2 + i * stripe + stripe / 2, depth, stripe / 2, 0, Math.PI);
      g.fill();
    }
  }
  g.restore();
}

/**
 * Mesinhas com guarda-sol na calçada (no chão, sem a elevação do toldo).
 * @param {CanvasRenderingContext2D} g
 * @param {ReturnType<typeof frontGeometry>} f
 * @param {StoreStyle} style
 * @param {number} zoom
 * @param {number} [seed]
 * @param {boolean} [folded] guarda-sóis fechados (chuva ou fechado)
 */
export function drawOutdoorTables(g, f, style, zoom, seed = 0, folded = false) {
  if (!f || !f.tables.length || zoom < 4) return;
  const colors = Array.isArray(style.awning) ? style.awning : ['#d86a1f', '#fff2d6'];
  for (const t of f.tables) {
    const [tx, ty] = t.p;
    g.fillStyle = 'rgba(20,25,24,0.25)';
    g.beginPath();
    g.arc(tx + 0.2, ty + 0.25, folded ? 0.45 : 0.75, 0, Math.PI * 2);
    g.fill();
    for (const s of t.seats) {
      g.fillStyle = '#c9c4b8';
      g.fillRect(s.p[0] - 0.15, s.p[1] - 0.15, 0.3, 0.3);
    }
    if (folded) {
      g.fillStyle = '#e9e4d8';
      g.beginPath();
      g.arc(tx, ty, 0.38, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = colors[seed % 2];
      g.beginPath();
      g.arc(tx, ty, 0.12, 0, Math.PI * 2);
      g.fill();
      continue;
    }
    for (let k = 0; k < 8; k++) {
      g.fillStyle = colors[(k + seed) % 2];
      g.beginPath();
      g.moveTo(tx, ty);
      g.arc(tx, ty, 0.72, (k * Math.PI) / 4, ((k + 1) * Math.PI) / 4);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#333';
    g.beginPath();
    g.arc(tx, ty, 0.07, 0, Math.PI * 2);
    g.fill();
  }
}

/**
 * Marcas no telhado que identificam o tipo (cruz, cruz vermelha, heliponto, ar-condicionado).
 * Deve ser chamada com o telhado já posicionado (mesma transformação do preenchimento).
 * @param {CanvasRenderingContext2D} g
 * @param {{p: number[][], box: number[]}} b
 * @param {StoreStyle} style
 * @param {string} name
 * @param {number} zoom
 */
export function drawRoofMark(g, b, style, name, zoom) {
  if (!style.roof || zoom < 2.2) return;
  const [x0, y0, x1, y1] = b.box,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    size = Math.min(x1 - x0, y1 - y0);
  if (size < 4) return;
  g.save();
  g.beginPath();
  b.p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  g.closePath();
  g.clip();
  g.translate(cx, cy);
  const s = Math.min(size * 0.42, 7);
  switch (style.roof) {
    case 'cross': {
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(-s * 0.09 + 0.25, -s * 0.5 + 0.3, s * 0.18, s);
      g.fillStyle = '#f4ecd8';
      g.fillRect(-s * 0.09, -s * 0.5, s * 0.18, s);
      g.fillRect(-s * 0.32, -s * 0.24, s * 0.64, s * 0.17);
      break;
    }
    case 'redcross':
    case 'helipad': {
      g.fillStyle = '#f4f4f0';
      g.beginPath();
      g.arc(0, 0, s * 0.55, 0, Math.PI * 2);
      g.fill();
      if (style.roof === 'helipad') {
        g.strokeStyle = '#e1b12c';
        g.lineWidth = s * 0.05;
        g.stroke();
        g.fillStyle = '#c8312f';
        g.font = `900 ${s * 0.62}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('H', 0, s * 0.04);
      } else {
        g.fillStyle = '#c8312f';
        g.fillRect(-s * 0.11, -s * 0.36, s * 0.22, s * 0.72);
        g.fillRect(-s * 0.36, -s * 0.11, s * 0.72, s * 0.22);
      }
      break;
    }
    case 'police': {
      g.fillStyle = '#1d3557';
      g.fillRect(-s * 0.6, -s * 0.18, s * 1.2, s * 0.36);
      g.fillStyle = '#fff';
      g.font = `800 ${s * 0.24}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('POLÍCIA', 0, s * 0.01, s * 1.1);
      break;
    }
    case 'school': {
      g.fillStyle = 'rgba(255,243,189,0.9)';
      g.font = `800 ${Math.min(s * 0.34, 2.4)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('ESCOLA', 0, 0, size * 0.85);
      break;
    }
    case 'market':
    case 'ac': {
      // unidades de ar-condicionado e, no mercado, o nome pintado no telhado
      const units = style.roof === 'market' ? 6 : 2;
      for (let i = 0; i < units; i++) {
        const ux = (((i % 3) - 1) * size) / 4,
          uy = ((Math.floor(i / 3) - 0.5) * size) / 3 + (style.roof === 'ac' ? size / 5 : 0);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(ux - 0.55 + 0.2, uy - 0.45 + 0.25, 1.1, 0.9);
        g.fillStyle = '#cfd3d2';
        g.fillRect(ux - 0.55, uy - 0.45, 1.1, 0.9);
        g.strokeStyle = '#8b9392';
        g.lineWidth = 0.08;
        g.beginPath();
        g.arc(ux, uy, 0.3, 0, Math.PI * 2);
        g.stroke();
      }
      if (style.roof === 'market' && size > 14 && name) {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        g.font = `900 ${Math.min(size * 0.12, 4)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(name.toUpperCase(), 0, 0, size * 0.9);
      }
      break;
    }
  }
  g.restore();
}
