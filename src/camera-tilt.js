// @ts-check
export const CAMERA_TILT = 15;
export function cameraProjection(degrees = CAMERA_TILT) {
  const rad = (degrees * Math.PI) / 180;
  return { degrees, groundY: Math.cos(rad), heightY: Math.sin(rad) };
}
export function buildingHeight(tags = {}) {
  const raw = String(tags.height ?? '').trim();
  const explicit = /^\d+(\.\d+)?\s*(m)?$/i.test(raw) ? parseFloat(raw) : NaN;
  const levels = Number(tags['building:levels']);
  return Math.max(
    1.8,
    Math.min(
      24,
      Number.isFinite(explicit) && explicit > 0
        ? explicit
        : Number.isFinite(levels) && levels > 0
          ? levels * 3
          : 3.5,
    ),
  );
}
export function roofLift(building, projection) {
  return (buildingHeight(building.t) * projection.heightY) / projection.groundY;
}
export function drawBuildingWalls(g, building, lift) {
  if (lift <= 0) return;
  const p = building.p;
  if (p.length < 3) return;
  let area = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const edges = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    if (Math.hypot(dx, dy) < 0.001 || dx * (area >= 0 ? 1 : -1) >= 0) continue;
    edges.push({ a, b, depth: (a[1] + b[1]) / 2 });
  }
  edges.sort((a, b) => a.depth - b.depth);
  for (const { a, b } of edges) {
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.lineTo(b[0], b[1] - lift);
    g.lineTo(a[0], a[1] - lift);
    g.closePath();
    g.fillStyle =
      building.roof === 'clay' ? '#997961' : building.roof === 'metal' ? '#757f81' : '#88877d';
    g.fill();
    g.strokeStyle = '#57564d';
    g.lineWidth = 0.13;
    g.stroke();
  }
}
