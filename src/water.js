// @ts-check
// Rios, córregos e lagos do OSM (waterway=river/stream/canal/drain, natural=water). A água é
// desenhada no chão, antes das ruas: ponte e viaduto sempre passam por cima. Trechos em
// galeria (tunnel=culvert) correm por baixo da terra e não aparecem.

const WIDTH = { river: 9, canal: 7, stream: 3.2, ditch: 1.6, drain: 1.8 };

/** É um curso d'água visível na superfície? */
export function isWaterway(t) {
  return !!WIDTH[t?.waterway] && !t.tunnel && t.location !== 'underground';
}
/** É um espelho d'água (lago, represa, piscinão)? */
export function isWaterArea(t) {
  return (
    t?.natural === 'water' ||
    ['reservoir', 'basin'].includes(t?.landuse) ||
    t?.waterway === 'riverbank'
  );
}
/** Largura do leito (m): a do OSM quando existe, senão pelo tipo. */
export function waterWidth(t) {
  const w = parseFloat(t?.width);
  if (Number.isFinite(w) && w > 0.5 && w < 60) return w;
  return WIDTH[t?.waterway] || 3;
}
/** Canalizado (margens de concreto), como o Rio Itaquera e o Ribeirão Itaquera Mirim. */
export function concreteBanks(t) {
  return t?.waterway === 'river' || t?.waterway === 'canal' || t?.waterway === 'drain';
}

function distToPolyline(x, y, p) {
  let best = Infinity;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1],
      [bx, by] = p[i],
      dx = bx - ax,
      dy = by - ay,
      L = dx * dx + dy * dy || 1,
      f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
    best = Math.min(best, Math.hypot(x - ax - f * dx, y - ay - f * dy));
  }
  return best;
}
function insideRing(x, y, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i],
      [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/**
 * Água em (x, y)? (raio extra `pad` para o corpo de quem anda)
 * @param {any[]} list objetos de água próximos
 */
export function waterAt(list, x, y, pad = 0) {
  for (const o of list) {
    if (o.kind !== 'water') continue;
    if (x < o.box[0] - 10 || x > o.box[2] + 10 || y < o.box[1] - 10 || y > o.box[3] + 10) continue;
    if (o.area ? insideRing(x, y, o.p) : distToPolyline(x, y, o.p) < o.w / 2 + pad) return o;
  }
  return null;
}

/**
 * Desenha a água: margem, leito com reflexo e uma correnteza suave no sentido do fluxo.
 * @param {CanvasRenderingContext2D} g
 * @param {any[]} list
 * @param {number} time segundos
 * @param {number} zoom
 */
export function drawWater(g, list, time, zoom) {
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const trace = (o) => {
    g.beginPath();
    o.p.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y)));
  };
  for (const o of list) {
    if (o.area) {
      trace(o);
      g.closePath();
      g.fillStyle = '#5d6f58';
      g.fill();
      g.strokeStyle = '#5d6f58';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#3d7fa6';
      g.fill();
      continue;
    }
    const concrete = concreteBanks(o.t);
    trace(o);
    g.strokeStyle = concrete ? '#9a9c93' : '#5d6f58'; // margem
    g.lineWidth = o.w + (concrete ? 1.6 : 2.4);
    g.stroke();
    if (concrete) {
      g.strokeStyle = '#7c7f78';
      g.lineWidth = o.w + 0.5;
      g.stroke();
    }
    g.strokeStyle = '#3a789f'; // água
    g.lineWidth = o.w;
    g.stroke();
    g.strokeStyle = 'rgba(160,210,235,0.28)'; // reflexo no meio do leito
    g.lineWidth = o.w * 0.35;
    g.stroke();
  }
  // correnteza: tracinhos claros que descem no sentido do traçado do OSM (fluxo)
  if (zoom >= 3) {
    g.strokeStyle = 'rgba(225,245,255,0.35)';
    g.lineCap = 'round';
    for (const o of list) {
      if (o.area) continue;
      g.lineWidth = Math.max(0.15, o.w * 0.06);
      g.setLineDash([1.2, Math.max(2.5, o.w * 0.9)]);
      g.lineDashOffset = -time * (o.t?.waterway === 'river' ? 1.6 : 0.9);
      trace(o);
      g.stroke();
    }
    g.setLineDash([]);
  }
  g.restore();
}
