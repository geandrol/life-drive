// @ts-check
// Precompute terrain illumination and contours once per imported DEM.
export function hillshade(gx, gy) {
  const norm = Math.hypot(gx, gy, 1);
  return Math.max(-1, Math.min(1, ((gx + gy) * 0.5 + 0.7071) / norm - 0.7071));
}
export function contourSegments(t, interval = 10) {
  if (!t) return [];
  const out = [];
  for (let j = 0; j < t.height - 1; j++)
    for (let i = 0; i < t.width - 1; i++) {
      const k = j * t.width + i,
        z = [t.values[k], t.values[k + 1], t.values[k + t.width + 1], t.values[k + t.width]];
      if (!z.every(Number.isFinite)) continue;
      const x = t.x0 + i * t.step,
        y = t.y0 + j * t.step,
        p = [
          [x, y],
          [x + t.step, y],
          [x + t.step, y + t.step],
          [x, y + t.step],
        ];
      for (
        let h = Math.ceil(Math.min(...z) / interval) * interval;
        h < Math.max(...z);
        h += interval
      ) {
        const hits = [];
        for (let n = 0; n < 4; n++) {
          const m = (n + 1) % 4;
          if (z[n] > h === z[m] > h) continue;
          const f = (h - z[n]) / (z[m] - z[n]);
          hits.push([p[n][0] + f * (p[m][0] - p[n][0]), p[n][1] + f * (p[m][1] - p[n][1])]);
        }
        if (hits.length === 2) out.push({ a: hits[0], b: hits[1], h });
        else if (hits.length === 4) {
          const high = z.reduce((a, b) => a + b, 0) / 4 > h;
          if (high === z[0] > h) {
            out.push({ a: hits[0], b: hits[1], h }, { a: hits[2], b: hits[3], h });
          } else out.push({ a: hits[0], b: hits[3], h }, { a: hits[1], b: hits[2], h });
        }
      }
    }
  return out;
}
export function buildRelief(t) {
  const c = document.createElement('canvas');
  c.width = t.width;
  c.height = t.height;
  const g = c.getContext('2d'),
    im = g.createImageData(c.width, c.height);
  for (let j = 0; j < t.height; j++)
    for (let i = 0; i < t.width; i++) {
      const k = j * t.width + i,
        l = Math.max(0, i - 1),
        r = Math.min(t.width - 1, i + 1),
        u = Math.max(0, j - 1),
        d = Math.min(t.height - 1, j + 1),
        z = [
          t.values[j * t.width + l],
          t.values[j * t.width + r],
          t.values[u * t.width + i],
          t.values[d * t.width + i],
          t.values[k],
        ];
      if (!z.every(Number.isFinite)) continue;
      const s = hillshade((z[1] - z[0]) / ((r - l) * t.step), (z[3] - z[2]) / ((d - u) * t.step));
      const v = s < 0 ? 12 : 250;
      im.data.set([v, v, v, Math.min(185, Math.round(Math.abs(s) * 560))], k * 4);
    }
  g.putImageData(im, 0, 0);
  return { c, t, lines: contourSegments(t) };
}
export function drawShade(g, relief) {
  if (!relief) return;
  const { c, t } = relief;
  g.save();
  g.imageSmoothingEnabled = true;
  g.drawImage(c, t.x0 - t.step / 2, t.y0 - t.step / 2, t.width * t.step, t.height * t.step);
  g.restore();
}
export function drawContours(g, relief, scale) {
  if (!relief) return;
  g.save();
  for (const major of [false, true]) {
    g.beginPath();
    for (const s of relief.lines) {
      if ((s.h % 50 === 0) !== major) continue;
      g.moveTo(...s.a);
      g.lineTo(...s.b);
    }
    g.lineWidth = (major ? 0.9 : 0.45) / scale;
    g.strokeStyle = major ? '#f3c56ad9' : '#c5bd8c75';
    g.stroke();
  }
  g.restore();
}
