// @ts-check
import { logoFor } from './logos.js';
// Original in-game signage, not official brand artwork.
const brands = {
  fuel: ['ViaCheia', ' #e5b23b', '#263c43', 'drop'],
  market: ['BairroMax', '#21734b', '#fff3c2', 'basket'],
  pharmacy: ['VidaPerto', '#a93655', '#fff', 'plus'],
  repair: ['MotorZL', '#35485e', '#f7c66c', 'tool'],
  food: ['Morde & Vai', '#b4492f', '#fff0bd', 'burger'],
  bank: ['Banco Giro', '#354d9b', '#fff', 'coin'],
  shop: ['Vitrine ZL', '#714a85', '#fff', 'bag'],
};
const civic = {
  church: ['#645746', '#f8e4b0', 'cross'],
  school: ['#275d79', '#fff3bd', 'book'],
  health: ['#397773', '#fff', 'plus'],
  station: ['#38506d', '#fff', 'train'],
  parking: ['#455767', '#fff', 'P'],
};
export function signage(o) {
  const b = brands[o.kind[0]],
    q = civic[o.kind[0]] || ['#425f53', '#fff', 'bag'];
  const name = o.brand || (o.named ? o.name : null);
  if (b)
    return {
      name: name || b[0],
      brand: name,
      bg: b[1].trim(),
      fg: b[2],
      symbol: b[3],
      fiction: !name,
    };
  return { name: o.name, bg: q[0], fg: q[1], symbol: q[2], fiction: false };
}
export function insidePoly(p, poly) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let a = poly[i],
      b = poly[j];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      yes = !yes;
  }
  return yes;
}
export function attachSigns(places, tiles) {
  for (const o of places) {
    const [x, y] = o.p,
      cell = tiles.get(Math.floor(x / 250) + ',' + Math.floor(y / 250)) || [];
    let best = null,
      area = Infinity;
    for (const b of cell) {
      if (
        b.kind !== 'building' ||
        x < b.box[0] ||
        x > b.box[2] ||
        y < b.box[1] ||
        y > b.box[3] ||
        !insidePoly(o.p, b.p)
      )
        continue;
      const a = (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]);
      if (a < area) {
        best = b;
        area = a;
      }
    }
    if (!best) continue;
    const box = best.box,
      center = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2],
      w = Math.min(18, (box[2] - box[0]) * 0.78),
      h = Math.min(5.5, (box[3] - box[1]) * 0.65);
    if (
      w < 2.5 ||
      h < 1.5 ||
      ![-1, 1].every((i) =>
        [-1, 1].every((j) =>
          insidePoly([center[0] + (i * w) / 2, center[1] + (j * h) / 2], best.p),
        ),
      )
    )
      continue;
    if (best.sign) continue;
    best.sign = { ...signage(o), center, w, h };
    o.roofSign = true;
  }
}
function symbol(g, s) {
  g.lineWidth = 0.13;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  switch (s) {
    case 'plus':
      g.fillRect(-0.13, -0.48, 0.26, 0.96);
      g.fillRect(-0.48, -0.13, 0.96, 0.26);
      return;
    case 'cross':
      g.fillRect(-0.1, -0.5, 0.2, 1);
      g.fillRect(-0.38, -0.23, 0.76, 0.19);
      return;
    case 'drop':
      g.moveTo(0, -0.52);
      g.bezierCurveTo(0.65, 0.15, 0.35, 0.48, 0, 0.48);
      g.bezierCurveTo(-0.35, 0.48, -0.65, 0.15, 0, -0.52);
      g.fill();
      return;
    case 'basket':
    case 'bag':
      g.rect(-0.45, -0.15, 0.9, 0.55);
      g.moveTo(-0.25, -0.15);
      g.lineTo(-0.12, -0.48);
      g.lineTo(0.12, -0.48);
      g.lineTo(0.25, -0.15);
      break;
    case 'burger':
      g.moveTo(-0.45, 0.05);
      g.arc(0, 0.05, 0.45, Math.PI, 0);
      g.closePath();
      g.moveTo(-0.45, 0.24);
      g.lineTo(0.45, 0.24);
      g.moveTo(-0.4, 0.42);
      g.lineTo(0.4, 0.42);
      break;
    case 'book':
      g.rect(-0.46, -0.36, 0.92, 0.72);
      g.moveTo(0, -0.36);
      g.lineTo(0, 0.36);
      break;
    case 'train':
      g.rect(-0.35, -0.48, 0.7, 0.8);
      g.moveTo(-0.35, -0.05);
      g.lineTo(0.35, -0.05);
      g.moveTo(-0.35, 0.5);
      g.lineTo(-0.17, 0.32);
      g.moveTo(0.35, 0.5);
      g.lineTo(0.17, 0.32);
      break;
    case 'tool':
      g.moveTo(-0.35, 0.35);
      g.lineTo(0.35, -0.35);
      g.moveTo(-0.35, -0.35);
      g.lineTo(0.35, 0.35);
      break;
    default:
      g.arc(0, 0, 0.43, 0, Math.PI * 2);
  }
  g.stroke();
}
export function drawSign(g, s, zoom) {
  if (zoom < 2.8) return;
  g.save();
  g.translate(...s.center);
  const { w, h } = s;
  const im = logoFor(s.brand);
  if (im) {
    g.fillStyle = '#fff';
    g.fillRect(-w / 2, -h / 2, w, h);
    const scale = Math.min((w - 0.3) / im.naturalWidth, (h - 0.3) / im.naturalHeight),
      iw = im.naturalWidth * scale,
      ih = im.naturalHeight * scale;
    g.drawImage(im, -iw / 2, -ih / 2, iw, ih);
    g.restore();
    return;
  }
  g.fillStyle = '#20252588';
  g.fillRect(-w / 2 + 0.25, -h / 2 + 0.25, w, h);
  g.fillStyle = s.bg;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = s.fg;
  g.lineWidth = 0.12;
  g.strokeRect(-w / 2 + 0.13, -h / 2 + 0.13, w - 0.26, h - 0.26);
  g.fillStyle = g.strokeStyle = s.fg;
  g.save();
  g.translate(-w / 2 + h * 0.48, 0);
  g.scale(h * 0.62, h * 0.62);
  symbol(g, s.symbol);
  g.restore();
  g.font = 'bold ' + Math.min(h * 0.45, 2.1) + 'px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s.name, h * 0.3, 0, Math.max(1, w - h * 1.15));
  g.restore();
}
export function drawTree(g, x, y, r, seed) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#253c3066';
  g.beginPath();
  g.ellipse(r * 0.45, r * 0.5, r * 1.05, r * 0.8, 0, 0, 7);
  g.fill();
  g.fillStyle = '#345439';
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fill();
  for (let i = 0; i < 4; i++) {
    let a = i * 1.57 + seed;
    g.fillStyle = ['#416942', '#527c46', '#65934f', '#477743'][i];
    g.beginPath();
    g.arc(Math.cos(a) * r * 0.37, Math.sin(a) * r * 0.37, r * 0.65, 0, 7);
    g.fill();
  }
  g.restore();
}
