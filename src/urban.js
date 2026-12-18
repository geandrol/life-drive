// @ts-check
import { logoFor } from './logos.js';
import { storeStyle } from './storefront.js';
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
  // Cores e símbolo pelo tipo/subtipo (storefront.js); nome do OSM ou, sem nome,
  // um nome fictício por tipo (lojas) ou o nome do tipo (padaria, escola…).
  const style = storeStyle(o),
    b = brands[o.kind[0]],
    name = o.brand || (o.named ? o.name : null),
    fallback = o.sub ? style.label : b ? b[0] : civic[o.kind[0]] ? o.name : style.label;
  return {
    name: name || fallback,
    brand: name,
    bg: style.bg,
    fg: style.fg,
    symbol: style.symbol,
    fiction: !name && !!b && !o.sub,
  };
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
    best.signPlace = o;
    o.roofSign = true;
  }
}
/**
 * Letreiro junto à porta para estabelecimentos que ficaram sem letreiro no telhado:
 * alinhado à parede da fachada, recuado para dentro do prédio e reduzido até caber.
 * Rode depois de attachInteriors (precisa da porta).
 * @param {any[]} places
 */
export function attachDoorSigns(places) {
  for (const o of places) {
    const b = o.interior?.building,
      door = o.interior?.door;
    if (!b || !door || b.sign || o.kind[0] === 'house') continue;
    const ux = Math.cos(door.angle),
      uy = Math.sin(door.angle),
      [nx, ny] = door.n;
    for (const scale of [1, 0.8, 0.62, 0.48]) {
      const w = 9 * scale,
        h = 2.4 * scale,
        back = h / 2 + 1.8,
        center = [door.mid[0] - nx * back, door.mid[1] - ny * back];
      const corners = [-1, 1].flatMap((i) =>
        [-1, 1].map((j) => [
          center[0] + (ux * i * w) / 2 + (nx * j * h) / 2,
          center[1] + (uy * i * w) / 2 + (ny * j * h) / 2,
        ]),
      );
      if (!corners.every((c) => insidePoly(c, b.p))) continue;
      // texto sempre de pé
      let angle = door.angle;
      if (angle > Math.PI / 2) angle -= Math.PI;
      if (angle <= -Math.PI / 2) angle += Math.PI;
      b.sign = { ...signage(o), center, w, h, angle };
      b.signPlace = o;
      o.roofSign = true;
      break;
    }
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
    case 'coin':
      g.arc(0, 0, 0.43, 0, Math.PI * 2);
      g.stroke();
      g.font = 'bold 0.6px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('$', 0, 0.03);
      return;
    case 'P':
      g.font = 'bold 0.95px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('P', 0, 0.05);
      return;
    case 'bread':
      g.ellipse(0, 0.05, 0.48, 0.3, 0, 0, Math.PI * 2);
      g.moveTo(-0.2, -0.18);
      g.lineTo(-0.08, 0.25);
      g.moveTo(0.05, -0.22);
      g.lineTo(0.17, 0.22);
      break;
    case 'meat':
      g.ellipse(-0.08, 0, 0.36, 0.28, -0.4, 0, Math.PI * 2);
      g.moveTo(0.2, 0.15);
      g.lineTo(0.45, 0.4);
      break;
    case 'brick':
      g.rect(-0.46, -0.3, 0.92, 0.6);
      g.moveTo(-0.46, 0);
      g.lineTo(0.46, 0);
      g.moveTo(0, -0.3);
      g.lineTo(0, 0);
      g.moveTo(-0.23, 0);
      g.lineTo(-0.23, 0.3);
      g.moveTo(0.23, 0);
      g.lineTo(0.23, 0.3);
      break;
    case 'shirt':
      g.moveTo(-0.2, -0.42);
      g.lineTo(-0.48, -0.25);
      g.lineTo(-0.36, 0);
      g.lineTo(-0.25, -0.06);
      g.lineTo(-0.25, 0.45);
      g.lineTo(0.25, 0.45);
      g.lineTo(0.25, -0.06);
      g.lineTo(0.36, 0);
      g.lineTo(0.48, -0.25);
      g.lineTo(0.2, -0.42);
      g.quadraticCurveTo(0, -0.25, -0.2, -0.42);
      break;
    case 'shield':
      g.moveTo(0, -0.48);
      g.lineTo(0.42, -0.3);
      g.quadraticCurveTo(0.4, 0.25, 0, 0.5);
      g.quadraticCurveTo(-0.4, 0.25, -0.42, -0.3);
      g.closePath();
      break;
    case 'key':
      g.arc(-0.22, 0, 0.22, 0, Math.PI * 2);
      g.moveTo(0, 0);
      g.lineTo(0.48, 0);
      g.moveTo(0.34, 0);
      g.lineTo(0.34, 0.18);
      break;
    case 'glasses':
      g.arc(-0.24, 0.05, 0.19, 0, Math.PI * 2);
      g.moveTo(0.43, 0.05);
      g.arc(0.24, 0.05, 0.19, 0, Math.PI * 2);
      g.moveTo(-0.05, 0.02);
      g.lineTo(0.05, 0.02);
      break;
    case 'scissors':
      g.arc(-0.25, 0.3, 0.15, 0, Math.PI * 2);
      g.moveTo(0.4, 0.3);
      g.arc(0.25, 0.3, 0.15, 0, Math.PI * 2);
      g.moveTo(-0.15, 0.18);
      g.lineTo(0.3, -0.48);
      g.moveTo(0.15, 0.18);
      g.lineTo(-0.3, -0.48);
      break;
    case 'mail':
      g.rect(-0.46, -0.3, 0.92, 0.6);
      g.moveTo(-0.46, -0.3);
      g.lineTo(0, 0.08);
      g.lineTo(0.46, -0.3);
      break;
    case 'sofa':
      g.rect(-0.42, -0.1, 0.84, 0.35);
      g.moveTo(-0.32, -0.1);
      g.lineTo(-0.32, -0.35);
      g.lineTo(0.32, -0.35);
      g.lineTo(0.32, -0.1);
      g.moveTo(-0.42, 0.25);
      g.lineTo(-0.42, 0.4);
      g.moveTo(0.42, 0.25);
      g.lineTo(0.42, 0.4);
      break;
    case 'people':
      g.arc(-0.2, -0.22, 0.14, 0, Math.PI * 2);
      g.moveTo(0.34, -0.22);
      g.arc(0.2, -0.22, 0.14, 0, Math.PI * 2);
      g.moveTo(-0.44, 0.42);
      g.quadraticCurveTo(-0.2, -0.05, 0.04, 0.42);
      g.moveTo(-0.04, 0.42);
      g.quadraticCurveTo(0.2, -0.05, 0.44, 0.42);
      break;
    case 'cup':
      g.rect(-0.32, -0.25, 0.5, 0.6);
      g.moveTo(0.18, -0.1);
      g.quadraticCurveTo(0.45, -0.05, 0.18, 0.2);
      g.moveTo(-0.15, -0.45);
      g.lineTo(-0.1, -0.33);
      g.moveTo(0.02, -0.45);
      g.lineTo(0.07, -0.33);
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
  if (s.angle) g.rotate(s.angle);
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
