import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const valid = /\.(mp3|ogg|opus|wav|m4a|aac|flac|webm)$/i;
function tracks(root, segments) {
  const dir = join(root, ...segments);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && valid.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((f) => ({
      title: f.name.replace(valid, ''),
      url: '/musicas/' + [...segments, f.name].map(encodeURIComponent).join('/'),
    }));
}
export function scanStations(root) {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((d) => ({
      name: d.name,
      tracks: tracks(root, [d.name]),
      jingles: tracks(root, [d.name, 'vinhetas']),
    }))
    .filter((s) => s.tracks.length);
}
