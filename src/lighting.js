// @ts-check
import { buildingHeight } from './camera-tilt.js';
// Direction points away from the sun, in world metres. Shared by future day/night cycle.
export function sunlight(azimuth = 125, elevation = 52) {
  const a = (azimuth * Math.PI) / 180,
    e = (Math.max(12, Math.min(89, elevation)) * Math.PI) / 180;
  return { dx: Math.sin(a) / Math.tan(e), dy: -Math.cos(a) / Math.tan(e), alpha: 0.23 };
}
export function shadowOffset(height, light = sunlight()) {
  return [height * light.dx, height * light.dy];
}
function polygon(g, p, dx = 0, dy = 0) {
  g.moveTo(p[0][0] + dx, p[0][1] + dy);
  for (let i = 1; i < p.length; i++) g.lineTo(p[i][0] + dx, p[i][1] + dy);
  g.closePath();
}
export function castBuildingShadow(g, o, light = sunlight()) {
  const p = o.p;
  if (p.length < 3) return;
  const [dx, dy] = shadowOffset(buildingHeight(o.t), light);
  g.beginPath();
  polygon(g, p, dx, dy);
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    const cross = (b[0] - a[0]) * dy - (b[1] - a[1]) * dx;
    if (Math.abs(cross) < 1e-8) continue;
    const quad = [a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]];
    polygon(g, cross > 0 ? quad : [...quad].reverse());
  }
  g.fill();
}
export function drawBuildingShadows(g, buildings, light = sunlight()) {
  g.save();
  g.fillStyle = '#202c36';
  g.globalAlpha = light.alpha;
  for (const o of buildings) castBuildingShadow(g, o, light);
  g.restore();
}
export function drawObjectShadow(g, x, y, angle, length, width, height, light = sunlight()) {
  const [dx, dy] = shadowOffset(height, light);
  g.save();
  g.translate(x + dx * 0.65, y + dy * 0.65);
  g.rotate(angle);
  g.fillStyle = '#233039';
  g.globalAlpha = light.alpha * 0.85;
  g.beginPath();
  g.ellipse(0, 0, length * 0.54, width * 0.55, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
export function drawPoleShadow(g, p, light = sunlight()) {
  const h = p.type === 'lamp' ? 5 : p.type === 'utility' ? 6 : 0;
  if (!h) return;
  const [dx, dy] = shadowOffset(h, light);
  g.save();
  g.strokeStyle = '#233039';
  g.globalAlpha = light.alpha;
  g.lineWidth = 0.18;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(p.x, p.y);
  g.lineTo(p.x + dx, p.y + dy);
  g.stroke();
  g.restore();
}
export function drawAmbientLight(g, W, H) {
  g.save();
  const v = g.createLinearGradient(0, 0, W, H);
  v.addColorStop(0, 'rgba(255,231,183,.055)');
  v.addColorStop(0.55, 'rgba(255,246,213,.015)');
  v.addColorStop(1, 'rgba(32,53,75,.075)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  g.restore();
}
