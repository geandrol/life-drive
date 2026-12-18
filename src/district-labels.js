// @ts-check
// District label anchors derived from individual OSM district polygons, not the combined boundary.
export function districtLabels(data, project) {
  const result = [];
  for (const district of data.districts || []) {
    const name = district.tags?.name;
    if (!name) continue;
    const parts = (district.members || [])
      .filter((m) => m.role === 'outer' && m.geometry?.length > 1)
      .map((m) => m.geometry.map(project));
    const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1;
    while (parts.length) {
      const ring = parts.shift();
      while (!same(ring[0], ring.at(-1))) {
        const end = ring.at(-1),
          i = parts.findIndex((p) => same(end, p[0]) || same(end, p.at(-1)));
        if (i < 0) break;
        const p = parts.splice(i, 1)[0];
        if (!same(end, p[0])) p.reverse();
        ring.push(...p.slice(1));
      }
      if (!same(ring[0], ring.at(-1))) continue;
      let area = 0,
        cx = 0,
        cy = 0;
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1],
          b = ring[i],
          k = a[0] * b[1] - b[0] * a[1];
        area += k;
        cx += (a[0] + b[0]) * k;
        cy += (a[1] + b[1]) * k;
      }
      if (Math.abs(area) < 1) continue;
      /** @param {number[]} point */
      const inside = ([x, y]) => {
        let yes = false;
        for (let i = 1; i < ring.length; i++) {
          const a = ring[i - 1],
            b = ring[i];
          if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
            yes = !yes;
        }
        return yes;
      };
      let p = [cx / (3 * area), cy / (3 * area)];
      if (!inside(p)) {
        const center = p;
        const candidates = [];
        const box = ring.reduce(
          (b, [x, y]) => [
            Math.min(b[0], x),
            Math.min(b[1], y),
            Math.max(b[2], x),
            Math.max(b[3], y),
          ],
          [Infinity, Infinity, -Infinity, -Infinity],
        );
        for (let i = 1; i < 30; i++)
          for (let j = 1; j < 30; j++) {
            const q = [
              box[0] + ((box[2] - box[0]) * i) / 30,
              box[1] + ((box[3] - box[1]) * j) / 30,
            ];
            if (inside(q)) candidates.push(q);
          }
        candidates.sort(
          (a, b) =>
            Math.hypot(a[0] - center[0], a[1] - center[1]) -
            Math.hypot(b[0] - center[0], b[1] - center[1]),
        );
        p = candidates[0];
        if (!p) continue;
      }
      result.push({ name, p, area: Math.abs(area) });
    }
  }
  const unique = new Map();
  for (const d of result.sort((a, b) => b.area - a.area))
    if (!unique.has(d.name)) unique.set(d.name, d);
  return [...unique.values()];
}
export function districtLabelOpacity(zoom, overviewZoom) {
  return Math.max(0, Math.min(1, (2.4 - zoom / overviewZoom) / 0.65));
}
