// @ts-check
const supported = new Set([
  'market',
  'pharmacy',
  'fuel',
  'repair',
  'food',
  'bank',
  'shop',
  'health',
]);
export function interiorFor(place) {
  if (!place || !supported.has(place.kind?.[0])) return null;
  const k = place.kind[0],
    fixtures = [];
  const box = (x, y, w, h, label) => fixtures.push({ x, y, w, h, label });
  if (k === 'market' || k === 'pharmacy' || k === 'shop') {
    for (const x of [3, 7, 11]) box(x, 3, 1.4, 5, k === 'pharmacy' ? 'Medicamentos' : 'Produtos');
    box(12, 9, 3, 1, 'Caixa');
  } else if (k === 'food') {
    for (const x of [3, 7, 11]) for (const y of [3, 6]) box(x, y, 1.5, 1.3, 'Mesa');
    box(2, 1, 12, 1, 'Balcão');
  } else if (k === 'repair') {
    box(3, 2, 3, 5, 'Elevador');
    box(10, 2, 3, 5, 'Elevador');
    box(2, 9, 4, 1, 'Ferramentas');
  } else if (k === 'bank') {
    box(2, 2, 12, 1.5, 'Atendimento');
    box(12, 5, 2, 3, 'Caixas');
  } else {
    box(2, 2, 5, 1.5, 'Balcão');
    box(10, 3, 3, 4, k === 'fuel' ? 'Conveniência' : 'Atendimento');
  }
  return { place, w: 16, h: 12, fixtures, x: 8, y: 10.8, angle: -Math.PI / 2 };
}
export function interiorWalkable(room, x, y) {
  return (
    x > 0.45 &&
    y > 0.45 &&
    x < room.w - 0.45 &&
    y < room.h - 0.45 &&
    !room.fixtures.some(
      (f) => x > f.x - 0.35 && x < f.x + f.w + 0.35 && y > f.y - 0.35 && y < f.y + f.h + 0.35,
    )
  );
}
export function drawInterior(g, room, W, H, drawPlayer, phase) {
  const s = Math.min(W / 20, H / 16, 42);
  g.fillStyle = '#17231f';
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate((W - room.w * s) / 2, (H - room.h * s) / 2);
  g.scale(s, s);
  g.fillStyle = '#d4ccba';
  g.fillRect(0, 0, room.w, room.h);
  g.strokeStyle = '#a9a390';
  g.lineWidth = 0.025;
  for (let i = 0; i < room.w; i++) for (let j = 0; j < room.h; j++) g.strokeRect(i, j, 1, 1);
  g.strokeStyle = '#4d5750';
  g.lineWidth = 0.3;
  g.strokeRect(0, 0, room.w, room.h);
  for (const f of room.fixtures) {
    g.fillStyle = '#536d68';
    g.fillRect(f.x, f.y, f.w, f.h);
    g.fillStyle = '#e3d6af';
    g.fillRect(f.x + 0.1, f.y + 0.1, f.w - 0.2, 0.16);
    g.fillStyle = '#fff';
    g.font = '.32px system-ui';
    g.textAlign = 'center';
    g.fillText(f.label, f.x + f.w / 2, f.y + f.h / 2, f.w - 0.1);
  }
  g.fillStyle = '#80b66a';
  g.fillRect(7, 11.6, 2, 0.4);
  g.fillStyle = '#253b2e';
  g.font = '.35px system-ui';
  g.textAlign = 'center';
  g.fillText('SAÍDA · E', 8, 11.4);
  drawPlayer(g, room.x, room.y, room.angle, phase, s);
  g.restore();
  g.fillStyle = '#fff';
  g.font = 'bold 20px system-ui';
  g.textAlign = 'center';
  g.fillText(room.place.name, W / 2, Math.max(28, (H - room.h * s) / 2 - 12));
}
