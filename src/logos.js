// @ts-check
// Only locally stored, explicitly approved brand assets are accepted.
const approved = new Map(),
  images = new Map();
export const brandKey = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export async function loadLogos() {
  try {
    const r = await fetch('/brands/manifest.json');
    if (!r.ok) return;
    const data = await r.json();
    for (const e of data.entries || []) {
      if (
        e.approved !== true ||
        !e.source ||
        !e.permission ||
        !/^\/brands\/[a-zA-Z0-9_-]+\.(svg|png|webp)$/.test(e.file)
      )
        continue;
      for (const name of [e.brand, ...(e.aliases || [])])
        if (brandKey(name)) approved.set(brandKey(name), e.file);
    }
  } catch (e) {
    console.warn('Logos indisponíveis', e);
  }
}
export function logoFor(name) {
  const path = approved.get(brandKey(name));
  if (!path || typeof Image === 'undefined') return null;
  if (!images.has(path)) {
    const im = new Image();
    im.src = path;
    images.set(path, im);
  }
  const im = images.get(path);
  return im.complete && im.naturalWidth ? im : null;
}
