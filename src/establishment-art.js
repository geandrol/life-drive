// @ts-check
// Top-down procedural image and independent solid furniture geometry.
const palettes = {
  market: ['#e6e5d8', '#26764f'],
  food: ['#cbb18d', '#b65231'],
  bank: ['#dedfe1', '#31578d'],
  repair: ['#a6a9a6', '#d8a82f'],
  fuel: ['#e4ddd0', '#b98426'],
  health: ['#e3e8e6', '#358a83'],
  church: ['#d5bc99', '#926233'],
  school: ['#e4d5b9', '#396d89'],
  shop: ['#e5d9c9', '#a04878'],
};
export function layoutEstablishment(place, put, frame) {
  const k = place.kind[0],
    [x0, y0, x1, y1] = frame.box,
    W = x1 - x0,
    H = y1 - y0;
  let hash = 0;
  for (const c of place.name || '') hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  const variant = (hash >>> 0) % 3;
  const [floor, accent] = palettes[k] || palettes.shop;
  const add = (x, y, w, h, t) => put(x0 + x, y0 + y, w, h, t);
  const priority = (type, w, h, back = true) => {
    for (const width of [Math.min(w, W - 1.8), Math.min(w, 2), 1])
      for (const y of back ? [H - h - 1, H - h - 2, H / 2] : [1, 2, H / 2])
        for (const x of [(W - width) / 2, 0.8, W - width - 0.8])
          if (add(x, y, width, h, type)) return true;
    return false;
  };
  const grid = (w, h, dx, dy, t, top = 3, bottom = 2) => {
    for (let y = top; y + h < H - bottom; y += dy)
      for (let x = 1; x + w < W - 1; x += dx) add(x, y, w, h, t);
  };
  switch (k) {
    case 'house':
      priority('bed', 1.8, 2.1);
      priority('sofa', 2.2, 0.85, false);
      priority('kitchen', 2.5, 0.8);
      priority('dining', 1.5, 1.5);
      priority('bath', 1.2, 1.5);
      break;
    case 'market':
      priority('checkout', 3.2, 1, false);
      priority('fridge', 5, 0.85);
      grid(1.1, 3.8, 3.1 + variant * 0.2, 5.5, 'grocery');
      add(1, 1, 1.8, 0.8, 'carts');
      break;
    case 'food':
      priority('kitchen', 5, 1.2);
      priority('checkout', 2, 0.85, false);
      grid(2, 2, 3.5, 3.4, 'dining', 2.8, 3);
      break;
    case 'bank':
      priority('bank-counter', 5, 1.1);
      grid(0.9, 1.1, 2.1, 2.5, 'atm', 2, Math.max(3, H * 0.55));
      add(0.9, H * 0.5, 2.3, 0.65, 'waiting');
      break;
    case 'repair':
      priority('tools', 4, 0.8);
      grid(2.7, 5, 4.4, 6.5, 'lift', 2, 2);
      add(0.8, 1, 1.8, 0.7, 'waiting');
      break;
    case 'fuel':
      priority('checkout', 3, 0.9, false);
      priority('fridge', 4, 0.9);
      grid(1.1, 2.5, 3, 4.1, 'grocery');
      break;
    case 'health':
      priority('reception', 4, 1, false);
      grid(2, 2.5, 3.5, 3.8, 'medical', 3, 1);
      add(1, 2, 2, 0.7, 'waiting');
      break;
    case 'church':
      priority('altar', 3, 1.2);
      for (let y = 2; y < H - 3; y += 1.8) {
        const w = Math.min(4, (W - 3) / 2);
        add(1, y, w, 0.8, 'pew');
        add(W - w - 1, y, w, 0.8, 'pew');
      }
      break;
    case 'school':
      priority('board', 4, 0.6);
      grid(1.3, 1.25, 2.5, 2.5, 'desk', 2, 3);
      add(1, 1, 2, 0.9, 'reception');
      break;
    default:
      priority('checkout', 2.7, 0.9, false);
      grid(1.2, 2.8, 3.2, 4.5, 'clothes');
      priority('fitting', 1.5, 1.5);
      break;
  }
  return { floor, accent, variant };
}
const goods = ['#d7aa52', '#cb6152', '#689ac6', '#e2ddd1', '#77a477', '#b17da2'];
export function paintEstablishment(g, f, s) {
  const { x, y, w, h, type: t } = f;
  g.save();
  g.translate(x, y);
  g.fillStyle = '#202b283a';
  g.fillRect(0.12, 0.15, w, h);
  g.fillStyle = ['pew', 'desk', 'altar', 'dining'].includes(t) ? '#9a6a44' : '#d5d9d6';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#52605b';
  g.lineWidth = 0.06;
  g.strokeRect(0, 0, w, h);
  g.fillStyle = s.accent;
  g.fillRect(0, 0, w, 0.12);
  if (t === 'bed') {
    g.fillStyle = '#8faeb9';
    g.fillRect(0.1, 0.5, w - 0.2, h - 0.6);
    g.fillStyle = '#fff';
    g.fillRect(0.1, 0.1, w - 0.2, 0.35);
  } else if (t === 'sofa') {
    g.fillStyle = '#777d92';
    g.fillRect(0.1, 0.1, w - 0.2, h - 0.2);
    g.fillStyle = '#b5b7c3';
    g.fillRect(0.2, 0.2, w - 0.4, 0.18);
  } else if (t === 'bath') {
    g.fillStyle = '#f8f8ef';
    g.fillRect(0.12, 0.12, w - 0.24, h - 0.24);
    g.fillStyle = '#a4c7d1';
    g.fillRect(0.25, 0.25, w - 0.5, h - 0.5);
  } else if (['grocery', 'clothes', 'fridge', 'tools', 'carts'].includes(t)) {
    for (let j = 0.15; j < h - 0.15; j += 0.28)
      for (let i = 0.12; i < w - 0.12; i += 0.24) {
        g.fillStyle = goods[Math.floor((i * 21 + j * 37 + s.variant) % goods.length)];
        g.fillRect(i, j, 0.17, 0.2);
        g.fillStyle = '#ffffff55';
        g.fillRect(i, j, 0.17, 0.04);
      }
    if (t === 'fridge') {
      g.fillStyle = '#bce6eb66';
      g.fillRect(0.06, 0.12, w - 0.12, h - 0.18);
    }
  } else if (['checkout', 'bank-counter', 'reception', 'atm', 'kitchen', 'board'].includes(t)) {
    g.fillStyle = t === 'board' ? '#356b53' : '#f4f2e9';
    g.fillRect(0.08, 0.16, w - 0.16, h - 0.23);
    if (t !== 'board')
      for (let i = 0.2; i < w - 0.25; i += 1.05) {
        g.fillStyle = '#27353c';
        g.fillRect(i, h * 0.25, Math.min(0.45, w - 0.2), 0.27);
        g.fillStyle = '#80a7b4';
        g.fillRect(i + 0.04, h * 0.25 + 0.04, 0.28, 0.11);
      }
  } else if (t === 'dining') {
    g.fillStyle = '#683f29';
    g.fillRect(0.35, 0.35, w - 0.7, h - 0.7);
    g.fillStyle = '#b78455';
    g.fillRect(0.44, 0.44, w - 0.88, h - 0.88);
    for (const p of [
      [w / 2 - 0.25, 0.03],
      [w / 2 - 0.25, h - 0.3],
      [0.03, h / 2 - 0.25],
      [w - 0.3, h / 2 - 0.25],
    ])
      g.fillRect(...p, 0.27, 0.27);
    g.fillStyle = '#fff0ce';
    g.beginPath();
    g.arc(w / 2, h / 2, 0.18, 0, 7);
    g.fill();
  } else if (t === 'lift') {
    g.fillStyle = '#dfb52f';
    g.fillRect(0.1, 0.1, 0.15, h - 0.2);
    g.fillRect(w - 0.25, 0.1, 0.15, h - 0.2);
    g.fillStyle = '#414b50';
    g.fillRect(0.35, 0.45, w - 0.7, h - 0.9);
    g.fillStyle = '#7e9da7';
    g.fillRect(0.55, 1, w - 1.1, 0.65);
    g.fillRect(0.55, h - 1.65, w - 1.1, 0.65);
  } else if (t === 'medical') {
    g.fillStyle = '#a7cbd3';
    g.fillRect(0.25, 0.2, w - 0.5, h - 0.4);
    g.fillStyle = '#fff';
    g.fillRect(0.35, 0.3, w - 0.7, 0.45);
  } else if (t === 'waiting' || t === 'pew') {
    g.fillStyle = t === 'pew' ? '#704b30' : s.accent;
    for (let i = 0.1; i < w - 0.1; i += 0.55) g.fillRect(i, 0.12, 0.43, h - 0.24);
  } else if (t === 'desk') {
    g.fillStyle = '#e7cd9a';
    g.fillRect(0.1, 0.1, w - 0.2, h * 0.5);
    g.fillStyle = '#496d7f';
    g.fillRect(w * 0.3, h * 0.65, w * 0.4, h * 0.27);
  } else if (t === 'altar') {
    g.fillStyle = '#eee5d0';
    g.fillRect(0.15, 0.2, w - 0.3, h - 0.35);
    g.fillStyle = '#af8b43';
    g.fillRect(w / 2 - 0.05, 0.25, 0.1, 0.6);
    g.fillRect(w / 2 - 0.22, 0.4, 0.44, 0.1);
  } else {
    g.fillStyle = '#677d79';
    g.fillRect(0.2, 0.2, w - 0.4, h - 0.4);
  }
  g.restore();
}
