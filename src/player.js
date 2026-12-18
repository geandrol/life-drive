// @ts-check
// Walking controls and simple collision geometry, in world metres.
export function walkingVector(dx, dy, speed, dt) {
  const n = Math.hypot(dx, dy);
  return n
    ? { dx: (dx / n) * speed * dt, dy: (dy / n) * speed * dt, angle: Math.atan2(dy, dx) }
    : { dx: 0, dy: 0, angle: null };
}
export function pointInPolygon(x, y, p) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      hit = !hit;
  }
  return hit;
}
/**
 * Teste rápido e exato: um ponto fora da caixa [minX, minY, maxX, maxY] ampliada por r
 * não pode estar dentro nem a menos de r do polígono. Use antes de nearPolygon.
 * @param {number[]} box
 */
export function nearBox(box, x, y, r = 0.35) {
  return x >= box[0] - r && y >= box[1] - r && x <= box[2] + r && y <= box[3] + r;
}
export function nearPolygon(x, y, p, r = 0.35) {
  if (pointInPolygon(x, y, p)) return true;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < r) return true;
  }
  return false;
}
export function exitPosition(car, canWalk) {
  for (const side of [1, -1])
    for (const d of [1.6, 2, 2.5]) {
      const x = car.x - Math.sin(car.a) * d * side,
        y = car.y + Math.cos(car.a) * d * side;
      if (canWalk(x, y)) return { x, y };
    }
  return null;
}
export function drawPlayer(g, x, y, a, phase, zoom) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#f8e07a';
  g.lineWidth = 1.5 / zoom;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.stroke();
  g.rotate(a);
  g.fillStyle = '#18252566';
  g.beginPath();
  g.ellipse(0.1, 0.18, 0.48, 0.34, 0, 0, 7);
  g.fill();
  const s = Math.sin(phase) * 0.22;
  g.fillStyle = '#263343';
  g.fillRect(-0.42 + s, -0.23, 0.4, 0.16);
  g.fillRect(-0.42 - s, 0.08, 0.4, 0.16);
  g.fillStyle = '#e5b638';
  g.beginPath();
  g.ellipse(-0.06, 0, 0.35, 0.31, 0, 0, 7);
  g.fill();
  g.fillStyle = '#c99268';
  g.beginPath();
  g.arc(0.25, 0, 0.2, 0, 7);
  g.fill();
  g.restore();
}
