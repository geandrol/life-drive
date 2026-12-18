"""Monta public/sprites/vehicles.png + vehicles.json a partir dos veículos recortados.

Fonte: pacotes vetoriais "Traffic top view" e "Public transport top view realistic"
(macrovector). Os arquivos originais (EPS/JPG) não vão para o repositório; os recortes
são feitos com tools/... fora dele (ver docs no PR). Uso:

    python3 tools/build-vehicle-sprites.py PASTA_DOS_RECORTES

Cada recorte é girado para a frente apontar para +x (convenção do jogo), reduzido para
SCALE px/m pelo comprimento nominal e empacotado numa folha só.
"""
import json, sys
from pathlib import Path
from PIL import Image

SCALE = 48  # px por metro
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else 'cut')
# nome: (arquivo, frente para 'up' ou 'down', comprimento nominal em m, recoloração)
SPRITES = {
    'car': ('traffic_5.png', 'up', 4.4, 'white'),
    'suv': ('traffic_2.png', 'up', 4.7, 'white'),
    'pickup': ('traffic_7.png', 'down', 4.95, 'white'),
    'sport': ('traffic_1.png', 'down', 4.25, 'hue'),
    'taxi': ('transport_2.png', 'up', 4.55, 'none'),
    'boxtruck': ('traffic_0.png', 'up', 8, 'white'),
    'delivery': ('traffic_6.png', 'up', 5.8, 'hue'),
    'tanker': ('traffic_4.png', 'down', 9, 'hue'),
    'bus': ('bus.png', 'up', 11, 'white'),
    'train_head': ('train_a.png', 'up', 10, 'none'),
    'train_tail': ('train_b.png', 'down', 10, 'none'),
    # pacote "Set motobike aerial view" (macrovector)
    'sportbike': ('moto_0.png', 'up', 2.05, 'hue'),
    'moto': ('moto_9.png', 'up', 2.0, 'hue'),
    'trail': ('moto_11.png', 'up', 2.15, 'hue'),
    'cruiser': ('moto_4.png', 'up', 2.1, 'hue'),
    'scooter': ('moto_5.png', 'up', 1.85, 'hue'),
    'bike': ('moto_13.png', 'up', 1.75, 'hue'),
}
items = []
for name, (file, front, length, paint) in SPRITES.items():
    im = Image.open(SRC / file).convert('RGBA')
    im = im.rotate(-90 if front == 'up' else 90, expand=True, resample=Image.BICUBIC)
    w = round(length * SCALE)
    h = round(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    items.append((name, im, length, paint))
# empacotamento em prateleiras
W = 2048
x = y = shelf = 0
placed = {}
for name, im, length, paint in sorted(items, key=lambda t: -t[1].height):
    if x + im.width > W:
        x, y, shelf = 0, y + shelf + 2, 0
    placed[name] = (x, y, im, length, paint)
    x += im.width + 2
    shelf = max(shelf, im.height)
H = y + shelf
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
meta = {'format': 'life-drive-sprites', 'version': 1, 'scale': SCALE,
        'credit': 'Veículos: macrovector (Freepik)', 'sprites': {}}
for name, (x, y, im, length, paint) in placed.items():
    sheet.alpha_composite(im, (x, y))
    meta['sprites'][name] = {'x': x, 'y': y, 'w': im.width, 'h': im.height,
                             'length': length, 'width': round(length * im.height / im.width, 3),
                             'paint': paint}
out = Path('public/sprites')
out.mkdir(parents=True, exist_ok=True)
sheet.save(out / 'vehicles.png', optimize=True)
(out / 'vehicles.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n')
print('folha', W, 'x', H, '·', len(placed), 'sprites')
for k, v in meta['sprites'].items():
    print(f"  {k:11s} {v['length']:>5} x {v['width']:<6} m  {v['paint']}")
