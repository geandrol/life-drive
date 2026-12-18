// @ts-check
// Deterministic decorative art. All roof details clipped to the original OSM footprint.
const palettes = {
  home: ['#d9c2a1', '#c8a58b', '#d7d3b9', '#a9b8aa', '#c5b9cb', '#d1b18e', '#b3c7d1'],
  shop: ['#c0c8bc', '#b7c9ce', '#d7c6a1', '#b8b9ad'],
  block: ['#b4b0a3', '#c9c6bd', '#a8b1b5'],
  shed: ['#a5aaa7', '#a5b6b8', '#b8ada0'],
};
const roofs = {
  clay: ['#a9654b', '#b47a5c', '#a45542', '#c18c6d'],
  metal: ['#879ba1', '#a4a9a7', '#75878d', '#b3b6ac'],
  concrete: ['#a6a49a', '#b4b1a5', '#959b98', '#bdb8a9'],
  commercial: ['#7f9298', '#929c9d', '#a6aaa6', '#73878e'],
};
const hash = (n) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
const pick = (a, n) => a[n % a.length];
export function buildingStyle(o) {
  const t = o.t || {},
    seed = hash(Number(o.id) || Math.round(o.box[0] * 61 + o.box[1] * 83)),
    w = o.box[2] - o.box[0],
    h = o.box[3] - o.box[1],
    area = w * h;
  const kind = /warehouse|industrial|hangar|shed|garage/.test(t.building || '')
    ? 'shed'
    : o.sign || o.interiorPlace || t.shop || /retail|commercial|supermarket/.test(t.building || '')
      ? 'shop'
      : Number(t['building:levels']) >= 3 || /apartments|office/.test(t.building || '')
        ? 'block'
        : area > 650
          ? 'shed'
          : 'home';
  const roof = o.roof || 'concrete';
  return {
    seed,
    kind,
    roof,
    wall: pick(palettes[kind], seed),
    paint: pick(roofs[roof] || roofs.concrete, hash(seed + 1)),
    ridge: hash(seed + 2) % 2 === 0,
    tank: kind !== 'shed' && area > 30 && seed % 4 === 0,
    solar: area > 85 && seed % 17 === 0,
    area,
  };
}
function poly(g, p) {
  g.beginPath();
  p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
  g.closePath();
}
function stroke(g, x1, y1, x2, y2, color, w) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
export function visibleFacades(p) {
  let area = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const edges = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    if (dx * (area >= 0 ? 1 : -1) >= -0.25) continue;
    edges.push({ a, b, length: Math.hypot(dx, dy), depth: (a[1] + b[1]) / 2 });
  }
  return edges.sort((a, b) => a.depth - b.depth);
}
export function drawFacades(g, o, lift, zoom, style) {
  if (lift <= 0) return;
  for (const e of visibleFacades(o.p)) {
    const { a, b } = e,
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    g.save();
    g.transform(dx, dy, 0, -lift, a[0], a[1]);
    g.beginPath();
    g.rect(0, 0, 1, 1);
    g.clip();
    g.fillStyle = style.wall;
    g.fillRect(0, 0, 1, 1);
    g.fillStyle = '#37393122';
    g.fillRect(0, 0, 1, 0.13);
    g.fillStyle = '#ffffff35';
    g.fillRect(0, 0.86, 1, 0.14);
    if (zoom >= 3 && Math.abs(dx) * zoom > 11 && lift * zoom > 3) {
      const bays = Math.max(1, Math.min(12, Math.floor(e.length / 2.4))),
        rows = style.kind === 'block' ? Math.min(5, Math.max(2, Math.round(lift / 0.8))) : 1;
      for (let row = 0; row < rows; row++)
        for (let i = 0; i < bays; i++) {
          const u = (i + 0.16) / bays,
            w = 0.68 / bays,
            y = (row + 0.2) / rows,
            h = 0.57 / rows;
          const ground = row === 0;
          const garage =
            ground && style.kind === 'home' && i === 0 && bays >= 2 && style.seed % 3 === 0;
          const door =
            ground && i === 0 && !garage && style.kind !== 'block' && style.seed % 2 === 0;
          g.fillStyle = '#696c65';
          g.fillRect(u, garage || door ? 0.04 : y, w, garage || door ? 0.72 : h);
          g.fillStyle = garage
            ? '#626d70'
            : door
              ? '#735d49'
              : style.kind === 'shop'
                ? '#37596a'
                : '#465c65';
          g.fillRect(
            u + 0.05 / bays,
            garage || door ? 0.05 : y + 0.035 / rows,
            w - 0.1 / bays,
            garage || door ? 0.65 : h - 0.07 / rows,
          );
          if (garage || style.kind === 'shed') {
            for (let k = 1; k < 5; k++) {
              g.fillStyle = '#c9ceca55';
              g.fillRect(u, k * 0.12, w, 0.018);
            }
          } else if (!door) {
            g.fillStyle = '#c6dce199';
            g.fillRect(u + w * 0.18, y + h * 0.65, w * 0.64, 0.04 / rows);
            g.fillStyle = '#a9bdc1';
            g.fillRect(u + w * 0.47, y, 0.035 / bays, h);
          }
        }
    }
    g.restore();
  }
}
export function drawRoofDetails(g, o, zoom, style) {
  if (zoom < 2) return;
  const [x, y, X, Y] = o.box,
    w = X - x,
    h = Y - y;
  g.save();
  poly(g, o.p);
  g.clip();
  g.fillStyle = style.paint + '55';
  g.fillRect(x, y, w, h);
  if (zoom >= 3) {
    const step = style.roof === 'clay' ? 0.65 : style.roof === 'concrete' ? 2.5 : 0.8;
    const max = 160;
    let n = 0;
    for (let i = 0; i < (style.ridge ? h : w) && n++ < max; i += step) {
      if (style.ridge) stroke(g, x, y + i, X, y + i, '#2c302b29', 0.065);
      else stroke(g, x + i, y, x + i, Y, '#2c302b29', 0.065);
    }
    if (style.roof === 'clay' && w > 3 && h > 3) {
      g.fillStyle = '#ffffff12';
      if (style.ridge) g.fillRect(x, y, w, h / 2);
      else g.fillRect(x, y, w / 2, h);
      if (style.ridge) stroke(g, x, y + h / 2, X, y + h / 2, '#754d3f', 0.22);
      else stroke(g, x + w / 2, y, x + w / 2, Y, '#754d3f', 0.22);
    }
    if (style.roof === 'concrete') {
      g.strokeStyle = '#ded8c080';
      g.lineWidth = 0.25;
      poly(g, o.p);
      g.stroke();
    }
    if (style.kind === 'shed' || style.kind === 'shop') {
      g.fillStyle = '#dbe2dd77';
      if (w > 5 && h > 5)
        for (let i = 0; i < Math.min(4, Math.floor(w / 4)); i++)
          g.fillRect(x + 1 + i * 3, y + h * 0.35, 1.2, Math.min(3, h * 0.25));
    }
    if (style.tank && w > 4 && h > 4) {
      const tx = x + w * 0.72,
        ty = y + h * 0.3;
      g.fillStyle = '#272f2c66';
      g.beginPath();
      g.ellipse(tx + 0.35, ty + 0.3, 0.85, 0.65, 0, 0, 7);
      g.fill();
      g.fillStyle = '#356c8e';
      g.beginPath();
      g.arc(tx, ty, 0.7, 0, 7);
      g.fill();
      g.strokeStyle = '#90bbcd';
      g.lineWidth = 0.13;
      g.stroke();
      g.fillStyle = '#a1c8d4';
      g.beginPath();
      g.arc(tx - 0.1, ty - 0.1, 0.28, 0, 7);
      g.fill();
    }
    if (style.solar && w > 6 && h > 6) {
      g.fillStyle = '#273f5a';
      g.fillRect(x + w * 0.25, y + h * 0.55, 2.4, 1.5);
      g.strokeStyle = '#9aaebd';
      g.lineWidth = 0.075;
      for (let i = 0; i <= 4; i++)
        stroke(
          g,
          x + w * 0.25 + i * 0.6,
          y + h * 0.55,
          x + w * 0.25 + i * 0.6,
          y + h * 0.55 + 1.5,
          '#9aaebd',
          0.06,
        );
      stroke(
        g,
        x + w * 0.25,
        y + h * 0.55 + 0.75,
        x + w * 0.25 + 2.4,
        y + h * 0.55 + 0.75,
        '#9aaebd',
        0.06,
      );
    }
  }
  g.restore();
}
