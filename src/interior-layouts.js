// @ts-check
// Interiores por tipo de estabelecimento. Coordenadas locais da sala (interior-frame.js):
// x ao longo da parede da porta, y da porta (y pequeno) para o fundo (y grande).
// put(x, y, w, h, tipo) recusa peças fora do prédio, coladas em outras ou na frente da porta.

const FLOORS = {
  tile: '#e6e2d6',
  white: '#eef0ee',
  wood: '#b98b5f',
  concrete: '#a9aaa4',
  terracotta: '#c47a56',
  checker: '#ece9e1',
  stone: '#d8d0bf',
};

/**
 * @param {string} kind layout (storefront.js: style.interior)
 * @param {(x: number, y: number, w: number, h: number, t: string) => boolean} put
 * @param {{box: number[]}} frame
 * @param {number} variant
 */
export function layoutRoom(kind, put, frame, variant = 0) {
  const [x0, y0, x1, y1] = frame.box,
    W = x1 - x0,
    H = y1 - y0;
  /** @type {{x: number, y: number, w: number, h: number, type: string}[]} */
  const decor = [];
  let used = 0;
  const add = (x, y, w, h, t) => {
    const ok = put(x0 + x, y0 + y, w, h, t);
    if (ok) used += w * h;
    return ok;
  };
  // tenta posições alternativas até uma caber
  const first = (w, h, t, spots) => {
    for (const [x, y] of spots) if (add(x, y, w, h, t)) return true;
    return false;
  };
  const back = (w, h, t) =>
    first(w, h, t, [
      [(W - w) / 2, H - h - 0.8],
      [0.8, H - h - 0.8],
      [W - w - 0.8, H - h - 0.8],
      [(W - w) / 2, H - h - 2],
    ]);
  const front = (w, h, t, side = 1) =>
    first(
      w,
      h,
      t,
      side > 0
        ? [
            [W - w - 0.8, 1.2],
            [W - w - 0.8, 2.2],
            [0.8, 1.2],
          ]
        : [
            [0.8, 1.2],
            [0.8, 2.2],
            [W - w - 0.8, 1.2],
          ],
    );
  // fileira ao longo da largura
  const row = (y, w, h, t, gap = 0.9, max = 99) => {
    let n = 0;
    for (let x = 0.8; x + w < W - 0.7 && n < max; x += w + gap) if (add(x, y, w, h, t)) n++;
    return n;
  };
  // grade numa faixa de profundidade
  const grid = (w, h, dx, dy, t, yA, yB, xA = 0.9, xB = W - 0.9) => {
    for (let y = yA; y + h <= yB; y += dy)
      for (let x = xA; x + w <= xB; x += dx) add(x, y, w, h, t);
  };
  let floor = 'tile';
  switch (kind) {
    case 'market': {
      floor = 'white';
      add(0.8, 0.9, 1.8, 0.8, 'carts');
      row(2.1, 2.3, 1.1, 'checkout', 1, Math.max(1, Math.floor((W - 4) / 3.3)));
      row(H - 1.9, 3.4, 0.9, 'fridge', 0.8);
      for (let x = 1.4; x + 1.1 < W - 1; x += 3.1)
        add(x, 4.6, 1.1, Math.max(2, H - 4.6 - 3.4), 'gondola');
      first(2.2, 1.6, 'produce', [
        [W - 3.2, 4.6],
        [0.9, 4.6],
      ]);
      break;
    }
    case 'bakery': {
      floor = 'checker';
      const yc = Math.max(3, Math.min(H * 0.48, H - 4)),
        wc = Math.max(2, Math.min(W - 3, 7));
      first(wc, 1, 'bread-counter', [
        [(W - wc) / 2, yc],
        [0.9, yc],
        [(W - wc) / 2, yc + 1],
      ]);
      row(H - 2, 1.7, 1.1, 'oven', 1, 2);
      first(1.3, 0.6, 'bread-rack', [
        [W - 2.2, H - 1.9],
        [W - 2.2, yc + 2],
      ]);
      first(0.8, 3, 'coffee-bar', [
        [0.8, 1.4],
        [W - 1.6, 1.4],
      ]);
      grid(1.5, 1.5, 2.6, 2.5, 'cafe-table', 1.6, yc - 0.6, 2.3, W - 0.9);
      break;
    }
    case 'butcher': {
      floor = 'checker';
      const yc = Math.max(3, Math.min(H * 0.5, H - 3.5)),
        wc = Math.max(2, Math.min(W - 2.5, 6.5));
      first(wc, 1.1, 'meat-counter', [
        [(W - wc) / 2, yc],
        [0.9, yc],
      ]);
      back(2.2, 1.3, 'cold-room');
      row(H - 1.4, 0.8, 0.5, 'hooks', 0.9, 4);
      front(1.6, 0.8, 'checkout');
      break;
    }
    case 'hardware': {
      floor = 'concrete';
      front(3, 1, 'counter');
      for (let x = 1; x + 1 < W - 1; x += 2.9) add(x, 3.8, 1, Math.max(2, H - 3.8 - 3.2), 'rack');
      row(H - 2, 1.5, 1.2, 'pallet', 0.8, 4);
      break;
    }
    case 'clothes': {
      floor = 'wood';
      front(2.2, 0.9, 'checkout');
      row(H - 2, 1.3, 1.3, 'fitting', 0.8, 3);
      grid(2.6, 0.7, 3.4, 2.4, 'rack', 3, H - 2.6, 0.9, W * 0.6);
      grid(1.3, 1.3, 2.4, 2.4, 'round-rack', 3, H - 2.6, W * 0.62, W - 0.9);
      add(0.8, 1.2, 0.7, 0.7, 'mannequin');
      break;
    }
    case 'salon': {
      floor = 'white';
      for (let y = 2.6; y + 1 < H - 2.6; y += 1.8) add(1, y, 1, 1, 'salon-chair');
      row(H - 1.8, 1, 0.9, 'wash', 0.8, 3);
      front(2.4, 0.8, 'sofa', 1);
      first(1.6, 0.8, 'checkout', [
        [W - 2.4, 2.4],
        [W - 2.4, 3.4],
      ]);
      break;
    }
    case 'bar': {
      floor = 'wood';
      const wc = Math.max(2, Math.min(W - 2, 8));
      first(wc, 1.6, 'bar-counter', [
        [(W - wc) / 2, H - 2.4],
        [0.8, H - 2.4],
        [(W - wc) / 2, H - 3.4],
      ]);
      if (W > 6 && H > 8)
        first(2.7, 1.5, 'pool', [
          [(W - 2.7) / 2, H * 0.45],
          [1.2, H * 0.45],
        ]);
      grid(1.3, 1.3, 2.4, 2.3, 'bar-table', 1.6, H - 3.6);
      break;
    }
    case 'food': {
      floor = 'terracotta';
      const wk = Math.max(2, Math.min(W - 2, 8));
      first(wk, 1.1, 'kitchen-line', [
        [(W - wk) / 2, H - 1.9],
        [0.8, H - 1.9],
      ]);
      first(Math.max(2, Math.min(W - 3, 6)), 0.8, 'pass', [
        [(W - Math.min(W - 3, 6)) / 2, H - 3.6],
        [0.9, H - 3.6],
      ]);
      front(2, 0.85, 'checkout');
      grid(1.7, 1.7, 2.9, 2.8, 'dining', 2.4, H - 4.6);
      break;
    }
    case 'bank': {
      floor = 'stone';
      const wt = Math.max(2, Math.min(W - 2, 9));
      first(wt, 1.1, 'teller', [
        [(W - wt) / 2, H - 2],
        [0.8, H - 2],
      ]);
      for (let y = 1.6, n = 0; y + 1 < H - 3.5 && n < 3; y += 1.9)
        if (add(0.95, y, 0.9, 1.1, 'atm')) n++;
      grid(
        3,
        0.65,
        4,
        1.6,
        'chairs',
        Math.max(2.6, H * 0.35),
        Math.min(H - 3.4, Math.max(2.6, H * 0.35) + 5),
        2.6,
        W - 0.9,
      );
      first(1.8, 1.2, 'manager', [
        [W - 2.6, 1.4],
        [W - 2.6, 3],
      ]);
      break;
    }
    case 'church': {
      floor = 'stone';
      const aisle = 1.7,
        pew = Math.max(1.4, Math.min(5, (W - 2 - aisle) / 2));
      back(Math.min(4.5, W - 2), 1.6, 'altar');
      for (let y = 2.4; y + 0.7 < H - 3.8; y += 1.5) {
        add(W / 2 - aisle / 2 - pew, y, pew, 0.7, 'pew');
        add(W / 2 + aisle / 2, y, pew, 0.7, 'pew');
      }
      decor.push({ x: x0 + W / 2 - 0.55, y: y0 + 1, w: 1.1, h: H - 3.4, type: 'carpet' });
      break;
    }
    case 'school': {
      floor = 'wood';
      back(Math.min(5, W - 2), 0.45, 'board');
      first(1.8, 1, 'teacher', [
        [(W - 1.8) / 2, H - 3],
        [1, H - 3],
      ]);
      grid(1.2, 1.1, 2, 1.9, 'desk', 2.2, H - 4);
      break;
    }
    case 'health': {
      floor = 'white';
      front(2.6, 1, 'reception');
      grid(3, 0.65, 3.8, 1.5, 'chairs', 3, Math.min(Math.max(4, H * 0.55), 9.5), 0.9, W - 0.9);
      row(H - 3.4, 2.6, 2.4, 'exam', 0.8);
      break;
    }
    case 'library': {
      floor = 'wood';
      front(2.4, 0.9, 'reception');
      for (let x = 0.9; x + 0.8 < W * 0.55; x += 2.2)
        add(x, 3, 0.8, Math.max(2, H - 5.5), 'bookshelf');
      grid(2.2, 1.3, 3, 2.6, 'reading', 3, H - 2, W * 0.58, W - 0.9);
      break;
    }
    case 'furniture': {
      floor = 'wood';
      front(2, 0.9, 'checkout');
      const pieces = ['sofa-display', 'bed-display', 'table-display'];
      let i = variant;
      for (let y = 2.8; y + 2 < H - 1; y += 3.2)
        for (let x = 1; x + 2.6 < W - 0.8; x += 3.4) add(x, y, 2.6, 2, pieces[i++ % 3]);
      break;
    }
    case 'office': {
      floor = 'tile';
      const wc = Math.max(2, Math.min(W - 2, 6));
      first(wc, 1, 'counter', [
        [(W - wc) / 2, 4],
        [0.8, 3.4],
        [(W - wc) / 2, 5],
      ]);
      grid(1.6, 1.1, 2.6, 2.4, 'office-desk', 6, H - 1.8);
      row(H - 1.4, 1.2, 0.5, 'cabinet', 0.8, 5);
      break;
    }
    case 'repair': {
      floor = 'concrete';
      back(Math.min(4, W - 2), 0.8, 'tools');
      grid(2.7, 5, 4.4, 6.5, 'lift', 2, H - 2);
      first(1.3, 1.3, 'tires', [
        [0.8, 1.2],
        [W - 2.1, 1.2],
      ]);
      break;
    }
    case 'fuel': {
      floor = 'white';
      front(2.6, 0.9, 'checkout', -1);
      row(H - 1.7, 3, 0.9, 'fridge', 0.8, 3);
      grid(1.1, 2.5, 3, 4.1, 'gondola', 3, H - 2.4);
      break;
    }
    default: {
      // loja genérica: prateleiras nas paredes, expositores no meio, caixa na frente
      floor = 'tile';
      front(2.2, 0.9, 'checkout');
      for (let y = 2.8; y + 2 < H - 1; y += 2.6) {
        add(0.6, y, 0.7, 2, 'wall-shelf');
        add(W - 1.3, y, 0.7, 2, 'wall-shelf');
      }
      grid(1.8, 1.2, 3, 2.6, 'table-display', 3, H - 1.5, 2.3, W - 2.3);
      break;
    }
  }
  // Prédios grandes (o OSM às vezes junta várias lojas num só): se a sala ficou vazia,
  // ocupa o espaço livre com móveis do próprio tipo.
  if (W * H > 80 && used < W * H * 0.1) {
    const [w, h, dx, dy, t] = FILLER[kind] || FILLER.default;
    grid(w, h, dx, dy, t, 3.2, H - 1.8);
  }
  return { floor: FLOORS[floor], floorKind: floor, decor };
}
/** Móvel de preenchimento por layout: [largura, profundidade, passo x, passo y, tipo]. */
const FILLER = {
  market: [1.1, 4, 3.1, 5.6, 'gondola'],
  fuel: [1.1, 2.5, 3, 4.1, 'gondola'],
  bakery: [1.5, 1.5, 2.6, 2.5, 'cafe-table'],
  butcher: [1.1, 4, 3.1, 5.6, 'gondola'],
  hardware: [1, 4, 2.9, 5.4, 'rack'],
  clothes: [2.6, 0.7, 3.4, 2.4, 'rack'],
  salon: [1, 1, 2.2, 2, 'salon-chair'],
  bar: [1.3, 1.3, 2.4, 2.3, 'bar-table'],
  food: [1.7, 1.7, 2.9, 2.8, 'dining'],
  bank: [1.6, 1.1, 2.8, 2.6, 'office-desk'],
  church: [3.6, 0.7, 4.6, 1.5, 'pew'],
  school: [1.2, 1.1, 2, 1.9, 'desk'],
  health: [3, 0.65, 3.8, 1.5, 'chairs'],
  library: [0.8, 4, 2.2, 5.4, 'bookshelf'],
  furniture: [2.6, 2, 3.4, 3.2, 'sofa-display'],
  office: [1.6, 1.1, 2.6, 2.4, 'office-desk'],
  repair: [2.7, 5, 4.4, 6.5, 'lift'],
  default: [1.8, 1.2, 3, 2.6, 'table-display'],
};

const goods = ['#e2af54', '#c56b60', '#83a5c7', '#e8e5dc', '#76a57b', '#b17da2', '#e08a3c'];
const pick = (n) => goods[Math.abs(Math.floor(n)) % goods.length];

/** Fileira de produtos coloridos dentro de um retângulo. */
function products(g, x, y, w, h, size = 0.22, step = 0.3) {
  for (let j = y; j + size <= y + h; j += step)
    for (let i = x; i + size <= x + w; i += step) {
      g.fillStyle = pick(i * 13 + j * 29);
      g.fillRect(i, j, size, size * 0.9);
    }
}
function box(g, w, h, fill, line = '#4a524f') {
  g.fillStyle = 'rgba(25,30,28,0.22)';
  g.fillRect(0.1, 0.13, w, h);
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = line;
  g.lineWidth = 0.05;
  g.strokeRect(0, 0, w, h);
}
function chair(g, x, y, color = '#5a4632', r = 0.22) {
  g.fillStyle = color;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
function circle(g, x, y, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

/**
 * Desenha uma peça em coordenadas locais (0,0 = canto da peça). Retorna false se o tipo
 * não é deste módulo (o chamador usa o desenho antigo).
 * @param {CanvasRenderingContext2D} g
 * @param {{w: number, h: number, type: string}} f
 * @param {{accent?: string}} style
 */
export function paintFixture(g, f, style) {
  const { w, h } = f,
    accent = style.accent || '#2f6f5a';
  switch (f.type) {
    case 'gondola':
      box(g, w, h, '#d9dcd8');
      products(g, 0.08, 0.1, w / 2 - 0.12, h - 0.2, 0.2, 0.26);
      products(g, w / 2 + 0.04, 0.1, w / 2 - 0.12, h - 0.2, 0.2, 0.26);
      g.fillStyle = '#9aa29e';
      g.fillRect(w / 2 - 0.03, 0, 0.06, h);
      return true;
    case 'fridge':
      box(g, w, h, '#cfe3ea', '#5c7a86');
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (let x = 0.1; x < w - 0.1; x += 0.8) g.fillRect(x, 0.08, 0.7, h - 0.16);
      products(g, 0.15, h * 0.35, w - 0.3, h * 0.5, 0.16, 0.22);
      return true;
    case 'checkout':
      box(g, w, h, '#c9ccc6');
      g.fillStyle = '#33393a';
      g.fillRect(0.1, 0.15, w * 0.55, h - 0.3); // esteira
      g.fillStyle = '#e7e9e4';
      g.fillRect(w * 0.7, 0.15, w * 0.22, h * 0.45); // caixa registradora
      g.fillStyle = accent;
      g.fillRect(w * 0.72, h * 0.62, w * 0.18, h * 0.22);
      chair(g, w * 0.8, h + 0.35, '#3b4a52', 0.2);
      return true;
    case 'carts':
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = '#8b9598';
        g.lineWidth = 0.05;
        g.strokeRect(0.1 + i * 0.4, 0.1, 0.35, h - 0.2);
      }
      return true;
    case 'produce':
      box(g, w, h, '#8a6a46');
      for (let i = 0; i < 6; i++) {
        const cx = 0.3 + (i % 3) * (w / 3),
          cy = 0.4 + Math.floor(i / 3) * (h / 2);
        for (let k = 0; k < 7; k++)
          circle(
            g,
            cx + ((k * 37) % 5) * 0.08,
            cy + ((k * 53) % 4) * 0.08,
            0.09,
            ['#e0402e', '#f2b31d', '#7cb342', '#ff8f2a', '#6a3d9a', '#c0d84a'][i],
          );
      }
      return true;
    case 'bread-counter':
    case 'meat-counter': {
      const bread = f.type === 'bread-counter';
      box(g, w, h, '#d7d4ca');
      g.fillStyle = 'rgba(190,225,235,0.75)'; // vidro da vitrine
      g.fillRect(0.08, 0.08, w - 0.16, h * 0.55);
      for (let x = 0.2; x < w - 0.25; x += 0.34) {
        if (bread) {
          g.fillStyle = (x * 10) % 3 < 1.5 ? '#c98b3f' : '#e1a95a';
          g.beginPath();
          g.ellipse(x + 0.12, 0.3, 0.14, 0.09, 0, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillStyle = (x * 10) % 3 < 1.5 ? '#b5323a' : '#d66a6a';
          g.fillRect(x, 0.18, 0.25, 0.2);
          g.fillStyle = '#f2e1d3';
          g.fillRect(x + 0.04, 0.22, 0.08, 0.06);
        }
      }
      g.fillStyle = '#ffffff';
      g.fillRect(w * 0.1, h * 0.72, w * 0.8, 0.08);
      return true;
    }
    case 'oven':
      box(g, w, h, '#7b7f80', '#333');
      g.fillStyle = '#2c2f30';
      g.fillRect(0.15, 0.15, w - 0.3, h * 0.55);
      g.fillStyle = 'rgba(255,140,40,0.55)';
      g.fillRect(0.25, 0.25, w - 0.5, h * 0.35);
      return true;
    case 'bread-rack':
      box(g, w, h, '#9b7650');
      for (let x = 0.12; x < w - 0.15; x += 0.22) circle(g, x + 0.08, h / 2, 0.09, '#d9a04e');
      return true;
    case 'coffee-bar':
      box(g, w, h, '#6b4a33');
      g.fillStyle = '#c7c9c4';
      g.fillRect(0.12, 0.2, w - 0.24, 0.6); // máquina de café
      g.fillStyle = '#2f2f2f';
      g.fillRect(0.2, 0.3, 0.2, 0.2);
      for (let y = 1.2; y < h - 0.2; y += 0.45) circle(g, w / 2, y, 0.11, '#f4efe6');
      return true;
    case 'cafe-table':
    case 'bar-table':
    case 'dining': {
      const round = f.type !== 'dining';
      for (const [cx, cy] of [
        [w / 2, 0.15],
        [w / 2, h - 0.15],
        [0.15, h / 2],
        [w - 0.15, h / 2],
      ])
        chair(g, cx, cy, f.type === 'bar-table' ? '#3a2a20' : '#5a4632', 0.17);
      if (round)
        circle(
          g,
          w / 2,
          h / 2,
          Math.min(w, h) * 0.3,
          f.type === 'bar-table' ? '#7a5434' : '#f1ede4',
        );
      else {
        g.fillStyle = '#9d704a';
        g.fillRect(w * 0.2, h * 0.2, w * 0.6, h * 0.6);
      }
      circle(g, w / 2, h / 2, 0.08, '#d9d3c4');
      return true;
    }
    case 'cold-room':
      box(g, w, h, '#d5e2e6', '#55707a');
      g.fillStyle = '#9fb7bf';
      g.fillRect(w * 0.3, h - 0.15, w * 0.4, 0.15);
      g.strokeStyle = '#55707a';
      g.lineWidth = 0.06;
      g.beginPath();
      g.moveTo(0.2, 0.2);
      g.lineTo(w - 0.2, h - 0.3);
      g.moveTo(w - 0.2, 0.2);
      g.lineTo(0.2, h - 0.3);
      g.stroke();
      return true;
    case 'hooks':
      g.fillStyle = '#7d858a';
      g.fillRect(0, 0, w, 0.06);
      for (let x = 0.1; x < w; x += 0.25) {
        g.fillStyle = '#b5323a';
        g.beginPath();
        g.ellipse(x, 0.25, 0.08, 0.16, 0, 0, Math.PI * 2);
        g.fill();
      }
      return true;
    case 'counter':
    case 'reception':
      box(g, w, h, '#b99872');
      g.fillStyle = accent;
      g.fillRect(0, h - 0.12, w, 0.12);
      g.fillStyle = '#2d3436';
      g.fillRect(w * 0.15, 0.15, 0.45, 0.3); // computador
      chair(g, w * 0.3, -0.35, '#3b4a52', 0.2);
      return true;
    case 'rack':
      box(g, w, h, '#4b6a8a');
      for (let y = 0.15; y < h - 0.3; y += 0.55) {
        g.fillStyle = pick(y * 7);
        g.fillRect(0.1, y, w - 0.2, 0.38);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(0.1, y + 0.3, w - 0.2, 0.08);
      }
      return true;
    case 'pallet':
      box(g, w, h, '#a57c4f');
      for (let y = 0.1; y < h - 0.2; y += 0.28)
        for (let x = 0.08; x < w - 0.2; x += 0.36) {
          g.fillStyle = ((x + y) * 10) % 2 < 1 ? '#c25a3b' : '#b14f33'; // tijolos
          g.fillRect(x, y, 0.32, 0.22);
        }
      return true;
    case 'fitting':
      box(g, w, h, '#e9e2d8');
      g.fillStyle = accent;
      g.fillRect(0, 0, w, 0.15);
      g.fillRect(0.1, h - 0.1, w - 0.2, 0.1); // cortina
      return true;
    case 'mannequin':
      circle(g, w / 2, h / 2, 0.28, '#e9dfd3');
      circle(g, w / 2, h / 2 - 0.05, 0.12, '#cdbfb0');
      return true;
    case 'round-rack':
      circle(g, w / 2, h / 2, Math.min(w, h) / 2, '#9aa3a6');
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        g.fillStyle = pick(k * 3);
        g.fillRect(
          w / 2 + Math.cos(a) * (w / 2 - 0.15) - 0.08,
          h / 2 + Math.sin(a) * (h / 2 - 0.15) - 0.08,
          0.16,
          0.16,
        );
      }
      return true;
    case 'salon-chair':
      g.fillStyle = '#cfe0e6';
      g.fillRect(-0.45, 0.05, 0.15, h - 0.1); // espelho na parede
      chair(g, w / 2, h / 2, '#2f3a3f', 0.32);
      circle(g, w / 2, h / 2, 0.16, '#566870');
      return true;
    case 'wash':
      box(g, w, h, '#2f3a3f');
      circle(g, w / 2, h * 0.4, 0.22, '#e9eef0');
      return true;
    case 'sofa':
      box(g, w, h, '#7a6c8f');
      g.fillStyle = '#9a8cb0';
      g.fillRect(0.12, 0.12, w - 0.24, h * 0.35);
      return true;
    case 'bar-counter':
      box(g, w, h * 0.55, '#5a3a26');
      g.fillStyle = '#8a5a3a';
      g.fillRect(0, h * 0.4, w, 0.15);
      for (let x = 0.15; x < w - 0.15; x += 0.35) {
        g.fillStyle = ['#2f6b3a', '#8a2b2b', '#c7a23a', '#e8e3d6'][Math.floor(x * 3) % 4];
        g.fillRect(x, 0.12, 0.12, 0.25); // garrafas
      }
      for (let x = 0.45; x < w - 0.3; x += 0.85) circle(g, x, h * 0.82, 0.19, '#3a2a20'); // banquetas
      return true;
    case 'pool':
      box(g, w, h, '#5a3a26');
      g.fillStyle = '#2e7d4a';
      g.fillRect(0.15, 0.15, w - 0.3, h - 0.3);
      for (const [px, py] of [
        [0.2, 0.2],
        [w / 2, 0.15],
        [w - 0.2, 0.2],
        [0.2, h - 0.2],
        [w / 2, h - 0.15],
        [w - 0.2, h - 0.2],
      ])
        circle(g, px, py, 0.08, '#111');
      for (let k = 0; k < 6; k++)
        circle(
          g,
          w * 0.55 + (k % 3) * 0.12,
          h / 2 + (Math.floor(k / 3) - 0.5) * 0.14,
          0.05,
          pick(k),
        );
      circle(g, w * 0.25, h / 2, 0.05, '#fff');
      return true;
    case 'kitchen-line':
      box(g, w, h, '#b2b9bd', '#59646a');
      for (let x = 0.2; x < w - 0.5; x += 0.75) {
        circle(g, x + 0.2, h / 2, 0.16, '#2d3436'); // bocas do fogão
        circle(g, x + 0.2, h / 2, 0.08, '#555');
      }
      return true;
    case 'pass':
      box(g, w, h, '#dcdedb');
      for (let x = 0.2; x < w - 0.2; x += 0.55) circle(g, x + 0.1, h / 2, 0.14, '#f7f3ea');
      return true;
    case 'teller':
      box(g, w, h * 0.6, '#3c5a7a');
      g.fillStyle = 'rgba(190,220,235,0.7)';
      g.fillRect(0, h * 0.55, w, 0.08); // vidro
      for (let x = 0.6; x < w - 0.4; x += 1.6) {
        g.fillStyle = '#2d3436';
        g.fillRect(x - 0.2, 0.12, 0.4, 0.25);
        chair(g, x, h * 0.85, '#4d5a63', 0.18);
      }
      return true;
    case 'atm':
      box(g, w, h, '#33485a');
      g.fillStyle = '#7fb3d5';
      g.fillRect(0.15, 0.15, w - 0.3, h * 0.35);
      g.fillStyle = '#e3e6e8';
      g.fillRect(0.2, h * 0.6, w - 0.4, 0.12);
      return true;
    case 'chairs':
      g.fillStyle = '#77808a';
      g.fillRect(0, h * 0.7, w, 0.08);
      for (let x = 0.3; x < w; x += 0.6) chair(g, x, h * 0.35, '#4f6d8a', 0.23);
      return true;
    case 'manager':
    case 'office-desk':
    case 'teacher':
      box(g, w, h * 0.7, '#a78158');
      g.fillStyle = '#2d3436';
      g.fillRect(w * 0.35, 0.1, w * 0.3, 0.22);
      g.fillStyle = '#f4f1ea';
      g.fillRect(0.15, 0.2, 0.35, 0.25);
      chair(g, w / 2, h * 0.9, '#3b4a52', 0.2);
      return true;
    case 'altar':
      box(g, w, h, '#e9e2cf', '#8a7650');
      g.fillStyle = '#c9a24a';
      g.fillRect(w / 2 - 0.08, 0.15, 0.16, h * 0.6);
      g.fillRect(w / 2 - 0.3, 0.32, 0.6, 0.12);
      circle(g, 0.4, h - 0.35, 0.1, '#ffd98a'); // velas
      circle(g, w - 0.4, h - 0.35, 0.1, '#ffd98a');
      return true;
    case 'pew':
      box(g, w, h, '#8a5a36', '#5a3a22');
      g.fillStyle = '#a87448';
      g.fillRect(0, 0, w, h * 0.3);
      return true;
    case 'board':
      box(g, w, h, '#2f5a43', '#1f2a24');
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(w * 0.1, h * 0.3, w * 0.3, 0.04);
      g.fillRect(w * 0.5, h * 0.45, w * 0.25, 0.04);
      return true;
    case 'desk':
      box(g, w, h * 0.55, '#c49a6c');
      g.fillStyle = '#f4f1ea';
      g.fillRect(w * 0.3, 0.1, w * 0.35, h * 0.3);
      chair(g, w / 2, h * 0.82, '#3e6a8a', 0.2);
      return true;
    case 'exam':
      box(g, w, h, '#eef3f2', '#8fa3a0');
      g.fillStyle = '#d6e8e6';
      g.fillRect(0.2, 0.25, w * 0.4, h - 0.5); // maca
      g.fillStyle = '#fff';
      g.fillRect(0.25, 0.3, w * 0.3, 0.4);
      g.fillStyle = '#7fc1d6';
      g.fillRect(w - 0.12, 0.2, 0.12, h - 0.4); // cortina
      chair(g, w * 0.78, h * 0.4, '#3b4a52', 0.2);
      return true;
    case 'bookshelf':
      box(g, w, h, '#6d4c35');
      for (let y = 0.1; y < h - 0.1; y += 0.18) {
        g.fillStyle = pick(y * 23);
        g.fillRect(0.08, y, w - 0.16, 0.13);
      }
      return true;
    case 'reading':
      box(g, w, h * 0.6, '#b98b5f');
      for (const x of [w * 0.25, w * 0.75]) {
        chair(g, x, -0.3, '#5a4632', 0.18);
        chair(g, x, h * 0.85, '#5a4632', 0.18);
      }
      return true;
    case 'sofa-display':
      box(g, w, h * 0.6, '#6b7b8f');
      g.fillStyle = '#8b9bb0';
      g.fillRect(0.1, 0.1, w - 0.2, h * 0.2);
      return true;
    case 'bed-display':
      box(g, w, h, '#efe9df');
      g.fillStyle = '#9db7c9';
      g.fillRect(0.1, h * 0.3, w - 0.2, h * 0.65);
      g.fillStyle = '#fff';
      g.fillRect(0.2, 0.1, w * 0.35, h * 0.18);
      g.fillRect(w * 0.55, 0.1, w * 0.35, h * 0.18);
      return true;
    case 'table-display':
      box(g, w, h, '#b48a5e');
      products(g, 0.15, 0.15, w - 0.3, h - 0.3, 0.24, 0.36);
      return true;
    case 'wall-shelf':
      box(g, w, h, '#857256');
      products(g, 0.08, 0.1, w - 0.16, h - 0.2, 0.2, 0.26);
      return true;
    case 'cabinet':
      box(g, w, h, '#8a9398');
      g.fillStyle = '#5d666b';
      g.fillRect(w / 2 - 0.02, 0.05, 0.04, h - 0.1);
      return true;
    case 'tires':
      for (let k = 0; k < 4; k++) {
        circle(g, 0.35 + (k % 2) * 0.6, 0.35 + Math.floor(k / 2) * 0.6, 0.3, '#222');
        circle(g, 0.35 + (k % 2) * 0.6, 0.35 + Math.floor(k / 2) * 0.6, 0.13, '#555');
      }
      return true;
  }
  return false;
}

/**
 * Piso da sala, desenhado antes das peças (coordenadas do mundo, já recortado ao prédio).
 * @param {CanvasRenderingContext2D} g
 * @param {number[]} box caixa do prédio no mundo
 * @param {string} kind
 * @param {number} angle direção da parede da porta
 */
export function paintFloor(g, box, kind, angle) {
  const [x0, y0, x1, y1] = box,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    r = Math.hypot(x1 - x0, y1 - y0) / 2 + 1;
  g.save();
  g.translate(cx, cy);
  g.rotate(angle);
  if (kind === 'wood') {
    for (let y = -r; y < r; y += 0.22) {
      g.fillStyle =
        Math.floor(y / 0.22) % 3 === 0 ? 'rgba(90,55,30,0.12)' : 'rgba(255,240,220,0.06)';
      g.fillRect(-r, y, 2 * r, 0.22);
      g.fillStyle = 'rgba(70,45,25,0.25)';
      g.fillRect(-r, y, 2 * r, 0.015);
      for (let x = -r + ((Math.floor(y / 0.22) * 0.7) % 1.4); x < r; x += 1.4)
        g.fillRect(x, y, 0.015, 0.22);
    }
  } else if (kind === 'checker') {
    for (let y = -r; y < r; y += 0.4)
      for (let x = -r; x < r; x += 0.4)
        if ((Math.floor(x / 0.4) + Math.floor(y / 0.4)) % 2 === 0) {
          g.fillStyle = 'rgba(40,40,40,0.55)';
          g.fillRect(x, y, 0.4, 0.4);
        }
  } else if (kind === 'terracotta' || kind === 'stone' || kind === 'tile' || kind === 'white') {
    const s = kind === 'terracotta' ? 0.4 : kind === 'stone' ? 0.8 : 0.6;
    g.strokeStyle = kind === 'terracotta' ? 'rgba(120,60,35,0.4)' : 'rgba(120,118,108,0.28)';
    g.lineWidth = 0.025;
    for (let y = -r; y < r; y += s) for (let x = -r; x < r; x += s) g.strokeRect(x, y, s, s);
  } else if (kind === 'concrete') {
    for (let i = 0; i < r * r * 3; i++) {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
      g.fillRect(-r + ((i * 7.31) % (2 * r)), -r + ((i * 3.17) % (2 * r)), 0.15, 0.15);
    }
    g.strokeStyle = 'rgba(70,70,65,0.3)';
    g.lineWidth = 0.03;
    for (let y = -r; y < r; y += 3) g.strokeRect(-r, y, 2 * r, 3);
  }
  g.restore();
}

/**
 * Decoração do piso (tapete da igreja), em coordenadas locais da sala.
 * @param {CanvasRenderingContext2D} g
 * @param {{w: number, h: number, type: string}} d
 */
export function paintDecor(g, d) {
  if (d.type === 'carpet') {
    g.fillStyle = '#8f1f2a';
    g.fillRect(0, 0, d.w, d.h);
    g.strokeStyle = '#d4a94a';
    g.lineWidth = 0.06;
    g.strokeRect(0.08, 0.08, d.w - 0.16, d.h - 0.16);
  }
}
