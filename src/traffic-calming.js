// @ts-check
// Lombadas reais do OSM (traffic_calming=*) e placas de trânsito: PARE e DÊ A PREFERÊNCIA dos
// nós highway=stop/give_way, placas mapeadas (traffic_sign), velocidade máxima das vias
// (maxspeed) e a placa de lombada que a regra brasileira manda pôr antes de cada lombada.
import { projection, directions } from './roads.js';

const BUMPS = new Set(['bump', 'hump', 'table', 'cushion', 'yes', 'speed_bump', 'dip']);

/** Velocidade segura (m/s) para passar em cada tipo de lombada. */
export function bumpSpeed(kind) {
  return kind === 'table' ? 6.5 : kind === 'cushion' ? 7 : kind === 'dip' ? 6 : 4.5;
}

/** Tranco (0–1) de passar a uma velocidade v (m/s) numa lombada. */
export function bumpJolt(kind, v) {
  const safe = bumpSpeed(kind);
  return Math.max(0, Math.min(1, (Math.abs(v) - safe * 0.6) / (safe * 2.2)));
}

/** Velocidade depois do tranco: quanto mais rápido, mais a lombada segura o carro. */
export function afterBump(kind, v) {
  const safe = bumpSpeed(kind),
    s = Math.abs(v);
  if (s <= safe) return v;
  return Math.sign(v) * Math.max(safe, s - (s - safe) * 0.55);
}

function segmentsByNode(segments) {
  const byNode = new Map();
  for (const s of segments)
    for (let i = 0; i < (s.nodes?.length || 0); i++) {
      const id = s.nodes[i];
      if (!byNode.has(id)) byNode.set(id, []);
      byNode.get(id).push({ s, i });
    }
  return byNode;
}

const drivable = (s) =>
  s.l === 0 && !['footway', 'path', 'steps', 'cycleway', 'pedestrian'].includes(s.t?.highway);

function nearestRoad(segments, p, max = 4) {
  let best = null;
  for (const s of segments) {
    if (!drivable(s)) continue;
    if (
      p[0] < Math.min(s.p[0], s.q[0]) - 10 ||
      p[0] > Math.max(s.p[0], s.q[0]) + 10 ||
      p[1] < Math.min(s.p[1], s.q[1]) - 10 ||
      p[1] > Math.max(s.p[1], s.q[1]) + 10
    )
      continue;
    const a = projection(p[0], p[1], s);
    if (a.distance <= max && (!best || a.distance < best.distance)) best = { s, ...a };
  }
  return best;
}

/**
 * @param {any} data mapa OSM
 * @param {any[]} segments trechos de rua do jogo
 * @param {(e: any) => number[]} project
 * @param {(x: number, y: number) => boolean} inside
 * @param {any[]} crossings faixas de pedestres (lombada na faixa vira faixa elevada)
 */
export function collectCalming(data, segments, project, inside, crossings = []) {
  const byNode = segmentsByNode(segments),
    bumps = [],
    signs = [];
  const roadAt = (e, p) => {
    const hit = (byNode.get(e.id) || []).find((o) => drivable(o.s));
    if (hit) return { s: hit.s, ...projection(p[0], p[1], hit.s) };
    return nearestRoad(segments, p);
  };
  // placa na calçada à direita de quem chega, `back` metros antes do ponto
  const signBefore = (type, hit, angle, back, extra = {}) => {
    const ux = Math.cos(angle),
      uy = Math.sin(angle),
      off = hit.s.w / 2 + 1.1;
    signs.push({
      type,
      x: hit.p[0] - ux * back - uy * off,
      y: hit.p[1] - uy * back + ux * off,
      a: angle,
      ...extra,
    });
  };
  const approaches = (hit, t) => {
    const ang = Math.atan2(hit.s.q[1] - hit.s.p[1], hit.s.q[0] - hit.s.p[0]),
      dirs = directions(hit.s.t || {});
    const want =
      t.direction === 'forward'
        ? [1]
        : t.direction === 'backward'
          ? [-1]
          : dirs.length
            ? dirs
            : [1, -1];
    return want.filter((d) => dirs.includes(d)).map((d) => (d > 0 ? ang : ang + Math.PI));
  };
  for (const e of data.elements) {
    if (e.type !== 'node' || !Number.isFinite(e.lat) || !Number.isFinite(e.lon)) continue;
    const t = e.tags || {};
    const isBump = BUMPS.has(t.traffic_calming),
      isStop = t.highway === 'stop' || /(^|[;,])BR:R-?1($|[;,])/.test(t.traffic_sign || ''),
      isYield = t.highway === 'give_way' || /(^|[;,])BR:R-?2($|[;,])/.test(t.traffic_sign || ''),
      limit = /BR:R-?19\[(\d+)\]/.exec(t.traffic_sign || '')?.[1] || t.maxspeed;
    if (!isBump && !isStop && !isYield && !(t.traffic_sign && limit)) continue;
    const p = project(e);
    if (!inside(p[0], p[1])) continue;
    const hit = roadAt(e, p);
    if (!hit) continue;
    if (isBump) {
      const kind =
        t.traffic_calming === 'yes' || t.traffic_calming === 'speed_bump'
          ? 'bump'
          : t.traffic_calming;
      if (bumps.some((b) => Math.hypot(b.p[0] - hit.p[0], b.p[1] - hit.p[1]) < 6)) continue;
      // Lombada em cima da faixa de pedestres: faixa elevada (plataforma com rampas).
      const onCrosswalk =
        t.highway === 'crossing' ||
        crossings.some((c) => c.l === 0 && Math.hypot(c.p[0] - hit.p[0], c.p[1] - hit.p[1]) < 4);
      const bump = {
        id: e.id,
        p: hit.p,
        angle: hit.angle,
        w: hit.s.w,
        kind: onCrosswalk && kind !== 'dip' ? 'table' : kind,
        l: 0,
      };
      bumps.push(bump);
      for (const a of approaches(hit, {})) signBefore('bump', hit, a, 25);
    } else if (isStop || isYield)
      for (const a of approaches(hit, t)) signBefore(isStop ? 'stop' : 'yield', hit, a, 3);
    else
      for (const a of approaches(hit, t)) signBefore('limit', hit, a, 0, { limit: Number(limit) });
  }
  // Velocidade máxima: uma placa no começo de cada via com maxspeed (por sentido), espaçadas.
  const seen = new Map();
  for (const s of segments) {
    const v = Number.parseInt(s.t?.maxspeed, 10);
    if (!drivable(s) || !Number.isFinite(v) || v < 10 || v > 120) continue;
    if (Math.hypot(s.q[0] - s.p[0], s.q[1] - s.p[1]) < 25) continue;
    const ang = Math.atan2(s.q[1] - s.p[1], s.q[0] - s.p[0]);
    for (const d of directions(s.t)) {
      const start = d > 0 ? s.p : s.q,
        a = d > 0 ? ang : ang + Math.PI,
        key = (s.t.name || s.id) + ':' + v + ':' + d,
        prev = seen.get(key) || [];
      if (prev.some((q) => Math.hypot(q[0] - start[0], q[1] - start[1]) < 350)) continue;
      prev.push(start);
      seen.set(key, prev);
      const at = [start[0] + Math.cos(a) * 8, start[1] + Math.sin(a) * 8];
      if (!inside(at[0], at[1])) continue;
      const hit = { s, p: at };
      signBefore('limit', hit, a, 0, { limit: v });
    }
  }
  return { bumps, signs };
}

/**
 * Lombada a menos de `ahead` metros à frente de quem anda em (x, y) no ângulo a.
 * @returns {{ bump: any, dist: number } | null}
 */
export function bumpAhead(bumps, x, y, a, ahead = 25, halfWidth = null) {
  let best = null;
  const ux = Math.cos(a),
    uy = Math.sin(a);
  for (const b of bumps) {
    const dx = b.p[0] - x,
      dy = b.p[1] - y,
      along = dx * ux + dy * uy,
      side = Math.abs(-dx * uy + dy * ux);
    if (along < -1.2 || along > ahead || side > (halfWidth ?? b.w / 2 + 1)) continue;
    if (Math.abs(Math.cos(b.angle - a)) < 0.5) continue;
    if (!best || along < best.dist) best = { bump: b, dist: along };
  }
  return best;
}

/**
 * Lombada pintada: faixa elevada atravessando a pista, com listras amarelas e pretas.
 * @param {CanvasRenderingContext2D} g
 */
export function drawBump(g, b) {
  const depth = b.kind === 'table' ? 4 : b.kind === 'cushion' ? 1.8 : 1.6;
  g.save();
  g.translate(b.p[0], b.p[1]);
  g.rotate(b.angle);
  const half = b.w / 2 - 0.1;
  // sombra do lado de baixo e volume
  g.fillStyle = 'rgba(10,14,16,0.28)';
  g.fillRect(-depth / 2 + 0.15, -half, depth, b.w - 0.2);
  const grad = g.createLinearGradient(-depth / 2, 0, depth / 2, 0);
  grad.addColorStop(0, '#3b4042');
  grad.addColorStop(0.5, '#62686a');
  grad.addColorStop(1, '#2f3436');
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect(-depth / 2, -half, depth, b.w - 0.2, Math.min(0.6, depth / 2));
  g.fill();
  if (b.kind === 'table') {
    // plataforma: faixa de pedestres em cima e rampas com triângulos
    g.fillStyle = '#e9e6d8';
    for (let y = -half + 0.25; y < half - 0.3; y += 0.85) g.fillRect(-1.1, y, 2.2, 0.42);
    g.fillStyle = '#e2b52d';
    for (const sx of [-1, 1])
      for (let y = -half + 0.35; y < half - 0.3; y += 1.1) {
        g.beginPath();
        g.moveTo(sx * 1.95, y);
        g.lineTo(sx * 1.45, y + 0.4);
        g.lineTo(sx * 1.95, y + 0.8);
        g.closePath();
        g.fill();
      }
  } else {
    // listras amarelas inclinadas (padrão das lombadas pintadas)
    g.save();
    g.beginPath();
    g.rect(-depth / 2 + 0.1, -half, depth - 0.2, b.w - 0.2);
    g.clip();
    g.fillStyle = '#e8b92c';
    for (let y = -half - depth; y < half + depth; y += 0.9) {
      g.beginPath();
      g.moveTo(-depth / 2, y);
      g.lineTo(-depth / 2, y + 0.45);
      g.lineTo(depth / 2, y + 0.45 + depth * 0.5);
      g.lineTo(depth / 2, y + depth * 0.5);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  g.restore();
}

/**
 * Placa de trânsito em pé na calçada (face sempre voltada para a câmera).
 * @param {CanvasRenderingContext2D} g
 * @param {any} s
 * @param {number} tilt altura aparente por metro (câmera inclinada) ou 0
 */
export function drawTrafficSign(g, s, tilt = 0) {
  const h = 2.1 * tilt,
    R = 0.55;
  g.save();
  g.translate(s.x, s.y);
  g.fillStyle = '#17231f45';
  g.beginPath();
  g.ellipse(0.25, 0.15, 0.35, 0.2, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#7d8580';
  g.lineWidth = 0.09;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -h);
  g.stroke();
  g.translate(0, -h - (tilt ? R : 0));
  if (s.type === 'stop') {
    g.fillStyle = '#f4f2ec';
    octagon(g, R + 0.06);
    g.fillStyle = '#c8202b';
    octagon(g, R);
    text(g, 'PARE', 0.32, '#ffffff');
  } else if (s.type === 'yield') {
    g.fillStyle = '#c8202b';
    triangle(g, R + 0.12, true);
    g.fillStyle = '#f4f2ec';
    triangle(g, R - 0.08, true);
  } else if (s.type === 'limit') {
    g.fillStyle = '#c8202b';
    circle(g, R);
    g.fillStyle = '#f7f5ef';
    circle(g, R * 0.78);
    text(g, String(s.limit), s.limit >= 100 ? 0.36 : 0.44, '#1b1f22');
  } else if (s.type === 'bump') {
    // A-18 (saliência ou lombada): losango amarelo com a lombada desenhada
    g.save();
    g.rotate(Math.PI / 4);
    g.fillStyle = '#1b1f22';
    g.fillRect(-R * 0.78, -R * 0.78, R * 1.56, R * 1.56);
    g.fillStyle = '#f2c230';
    g.fillRect(-R * 0.7, -R * 0.7, R * 1.4, R * 1.4);
    g.restore();
    g.fillStyle = '#1b1f22';
    g.fillRect(-0.36, 0.08, 0.72, 0.06);
    g.beginPath();
    g.moveTo(-0.22, 0.09);
    g.quadraticCurveTo(0, -0.22, 0.22, 0.09);
    g.closePath();
    g.fill();
  }
  g.restore();
}
function circle(g, r) {
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
}
function octagon(g, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
}
function triangle(g, r, down) {
  const s = down ? 1 : -1;
  g.beginPath();
  g.moveTo(-r, -s * r * 0.55);
  g.lineTo(r, -s * r * 0.55);
  g.lineTo(0, s * r * 0.95);
  g.closePath();
  g.fill();
}
function text(g, t, size, color) {
  g.fillStyle = color;
  g.font = `bold ${size}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, 0, 0.02);
}
