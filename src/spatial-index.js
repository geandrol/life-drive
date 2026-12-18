// @ts-check
// Static point index: each object belongs to exactly one cell.
export function pointIndex(items, point, size = 128) {
  const cells = new Map();
  for (const item of items) {
    const p = point(item);
    if (!p || !p.every(Number.isFinite)) continue;
    const k = Math.floor(p[0] / size) + ',' + Math.floor(p[1] / size);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(item);
  }
  return { cells, size, point };
}
export function nearby(index, x, y, r) {
  const out = [],
    { cells, size, point } = index;
  for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++)
    for (let j = Math.floor((y - r) / size); j <= Math.floor((y + r) / size); j++)
      for (const o of cells.get(i + ',' + j) || []) {
        const p = point(o);
        if (Math.abs(p[0] - x) <= r && Math.abs(p[1] - y) <= r) out.push(o);
      }
  return out;
}
export function pixelRatio(native, quality = 'auto', adaptive = 1.5) {
  return Math.min(native || 1, quality === 'high' ? 2 : quality === 'low' ? 1 : adaptive);
}
export function adaptiveRatio(current, ms) {
  return ms > 24 ? Math.max(1, current - 0.15) : ms < 13 ? Math.min(1.75, current + 0.05) : current;
}
