# Importação de Guaianases

Execute `node tools/import-guaianases.mjs` ou Actions > Importar mapa Guaianases > Run workflow. A relação OSM 3049443 é candidata e o script verifica nome e boundary. A cobertura é baseada no OSM, não certificada pela prefeitura. Confirmar geometria e limites com GeoSampa antes de implementar divisas. O resultado inclui vias que cruzam a área, não recortadas. A aplicação carrega public/maps/guaianases.map.json (formato compacto, ver `src/map-format.js`) automaticamente quando disponível. O workflow é manual para evitar consultas repetidas à API pública. Ainda sem setores e sem colisões; construções são caixas aproximadas. Dados © OpenStreetMap contributors, ODbL.

## Expansão 0.3.7 — Lajeado
O importador busca o distrito administrativo Lajeado (nível 9) no OSM, exige a divisa comum 228284873, remove a fronteira interna e valida a geometria fechada. Une elementos por tipo/ID mantendo os dados existentes de Guaianases. Publicação somente após importação e validação de ambos os conjuntos; se falhar, mapa anterior fica intacto. O workflow é disparado pela alteração do importador e tenta atualizar o relevo e GTFS para o polígono combinado; falhas auxiliares não bloqueiam o mapa, mas podem deixar relevo/transporte incompletos em Lajeado. A versão do código não comprova que os dados foram importados; conferir workflow e cobertura antes de declarar expansão disponível. Limites externos permanecem fechados. Dados OSM ODbL.

### Recuperação da importação
Execução 47906009722 confirmou relações 3049443 e 3049504, mas falhou na consulta grande por HTTP 502 e respostas XML. Reutiliza limite local, consulta Lajeado por ID, separa categorias e construções por setores de até 0,012 grau, com tentativas progressivas e pausa entre consultas. Nenhum dado incompleto é publicado. Disponibilidade externa ainda necessária.

### Terceira tentativa: arquivo regional
Após falhas repetidas do Overpass na execução 48070633189, o workflow usa o extrato Sudeste da Geofabrik (OSM PBF), recorta localmente com osmium-tool e converte com pyosmium/Shapely preservando IDs e tags. Valida divisa, polígonos e contagem mínima de vias/edificações antes da publicação. Relações de POI não são importadas nesta etapa; nós e vias são preservados. O download regional é temporário, não entra no repositório. O importador Overpass permanece disponível manualmente via npm map:import.

## Formato compacto (0.4.2)
O repositório guarda só `public/maps/guaianases.map.json`. O importador Overpass (`npm run map:import`) lê e grava esse formato diretamente. O importador PBF em Python trabalha com o JSON do Overpass: o workflow roda `node tools/compact-map.mjs --expand` antes dele e `node tools/compact-map.mjs` depois, o que confere a ida e volta e apaga o JSON grande. `public/maps/guaianases.json` está no .gitignore.
