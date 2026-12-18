# Life Drive

Simulador de direção em mundo aberto 2D, câmera aérea, no navegador. Primeiro mapa: Guaianases (OSM). Node 22+, npm install, npm run dev; npm run build para publicar. Mapa carregado automaticamente de public/maps/guaianases.map.json (formato compacto; `node tools/compact-map.mjs --expand` gera o JSON do Overpass para os importadores, `node tools/compact-map.mjs` compacta de volta). Código 3D anterior preservado. Dados © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright). Limites oficiais GeoSampa e placas de expansão ainda pendentes.
