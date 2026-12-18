// @ts-check
import { paintVehicleDamage } from './vehicle-damage-art.js';
import { carSprite, paintCar, tone } from './car-sprites.js';
import { SPRITE_FOR_MODEL, drawSprite } from './vehicle-sprites.js';
import { drawLivery, drawPoliceMarks } from './fleet.js';
import { drawRider } from './riders.js';
// Original top-down vector vehicles, dimensions in metres.
export const models = {
  hatch: [3.8, 1.72, 0.28],
  sedan: [4.55, 1.82, 0.25],
  suv: [4.7, 1.95, 0.36],
  pickup: [4.95, 1.95, 0.24],
  van: [4.9, 1.95, 0.18],
  compact: [3.35, 1.62, 0.38],
  wagon: [4.6, 1.82, 0.2],
  sport: [4.25, 1.85, 0.4],
  moto: [2.1, 0.75, 0.3],
  scooter: [1.85, 0.72, 0.35],
  convertible: [4.1, 1.8, 0.36],
  coupe: [4.4, 1.85, 0.34],
  minivan: [4.65, 1.85, 0.27],
  taxi: [4.55, 1.8, 0.25],
  police: [4.7, 1.95, 0.36],
  delivery: [5.8, 2.15, 0.18],
  boxtruck: [8, 2.45, 0.15],
  flatbed: [8.5, 2.45, 0.14],
  dump: [7.5, 2.45, 0.16],
  tanker: [9, 2.5, 0.2],
  semi: [13.5, 2.5, 0.13],
  cruiser: [2.35, 0.82, 0.3],
  sportbike: [2.05, 0.75, 0.32],
  trail: [2.25, 0.8, 0.3],
  bike: [1.75, 0.62, 0.3],
};
export function chooseModel(moto, r = Math.random(), road = null) {
  const list = moto
    ? ['moto', 'moto', 'moto', 'sportbike', 'cruiser', 'trail', 'scooter', 'bike']
    : [
        'hatch',
        'hatch',
        'sedan',
        'sedan',
        'suv',
        'pickup',
        'van',
        'compact',
        'wagon',
        'sport',
        'coupe',
        'convertible',
        'minivan',
        'delivery',
        'taxi',
      ];
  if (
    !moto &&
    road &&
    road.w >= 8 &&
    /^(primary|secondary|tertiary|trunk|motorway)(_link)?$/.test(road.t?.highway || '')
  ) {
    list.push('boxtruck', 'flatbed', 'dump', 'tanker');
    if (road.w >= 10) list.push('semi');
  }
  return list[Math.min(list.length - 1, Math.floor(r * list.length))];
}
/** Motos e bicicletas (o piloto aparece, sai de lado ao ser roubado). */
export const isTwoWheel = (m) =>
  ['moto', 'scooter', 'cruiser', 'sportbike', 'trail', 'bike'].includes(m);
export const isHeavy = (m) => ['boxtruck', 'flatbed', 'dump', 'tanker', 'semi'].includes(m);
export function vehicleSize(m) {
  return models[m] || models.sedan;
}
export function modelAllowed(m, r) {
  if (!isHeavy(m)) return true;
  return (
    r?.w >= (m === 'semi' ? 10 : 8) &&
    /^(primary|secondary|tertiary|trunk|motorway)(_link)?$/.test(r.t?.highway || '')
  );
}
export function vehicleGap(a, b) {
  return (
    (a.bus ? 11 : vehicleSize(a.model)[0]) / 2 + (b.bus ? 11 : vehicleSize(b.model)[0]) / 2 + 1.5
  );
}
// Cores das áreas de operação da SPTrans (1 Noroeste … 8 Oeste); Guaianases e Lajeado ficam
// nas áreas 3 (amarelo) e 4 (vermelho).
const areaColors = {
  1: '#9aca3c',
  2: '#1b3f8b',
  3: '#f7c600',
  4: '#d21f2b',
  5: '#1f7a3d',
  6: '#3fa9e0',
  7: '#8a1e41',
  8: '#f08a1c',
};
export function busColor(route = {}, variant = 0) {
  const line = String(route.line || '')
    .trim()
    .toUpperCase();
  if (/^3063[-/ ]?10$/.test(line)) return variant % 2 ? areaColors['4'] : areaColors['3'];
  const c = String(route.routeColor || '').replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(c) && !['FFFFFF', '000000'].includes(c.toUpperCase())) return '#' + c;
  return areaColors[line[0]] || '#777e80';
}
function rect(g, x, y, w, h, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  g.fill();
}
export function drawRoadVehicle(
  g,
  X,
  Y,
  a,
  color,
  model = 'sedan',
  player = false,
  zoom = 5,
  condition = null,
  time = 0,
  pitch = 0,
  livery = null,
  rider = null,
) {
  const [L, W, R] = models[model] || models.sedan;
  const tilt = Math.max(-0.3, Math.min(0.3, Number.isFinite(pitch) ? pitch : 0));
  g.save();
  g.translate(X, Y);
  if (player) {
    g.strokeStyle = '#fff';
    g.lineWidth = 1 / zoom;
    g.beginPath();
    g.arc(0, 0, 3, 0, 7);
    g.stroke();
  }
  g.rotate(a);
  // Ladeira: a ponta mais alta do carro se descola do chão, então a sombra escorrega para o
  // lado baixo e se alonga; visto de cima, o carro inclinado fica um pouco mais curto.
  rect(
    g,
    -L / 2 + 0.25 - tilt * L * 0.7 - Math.abs(tilt) * L * 0.3,
    -W / 2 + 0.3,
    L * (1 + Math.abs(tilt) * 0.6),
    W,
    0.25,
    '#121a2055',
  );
  if (tilt) g.scale(1 - Math.abs(tilt) * 0.55, 1);
  // Sprite desenhado por artista, quando a folha tem esse modelo; senão, o vetor abaixo.
  const spriteName = SPRITE_FOR_MODEL[model];
  if (spriteName && drawSprite(g, spriteName, color, L, W * 1.2)) {
    if (livery) drawLivery(g, livery, model, L, W);
    if (model === 'police') drawPoliceMarks(g, L, W, time);
    if (rider) drawRider(g, rider, L, model);
    paintVehicleDamage(g, L, W, model, condition, time);
    pitchShade(g, L, W, tilt);
    g.restore();
    return;
  }
  if (isTwoWheel(model)) {
    drawMoto(g, L, W, color, model);
    paintVehicleDamage(g, L, W, model, condition, time);
    pitchShade(g, L, W, tilt);
    g.restore();
    return;
  }
  if (isHeavy(model) || model === 'delivery') {
    drawCargo(g, L, W, color, model);
    if (livery) drawLivery(g, livery, model, L, W);
    paintVehicleDamage(g, L, W, model, condition, time);
    pitchShade(g, L, W, tilt);
    g.restore();
    return;
  }
  const sprite = carSprite(model, L, W, color);
  if (sprite) g.drawImage(sprite.c, sprite.x, sprite.y, sprite.w, sprite.h);
  else paintCar(g, model, L, W, color);
  paintVehicleDamage(g, L, W, model, condition, time);
  pitchShade(g, L, W, tilt);
  g.restore();
}
/**
 * Luz de cima: na ladeira a ponta mais alta do carro fica mais clara e a mais baixa mais escura.
 * @param {CanvasRenderingContext2D} g
 * @param {number} L
 * @param {number} W
 * @param {number} tilt inclinação no sentido do carro (positiva = subindo)
 */
export function pitchShade(g, L, W, tilt) {
  const k = Math.min(1, Math.abs(tilt) / 0.15);
  if (k < 0.08 || typeof g.createLinearGradient !== 'function') return;
  const up = Math.sign(tilt),
    grad = g.createLinearGradient((-up * L) / 2, 0, (up * L) / 2, 0);
  grad.addColorStop(0, `rgba(10,14,18,${(0.42 * k).toFixed(3)})`);
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(255,250,235,${(0.36 * k).toFixed(3)})`);
  rect(g, -L / 2, -W / 2, L, W, 0.3, grad);
}
/**
 * Moto vista de cima com piloto: pneus, tanque com brilho, banco, guidão com retrovisores,
 * jaqueta e capacete com viseira.
 * @param {CanvasRenderingContext2D} g
 */
function drawMoto(g, L, W, color, model) {
  const scooter = model === 'scooter';
  rect(g, L / 2 - 0.55, -0.09, 0.55, 0.18, 0.08, '#111619');
  rect(g, -L / 2, -0.1, 0.6, 0.2, 0.09, '#111619');
  g.fillStyle = '#3d4549';
  g.fillRect(-L * 0.28, -0.05, L * 0.62, 0.1);
  const body = g.createLinearGradient(0, -W * 0.38, 0, W * 0.38);
  body.addColorStop(0, tone(color, -0.35));
  body.addColorStop(0.45, tone(color, 0.25));
  body.addColorStop(1, tone(color, -0.4));
  if (scooter) rect(g, -L * 0.36, -W * 0.36, L * 0.78, W * 0.72, 0.2, body);
  else {
    rect(g, L * 0.02, -W * 0.3, L * 0.26, W * 0.6, 0.16, body); // tanque
    rect(g, -L * 0.36, -W * 0.18, L * 0.22, W * 0.36, 0.08, body); // rabeta
  }
  rect(g, -L * 0.2, -W * 0.2, L * 0.26, W * 0.4, 0.1, '#1d2428'); // banco
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(L * 0.06, -W * 0.12, L * 0.16, 0.04);
  // guidão e retrovisores
  g.strokeStyle = '#2b3337';
  g.lineWidth = 0.06;
  g.beginPath();
  g.moveTo(L * 0.3, -W * 0.5);
  g.lineTo(L * 0.34, 0);
  g.lineTo(L * 0.3, W * 0.5);
  g.stroke();
  for (const sd of [-1, 1]) rect(g, L * 0.32, sd * W * 0.55 - 0.05, 0.08, 0.1, 0.03, '#9aa6ab');
  rect(g, L / 2 - 0.12, -0.08, 0.1, 0.16, 0.04, '#fff3cb');
  rect(g, -L / 2 + 0.02, -0.06, 0.06, 0.12, 0.03, '#d23a3d');
  // piloto: ombros, braços e capacete
  g.fillStyle = '#2c3540';
  g.beginPath();
  g.ellipse(-L * 0.05, 0, 0.17, W * 0.42, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#2c3540';
  g.lineWidth = 0.09;
  g.beginPath();
  for (const sd of [-1, 1]) {
    g.moveTo(-L * 0.02, sd * W * 0.32);
    g.lineTo(L * 0.28, sd * W * 0.44);
  }
  g.stroke();
  const helmet = g.createRadialGradient(0.02, -0.06, 0.02, 0, 0, 0.19);
  helmet.addColorStop(0, tone(color, 0.45));
  helmet.addColorStop(1, tone(color, -0.35));
  g.fillStyle = helmet;
  g.beginPath();
  g.arc(0, 0, 0.17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#151d22';
  g.beginPath();
  g.arc(0.03, 0, 0.13, -0.9, 0.9);
  g.closePath();
  g.fill();
}
/** Brilho de teto para ônibus e caminhões. */
function roofSheen(g, x, y, w, h) {
  const s = g.createLinearGradient(0, y, 0, y + h);
  s.addColorStop(0, 'rgba(0,0,0,0.22)');
  s.addColorStop(0.35, 'rgba(255,255,255,0.14)');
  s.addColorStop(0.6, 'rgba(255,255,255,0.04)');
  s.addColorStop(1, 'rgba(0,0,0,0.26)');
  rect(g, x, y, w, h, 0.2, s);
}
export function drawUrbanBus(g, b) {
  const L = 11,
    W = 2.6,
    c = busColor(b.route, b.paintVariant || 0);
  g.save();
  g.translate(b.x, b.y);
  g.rotate(b.r.angle);
  rect(g, -5.2, -1, 11, 2.6, 0.25, '#18252677');
  // Ônibus desenhado por artista, com o teto tingido na cor da área da SPTrans.
  if (drawSprite(g, 'bus', c, L, W * 1.12, 0.95)) {
    g.fillStyle = '#e8eae3';
    g.fillRect(-1.2, -0.42, 2.4, 0.84);
    g.fillStyle = '#202e37';
    g.font = 'bold .55px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(b.route?.line || '').slice(0, 8), 0, 0, 2.3);
    paintVehicleDamage(g, L, W, 'bus', b.condition, b.damageTime || 0);
    g.restore();
    return;
  }
  for (const x of [-3.5, 3.5])
    for (const y of [-1.43, 1.16]) rect(g, x - 0.55, y, 1.1, 0.27, 0.06, '#20272c');
  rect(g, -L / 2, -W / 2, L, W, 0.27, '#cbd0d0');
  rect(g, -5.4, -1.25, 10.8, 0.42, 0.1, c);
  rect(g, -5.4, 0.83, 10.8, 0.42, 0.1, c);
  rect(g, -5.45, -1.15, 1.15, 2.3, 0.15, c);
  rect(g, 4.3, -1.12, 1.05, 2.24, 0.14, '#203a49');
  for (let x = -4; x < 4; x += 1.3) {
    rect(g, x, -0.91, 0.95, 0.32, 0.04, '#294550');
    rect(g, x, 0.59, 0.95, 0.32, 0.04, '#294550');
  }
  for (const x of [-2.7, 2.6]) {
    g.fillStyle = '#121e28';
    g.fillRect(x, 0.81, 0.65, 0.42);
    g.fillStyle = '#9eafb5';
    g.fillRect(x + 0.3, 0.81, 0.04, 0.42);
  }
  rect(g, -1.8, -0.48, 3.6, 0.96, 0.16, '#a6afb0');
  for (let x = -1.5; x < 1.6; x += 0.18) {
    g.fillStyle = '#68787c';
    g.fillRect(x, -0.32, 0.055, 0.64);
  }
  g.fillStyle = '#e8eae3';
  g.fillRect(3.3, -0.45, 0.55, 0.9);
  g.fillStyle = '#202e37';
  g.font = 'bold .55px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(b.route?.line || '').slice(0, 8), 1.2, 0, 2.5);
  for (const y of [-0.9, 0.65]) {
    rect(g, 5.26, y, 0.17, 0.25, 0.04, '#fff2c2');
    rect(g, -5.45, y, 0.13, 0.25, 0.04, '#d33836');
  }
  roofSheen(g, -L / 2, -W / 2, L, W);
  paintVehicleDamage(g, L, W, 'bus', b.condition, b.damageTime || 0);
  g.restore();
}

function drawCargo(g, L, W, c, m) {
  const cab = m === 'delivery' ? 2.1 : 2.5,
    back = -L / 2 + 0.15,
    end = L / 2 - cab - 0.18,
    len = end - back;
  for (const x of [L / 2 - 0.7, back + 0.8, back + 1.7, ...(m === 'semi' ? [end - 0.7] : [])])
    for (const y of [-W / 2 - 0.07, W / 2 - 0.23]) rect(g, x - 0.36, y, 0.72, 0.3, 0.06, '#161e22');
  rect(g, -L / 2, -W / 2, L, W, 0.13, '#20292d');
  const body = g.createLinearGradient(0, -W / 2, 0, W / 2);
  body.addColorStop(0, '#dce0e1');
  body.addColorStop(0.4, c);
  body.addColorStop(1, '#465057');
  rect(g, end + 0.15, -W / 2 + 0.05, cab, W - 0.1, 0.22, body);
  rect(g, L / 2 - 0.65, -W * 0.39, 0.45, W * 0.78, 0.12, '#9bb7c6');
  rect(g, end + 0.35, -W * 0.36, cab - 1, W * 0.72, 0.12, c);
  for (const s of [-1, 1]) {
    rect(g, L / 2 - 0.18, s * W * 0.33 - 0.12, 0.13, 0.24, 0.04, '#fff4cd');
    rect(g, end + 0.65, s * W * 0.53 - 0.09, 0.25, 0.18, 0.04, '#202d33');
    rect(g, back - 0.08, s * W * 0.35 - 0.1, 0.14, 0.2, 0.04, '#dc393c');
  }
  if (m === 'tanker') {
    const q = g.createLinearGradient(0, -W * 0.45, 0, W * 0.45);
    q.addColorStop(0, '#73878e');
    q.addColorStop(0.35, '#e1e5e5');
    q.addColorStop(0.65, '#b9c3c6');
    q.addColorStop(1, '#5e7078');
    rect(g, back, -W * 0.45, len, W * 0.9, 0.5, q);
    for (let x = back + 0.6; x < end - 0.3; x += 1.5) rect(g, x, -0.22, 0.4, 0.44, 0.12, '#7a8c91');
  } else {
    rect(
      g,
      back,
      -W * 0.46,
      len,
      W * 0.92,
      0.13,
      m === 'dump' ? '#c49351' : m === 'flatbed' ? '#66594a' : c,
    );
    if (m === 'dump' || m === 'flatbed') {
      rect(g, back + 0.16, -W * 0.36, len - 0.32, W * 0.72, 0.06, '#655e50');
      for (let x = back + 0.4; x < end - 0.2; x += 0.45) {
        g.fillStyle = '#938575';
        g.fillRect(x, -W * 0.32, 0.055, W * 0.64);
      }
    } else {
      rect(
        g,
        back + 0.12,
        -W * 0.39,
        len - 0.24,
        W * 0.78,
        0.08,
        m === 'delivery' ? '#e9e8e2' : '#aebac2',
      );
      for (let x = back + 0.35; x < end - 0.3; x += 0.36) {
        g.fillStyle = '#ffffff66';
        g.fillRect(x, -W * 0.37, 0.055, W * 0.74);
      }
    }
  }
  roofSheen(g, -L / 2, -W / 2, L, W);
  if (m === 'semi') {
    g.fillStyle = '#30393f';
    g.fillRect(end - 0.06, -W * 0.45, 0.23, W * 0.9);
  }
}
export const reservedWaterModels = [
  'lancha',
  'iate',
  'barco de serviço',
  'navio de passageiros',
  'navio cargueiro',
];
