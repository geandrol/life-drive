// @ts-check
export const mapIcons = Object.freeze({
  house: '🏠',
  market: '🛒',
  pharmacy: '💊',
  fuel: '⛽',
  repair: '🔧',
  food: '🍔',
  bank: '🏦',
  health: '🏥',
  church: '⛪',
  school: '🏫',
  shop: '🛍️',
  parking: '🅿️',
  station: '🚆',
  bus: '🚏',
  car: '🚗',
  player: '📍',
});
export function drawMapIcon(g, p, z, type, label = '', color = '#c9d5cc', size = 18) {
  g.save();
  g.translate(...p);
  g.scale(1 / z, 1 / z);
  g.fillStyle = '#182823ef';
  g.strokeStyle = color;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(0, 0, size / 2 + 3, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText(mapIcons[type] || '📌', 0, 0);
  if (label) {
    g.font = '11px system-ui';
    const w = g.measureText(label).width;
    g.fillStyle = '#182823ed';
    g.fillRect(-w / 2 - 4, -size / 2 - 19, w + 8, 15);
    g.fillStyle = '#fff';
    g.fillText(label, 0, -size / 2 - 11);
  }
  g.restore();
}
