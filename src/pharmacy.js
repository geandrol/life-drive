// @ts-check
// Original orthographic 2D artwork inspired by a Brazilian pharmacy floor plan.
export const pharmacyStyles = [
  { name: 'Clássica', accent: '#c12e36', floor: '#e8e5de', shelf: '#f5f6f4', seat: '#365d91' },
  { name: 'Moderna', accent: '#126f87', floor: '#e3ecec', shelf: '#f7f9f8', seat: '#367d83' },
  { name: 'Popular', accent: '#e28b22', floor: '#e9e1d3', shelf: '#f1e9da', seat: '#835b36' },
  { name: 'Clínica', accent: '#37835c', floor: '#e5e9e1', shelf: '#f7faf6', seat: '#65927b' },
];
export function pharmacyStyle(place) {
  let h = 2166136261;
  for (const c of String(place.name) +
    '|' +
    String(place.p || place.interior?.building.box || '')) {
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  }
  return pharmacyStyles[(h >>> 0) % pharmacyStyles.length];
}
export function pharmacyLayout(place, put, frame) {
  const style = pharmacyStyle(place),
    [x0, y0, x1, y1] = frame.box,
    D = x1 - x0,
    L = y1 - y0;
  const add = (u, v, w, h, type) => put(x0 + u, y0 + v, w, h, type);
  // Prioritize dispensing counter even in narrow irregular footprints.
  let counter = false;
  for (const h of [1, 0.75])
    for (const w of [Math.min(5, D - 2), Math.min(3, D - 2), 1.5])
      for (const v of [L - 2, L - 3, L - 4])
        for (const u of [Math.max(0.7, (D - w) / 2), 0.7, Math.max(0.7, D - w - 0.7)]) {
          if (!counter && w > 0 && v > 2) counter = add(u, v, w, h, 'rx-counter');
        }
  if (D > 7 && L > 8) {
    add(0.75, L - 3.9, 1.5, 1.6, 'stock');
    add(D - 2.5, L - 3.9, 1.55, 1.6, 'consult');
    add(0.75, 1.1, 2, 0.65, 'waiting');
  }
  let checkout = false;
  for (const v of [1.3, 2.2, 3.2])
    for (const u of [D - 2.7, 0.8, D * 0.5])
      if (!checkout) checkout = add(u, v, Math.min(2, D / 3), 0.8, 'ph-checkout');
  const spacing = style.name === 'Popular' ? 2.7 : 3.2;
  for (let u = 1.1; u + 1.1 < D - 0.8; u += spacing)
    for (let v = 3.4; v + 1.5 < L - 2.8; v += 4.3) {
      const h = Math.min(3.4, L - v - 2.8);
      add(u, v, 1.05, h, u < D / 2 ? 'rx-shelf' : 'hygiene');
    }
  for (let v = 3; v + 1.5 < L - 2.5; v += 2.6) {
    add(0.7, v, 0.65, 1.8, 'rx-shelf');
    add(D - 1.35, v, 0.65, 1.8, 'hygiene');
  }
  if (D > 9 && L > 10) {
    add(D - 2, L - 5, 0.8, 1.5, 'fridge');
    add(D * 0.45, 1.1, 1.2, 0.8, 'promo');
  }
  return style;
}
const colors = ['#ecb44c', '#e36a65', '#6aa3cb', '#c9e1e9', '#8ab77b', '#d6a6c8', '#f5f0dc'];
export function paintPharmacyFixture(g, f, style, zoom) {
  const { x, y, w, h, type } = f;
  if (
    ![
      'rx-counter',
      'stock',
      'consult',
      'waiting',
      'ph-checkout',
      'rx-shelf',
      'hygiene',
      'promo',
      'fridge',
    ].includes(type)
  )
    return false;
  g.save();
  g.translate(x, y);
  g.fillStyle = '#243a3030';
  g.fillRect(0.12, 0.15, w, h);
  g.fillStyle = style.shelf;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff99';
  g.fillRect(0.05, 0.05, w - 0.1, 0.08);
  g.strokeStyle = '#7a8584';
  g.lineWidth = 0.055;
  g.strokeRect(0, 0, w, h);
  if (['rx-shelf', 'hygiene', 'promo', 'fridge'].includes(type)) {
    const vertical = h > w;
    g.fillStyle = style.accent;
    if (vertical) g.fillRect(w / 2 - 0.045, 0, 0.09, h);
    else g.fillRect(0, h / 2 - 0.045, w, 0.09);
    for (let j = 0.12; j < h - 0.12; j += 0.27)
      for (let i = 0.1; i < w - 0.1; i += 0.23) {
        g.fillStyle =
          colors[Math.floor((i * 19 + j * 27 + (type === 'hygiene' ? 3 : 0)) % colors.length)];
        g.fillRect(i, j, 0.16, 0.19);
        g.fillStyle = '#ffffff80';
        g.fillRect(i + 0.02, j + 0.03, 0.12, 0.035);
      }
    if (type === 'fridge') {
      g.fillStyle = '#aee4f144';
      g.fillRect(0.05, 0.05, w - 0.1, h - 0.1);
    }
  } else if (type === 'ph-checkout' || type === 'rx-counter') {
    g.fillStyle = style.accent;
    g.fillRect(0, 0, w, 0.12);
    g.fillStyle = '#29383d';
    g.fillRect(w * 0.36, h * 0.25, 0.44, 0.28);
    g.fillStyle = '#8cb2bd';
    g.fillRect(w * 0.36 + 0.045, h * 0.25 + 0.045, 0.35, 0.19);
    g.fillStyle = '#404b50';
    g.fillRect(w * 0.7, h * 0.32, 0.17, 0.25);
  } else if (type === 'waiting') {
    g.fillStyle = style.seat;
    const n = Math.max(1, Math.floor(Math.max(w, h) / 0.55));
    for (let i = 0; i < n; i++) {
      if (w >= h) g.fillRect((i * w) / n + 0.04, 0.08, w / n - 0.08, h - 0.16);
      else g.fillRect(0.08, (i * h) / n + 0.04, w - 0.16, h / n - 0.08);
    }
  } else if (type === 'stock') {
    g.fillStyle = '#b18c62';
    for (let j = 0.1; j < h - 0.1; j += 0.48)
      for (let i = 0.1; i < w - 0.1; i += 0.48) {
        g.fillRect(i, j, 0.38, 0.38);
        g.fillStyle = '#92704d';
        g.fillRect(i + 0.16, j, 0.05, 0.38);
        g.fillStyle = '#b18c62';
      }
  } else if (type === 'consult') {
    g.fillStyle = '#b4c8ce';
    g.fillRect(0.12, 0.12, w - 0.24, h * 0.4);
    g.fillStyle = '#384951';
    g.fillRect(w * 0.4, h * 0.65, 0.35, 0.3);
  }
  const label = {
    'rx-counter': 'Medicamentos',
    'ph-checkout': 'Caixa',
    hygiene: 'Higiene',
    promo: 'Ofertas',
    stock: 'Estoque',
    consult: 'Atendimento',
    fridge: 'Refrigerados',
    waiting: 'Espera',
  }[type];
  if (label && zoom >= 8) {
    g.font = 'bold ' + Math.min(0.32, (w / Math.max(3, label.length)) * 1.7) + 'px system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = style.accent;
    g.fillRect(0, -0.28, w, 0.28);
    g.fillStyle = '#fff';
    g.fillText(label, w / 2, -0.14, w - 0.05);
  }
  g.restore();
  return true;
}
