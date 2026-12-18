// @ts-check
export function damageMarker(state) {
  if (!Number.isFinite(state?.health)) return null;
  const health = Math.max(0, Math.min(100, state.health));
  return {
    health,
    label:
      (health === 100 ? 100 : health === 0 ? 0 : Math.max(1, Math.min(99, Math.round(health)))) +
      '%',
    color: health > 75 ? '#79d483' : health > 50 ? '#e5c452' : health > 25 ? '#f39a47' : '#f05e58',
  };
}
export function drawDamageMarker(
  g,
  x,
  y,
  zoom,
  state,
  { length = 4.55, width = 1.82, angle = 0, owned = false } = {},
) {
  const m = damageMarker(state);
  if (!m || (!owned && m.health === 100) || !Number.isFinite(zoom) || zoom <= 0) return;
  const extent = (Math.abs(Math.sin(angle)) * length + Math.abs(Math.cos(angle)) * width) / 2;
  g.save();
  g.translate(x, y - extent);
  g.scale(1 / zoom, 1 / zoom);
  const w = owned ? 48 : 38,
    h = owned ? 18 : 16,
    top = -h - 9;
  g.fillStyle = '#14201eee';
  g.beginPath();
  g.roundRect(-w / 2, top, w, h, 4);
  g.fill();
  g.strokeStyle = '#ffffff55';
  g.lineWidth = 0.7;
  g.stroke();
  g.font = 'bold ' + (owned ? 10 : 9) + 'px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = m.color;
  g.fillText(m.label, 0, top + 6);
  g.fillStyle = '#51605a';
  g.fillRect(-w / 2 + 4, top + h - 5, w - 8, 3);
  g.fillStyle = m.color;
  g.fillRect(-w / 2 + 4, top + h - 5, ((w - 8) * m.health) / 100, 3);
  g.strokeStyle = m.color;
  g.beginPath();
  g.moveTo(0, top + h);
  g.lineTo(0, -4);
  g.stroke();
  g.restore();
}
