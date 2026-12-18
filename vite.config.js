import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { scanStations } from './tools/radio-catalog.mjs';
export default defineConfig({
  plugins: [
    {
      name: 'life-drive-radio',
      configureServer(server) {
        server.middlewares.use('/radio-stations.json', (_req, res) => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(scanStations(resolve('public/musicas'))));
        });
      },
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'radio-stations.json',
          source: JSON.stringify(scanStations(resolve('public/musicas'))),
        });
      },
    },
  ],
});
