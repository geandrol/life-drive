// @ts-check
export function fitMap(bounds, w, h) {
  return {
    x: (bounds[0] + bounds[2]) / 2,
    y: (bounds[1] + bounds[3]) / 2,
    zoom: Math.max(
      0.03,
      Math.min(
        16,
        (w - 60) / Math.max(1, bounds[2] - bounds[0]),
        (h - 60) / Math.max(1, bounds[3] - bounds[1]),
      ),
    ),
  };
}
export function panMap(view, dx, dy) {
  view.x -= dx / view.zoom;
  view.y -= dy / view.zoom;
  return view;
}
export function zoomMap(view, factor, px = 0, py = 0) {
  const old = view.zoom;
  view.zoom = Math.max(0.03, Math.min(16, old * factor));
  view.x += px * (1 / old - 1 / view.zoom);
  view.y += py * (1 / old - 1 / view.zoom);
  return view;
}
