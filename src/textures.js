// @ts-check
// Texturas do mapa, geradas uma vez no início. Cada bloco tem SIZE px e cobre METERS metros
// (32 px por metro). Tudo é desenhado "dando a volta" nas bordas, então o bloco repete sem
// emenda visível.

const PX_PER_METER = 32;
// Tamanho do bloco sendo desenhado (os auxiliares abaixo usam este valor).
let SIZE = 256;

/** Gerador pseudoaleatório determinístico (mesma semente, mesma textura). */
function rng(seed) {
  let n = seed | 0;
  return () => ((n = (Math.imul(1664525, n) + 1013904223) | 0) >>> 0) / 4294967296;
}

/**
 * Chama draw nas cópias necessárias para o desenho atravessar as bordas do bloco.
 * @param {number} x
 * @param {number} y
 * @param {number} r alcance do desenho a partir de (x, y)
 * @param {(x: number, y: number) => void} draw
 */
function wrap(x, y, r, draw) {
  for (const dx of [-SIZE, 0, SIZE])
    for (const dy of [-SIZE, 0, SIZE])
      if (x + dx + r >= 0 && x + dx - r <= SIZE && y + dy + r >= 0 && y + dy - r <= SIZE)
        draw(x + dx, y + dy);
}

/** Pontinhos finos (agregado, poeira). */
function speckle(g, r, n, colors, min = 0.6, max = 1.8) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(r() * colors.length) | 0];
    const s = min + r() * (max - min);
    g.fillRect(r() * SIZE, r() * SIZE, s, s);
  }
}

/** Manchas suaves de cor (variação de tom em escala de metros). */
function blotches(g, r, n, colors, min, max) {
  for (let i = 0; i < n; i++) {
    const x = r() * SIZE,
      y = r() * SIZE,
      rad = min + r() * (max - min),
      color = colors[(r() * colors.length) | 0];
    wrap(x, y, rad, (X, Y) => {
      const grad = g.createRadialGradient(X, Y, 0, X, Y, rad);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
    });
  }
}

/** Linha irregular (trinca), que atravessa as bordas sem emenda. */
function crack(g, r, color, width, steps = 9) {
  let x = r() * SIZE,
    y = r() * SIZE,
    ang = r() * Math.PI * 2;
  const pts = [[x, y]];
  for (let i = 0; i < steps; i++) {
    ang += (r() - 0.5) * 1.2;
    x += Math.cos(ang) * (6 + r() * 10);
    y += Math.sin(ang) * (6 + r() * 10);
    pts.push([x, y]);
  }
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  wrap(pts[0][0], pts[0][1], 160, (X, Y) => {
    const dx = X - pts[0][0],
      dy = Y - pts[0][1];
    g.beginPath();
    pts.forEach(([px, py], i) => (i ? g.lineTo(px + dx, py + dy) : g.moveTo(px + dx, py + dy)));
    g.stroke();
  });
}

export function makeTextures(ctx) {
  const tile = (base, seed, draw, size = 256) => {
    SIZE = size;
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    g.fillStyle = base;
    g.fillRect(0, 0, SIZE, SIZE);
    draw(g, rng(seed));
    const p = /** @type {CanvasPattern} */ (ctx.createPattern(c, 'repeat'));
    p.setTransform(new DOMMatrix().scale(1 / PX_PER_METER));
    return p;
  };

  // Asfalto: agregado fino, variação de tom, remendos e trincas seladas com piche.
  const asphalt = (base, seed, wear = 1) =>
    tile(
      base,
      seed,
      (g, r) => {
        blotches(g, r, 40, ['rgba(255,255,255,0.045)', 'rgba(0,0,0,0.065)'], 25, 90);
        speckle(g, r, 36000, ['#00000030', '#ffffff18', '#00000022', '#bdb6a325'], 0.6, 1.6);
        speckle(g, r, 1000, ['#d8d2c040', '#1a1c1d55'], 1.6, 3);
        for (let i = 0; i < Math.round(3 * wear); i++) crack(g, r, 'rgba(22,24,25,0.32)', 1.1);
        if (wear > 0.5) blotches(g, r, 4, ['rgba(20,20,22,0.14)'], 10, 22); // manchas de óleo
      },
      512,
    );

  // Calçada de concreto em placas de 1 m, cada uma num tom, com juntas e algumas trincas.
  const slabs = (base, seed, slab = 32, tones = 0.06) =>
    tile(base, seed, (g, r) => {
      for (let y = 0; y < SIZE; y += slab)
        for (let x = 0; x < SIZE; x += slab) {
          const t = (r() - 0.5) * tones * 2;
          g.fillStyle = t > 0 ? `rgba(255,255,255,${t})` : `rgba(0,0,0,${-t})`;
          g.fillRect(x, y, slab, slab);
        }
      speckle(g, r, 4500, ['#00000018', '#ffffff22', '#6d675a20'], 0.6, 1.4);
      blotches(g, r, 6, ['rgba(90,80,60,0.08)', 'rgba(0,0,0,0.05)'], 12, 30);
      g.fillStyle = 'rgba(70,68,60,0.45)';
      for (let i = 0; i < SIZE; i += slab) {
        g.fillRect(i, 0, 1.2, SIZE);
        g.fillRect(0, i, SIZE, 1.2);
      }
      g.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < SIZE; i += slab) {
        g.fillRect(i + 1.2, 0, 0.8, SIZE);
        g.fillRect(0, i + 1.2, SIZE, 0.8);
      }
      for (let i = 0; i < 3; i++) crack(g, r, 'rgba(60,58,52,0.35)', 0.8, 4);
    });

  // Grama: manchas de tom, tufos de folhas e um pouco de terra aparente.
  const grass = (base, seed, lush = 0) =>
    tile(
      base,
      seed,
      (g, r) => {
        blotches(
          g,
          r,
          22,
          lush
            ? ['rgba(30,70,30,0.22)', 'rgba(120,160,80,0.16)', 'rgba(20,50,25,0.2)']
            : ['rgba(150,140,80,0.18)', 'rgba(40,80,40,0.2)', 'rgba(170,160,100,0.14)'],
          16,
          60,
        );
        blotches(
          g,
          r,
          66,
          lush ? ['rgba(30,70,30,0.12)'] : ['rgba(150,140,80,0.1)', 'rgba(40,80,40,0.12)'],
          20,
          70,
        );
        if (!lush) blotches(g, r, 12, ['rgba(130,105,70,0.22)'], 6, 16);
        const blades = lush
          ? ['#3f6b35', '#5a8a45', '#2f5a2c', '#6f9a52', '#4a7a3c']
          : ['#5d7445', '#7c8f55', '#4c6a3a', '#8a9a5e', '#6b8048', '#9aa067'];
        g.lineCap = 'round';
        for (let i = 0; i < 20800; i++) {
          const x = r() * SIZE,
            y = r() * SIZE,
            len = 1.5 + r() * 3.5,
            ang = -Math.PI / 2 + (r() - 0.5) * 1.4;
          g.strokeStyle = blades[(r() * blades.length) | 0];
          g.lineWidth = 0.7 + r() * 0.6;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
          g.stroke();
        }
        if (!lush)
          for (let i = 0; i < 70; i++) {
            g.fillStyle = r() > 0.5 ? '#f1e7a8' : '#ffffff';
            g.beginPath();
            g.arc(r() * SIZE, r() * SIZE, 0.9, 0, Math.PI * 2);
            g.fill();
          }
      },
      512,
    );

  // Telhas cerâmicas: fileiras de canais com sombra, como vistas de cima.
  const clay = tile('#a85f45', 6, (g, r) => {
    const row = 13,
      col = 7;
    for (let y = 0; y < SIZE; y += row)
      for (let x = (y / row) % 2 ? col / 2 : 0; x < SIZE + col; x += col) {
        const grad = g.createLinearGradient(x, 0, x + col, 0);
        const tone = 0.85 + r() * 0.3;
        grad.addColorStop(0, `rgba(${(150 * tone) | 0},${(72 * tone) | 0},${(52 * tone) | 0},1)`);
        grad.addColorStop(
          0.5,
          `rgba(${(205 * tone) | 0},${(120 * tone) | 0},${(88 * tone) | 0},1)`,
        );
        grad.addColorStop(1, `rgba(${(120 * tone) | 0},${(55 * tone) | 0},${(40 * tone) | 0},1)`);
        g.fillStyle = grad;
        g.fillRect(x, y, col - 0.6, row - 1);
        g.fillStyle = 'rgba(40,20,15,0.35)';
        g.fillRect(x, y + row - 1.6, col - 0.6, 1.6);
      }
    blotches(g, r, 6, ['rgba(40,40,40,0.12)', 'rgba(255,240,220,0.08)'], 15, 45);
  });

  // Telha metálica ondulada (galpões, coberturas), com pontos de ferrugem.
  const corrugated = (base, seed, pitch = 5, rust = 0.12) =>
    tile(base, seed, (g, r) => {
      for (let x = 0; x < SIZE; x += pitch) {
        const grad = g.createLinearGradient(x, 0, x + pitch, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0.16)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.18)');
        grad.addColorStop(1, 'rgba(0,0,0,0.1)');
        g.fillStyle = grad;
        g.fillRect(x, 0, pitch, SIZE);
      }
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = 0; y < SIZE; y += 64) g.fillRect(0, y, SIZE, 1); // emendas das chapas
      blotches(g, r, 8, [`rgba(140,80,40,${rust})`, 'rgba(0,0,0,0.08)'], 6, 24);
    });

  // Laje de concreto: cinza com marcas de água e remendos.
  const slab = tile('#a19f95', 5, (g, r) => {
    blotches(
      g,
      r,
      16,
      ['rgba(60,60,55,0.14)', 'rgba(255,255,255,0.08)', 'rgba(70,80,60,0.1)'],
      10,
      50,
    );
    speckle(g, r, 5000, ['#00000020', '#ffffff20'], 0.6, 1.4);
    for (let i = 0; i < 3; i++) crack(g, r, 'rgba(50,50,45,0.35)', 0.9, 6);
  });

  return {
    roadAsphaltLight: asphalt('#4f5353', 52, 0.8),
    roadAsphaltDark: asphalt('#3f4446', 53, 1.4),
    asphalt: asphalt('#45494a', 3, 1),
    roadSidewalk: slabs('#c4bfb0', 51, 32, 0.05),
    walk: slabs('#bdb6a4', 4, 48, 0.07),
    roadEarth: tile('#8f7d63', 54, (g, r) => {
      blotches(g, r, 18, ['rgba(60,45,30,0.18)', 'rgba(200,180,140,0.12)'], 10, 40);
      speckle(g, r, 3000, ['#4a3a2a55', '#c7b28a55', '#6e5b44'], 1, 3);
      // marcas de pneu
      g.fillStyle = 'rgba(60,45,30,0.16)';
      g.fillRect(70, 0, 22, SIZE);
      g.fillRect(166, 0, 22, SIZE);
    }),
    roadPavers: tile('#8a8478', 55, (g, r) => {
      // blocos intertravados de 20 × 10 cm, em fiadas desencontradas
      const w = 6.4,
        h = 3.2;
      for (let y = 0; y < SIZE; y += h)
        for (let x = ((y / h) | 0) % 2 ? w / 2 : 0; x < SIZE + w; x += w) {
          const t = 0.85 + r() * 0.3;
          g.fillStyle = `rgb(${(140 * t) | 0},${(132 * t) | 0},${(120 * t) | 0})`;
          g.fillRect(x, y, w - 0.5, h - 0.5);
        }
      blotches(g, r, 8, ['rgba(0,0,0,0.08)'], 15, 40);
    }),
    roadCement: slabs('#a7a59a', 56, 96, 0.04),
    grass: grass('#6f8452', 1, 0),
    park: grass('#4f7a40', 2, 1),
    concrete: slab,
    clay,
    metal: corrugated('#8a9ba0', 7, 5, 0.14),
    commercial: corrugated('#7a8b92', 8, 9, 0.06),
    ballast: tile('#6f675a', 9, (g, r) => {
      for (let i = 0; i < 2600; i++) {
        const x = r() * SIZE,
          y = r() * SIZE,
          s = 1.5 + r() * 2.6,
          t = 0.7 + r() * 0.6;
        g.fillStyle = `rgb(${(128 * t) | 0},${(120 * t) | 0},${(108 * t) | 0})`;
        g.beginPath();
        g.ellipse(x, y, s, s * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }),
  };
}
