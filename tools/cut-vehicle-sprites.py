"""Recorta os veículos dos pacotes macrovector (rodar na pasta com traffic.png, renderizado
do EPS com ghostscript a 600 dpi, e transport.jpg). Saída: cut/*.png, entrada do
tools/build-vehicle-sprites.py. Os arquivos originais não vão para o repositório."""
import cv2, numpy as np
im = cv2.imread('traffic.png', cv2.IMREAD_UNCHANGED)  # BGRA, fundo asfalto opaco
bgr = im[..., :3].astype(np.int16)
asphalt = np.array([71, 68, 64])
d = np.abs(bgr - asphalt).max(axis=2)
lum = bgr.mean(axis=2)
sat = bgr.max(axis=2) - bgr.min(axis=2)
# fundo: asfalto, sombra (mais escura, neutra) e faixas (brancas/amarelas finas)
bgish = ((d < 14) | ((lum < 72) & (lum > 30) & (sat < 14))).astype(np.uint8)
h, w = bgish.shape
mask = np.zeros((h + 2, w + 2), np.uint8)
fill = bgish.copy()
# fundo conectado à borda
seed_ys, seed_xs = np.where(bgish[[0, -1], :] == 1)
reach = np.zeros_like(bgish)
num, lab = cv2.connectedComponents(bgish, connectivity=4)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
fg = (~bg).astype(np.uint8)
# remove faixas: componentes finos
n, lab2, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
keep = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 40000 and stats[i, cv2.CC_STAT_WIDTH] > 150]
print('veículos', len(keep))
out = []
for k, i in enumerate(keep):
    x, y, ww, hh = stats[i, :4]
    m = (lab2[y:y + hh, x:x + ww] == i).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # preenche buracos internos (vidros escuros encostados?)
    pad = cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
    ff = pad.copy(); hm = np.zeros((hh + 4, ww + 4), np.uint8); cv2.floodFill(ff, hm, (0, 0), 255)
    m = (pad | cv2.bitwise_not(ff))[1:-1, 1:-1]
    m = cv2.GaussianBlur(m, (3, 3), 0)
    crop = im[y:y + hh, x:x + ww].copy(); crop[..., 3] = m
    cv2.imwrite(f'cut/traffic_{k}.png', crop)
    out.append((k, int(x), int(y), int(ww), int(hh)))
print(out)

im = cv2.imread('transport.jpg')
h, w = im.shape[:2]
# fundo branco + sombras suaves: cresce a partir da borda por variação gradual (bordas nítidas param)
blur = cv2.GaussianBlur(im, (3, 3), 0)
mask = np.zeros((h + 2, w + 2), np.uint8)
flags = 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY
for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
    cv2.floodFill(blur, mask, seed, 0, (2, 2, 2), (2, 2, 2), flags)
bg = mask[1:-1, 1:-1] > 0
fg = (~bg).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n, lab, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
keep = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 100000]
print(len(keep), [tuple(stats[i, :4]) for i in keep])
for k, i in enumerate(sorted(keep, key=lambda i: stats[i, 0])):
    x, y, ww, hh = stats[i, :4]
    m = (lab[y:y + hh, x:x + ww] == i).astype(np.uint8) * 255
    pad = cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
    ff = pad.copy(); hm = np.zeros((hh + 4, ww + 4), np.uint8); cv2.floodFill(ff, hm, (0, 0), 255)
    m = (pad | cv2.bitwise_not(ff))[1:-1, 1:-1]
    m = cv2.GaussianBlur(m, (3, 3), 0)
    crop = cv2.cvtColor(im[y:y + hh, x:x + ww], cv2.COLOR_BGR2BGRA); crop[..., 3] = m
    cv2.imwrite(f'cut/transport_{k}.png', crop)

def hull_cut(name, x0, y0, x1, y1):
    crop = im[y0:y1, x0:x1]
    g = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    e = cv2.Canny(g, 60, 160)
    pts = cv2.findNonZero(e)
    hull = cv2.convexHull(pts)
    m = np.zeros(g.shape, np.uint8)
    cv2.fillConvexPoly(m, hull, 255)
    m = cv2.erode(m, np.ones((3, 3), np.uint8))
    m = cv2.GaussianBlur(m, (3, 3), 0)
    x, y, w, h = cv2.boundingRect(hull)
    out = cv2.cvtColor(crop, cv2.COLOR_BGR2BGRA); out[..., 3] = m
    cv2.imwrite(f'cut/{name}.png', out[y:y + h, x:x + w])
    print(name, w, h)
hull_cut('bus', 3400, 320, 4140, 2900)
hull_cut('train_a', 4580, 320, 5240, 2262)
hull_cut('train_b', 4580, 2262, 5240, 4140)
