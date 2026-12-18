# 0.3.9 — otimização inicial
Índices espaciais estáticos para arcos de tráfego, semáforos e emendas; minimapa consulta tiles locais; pedestres consultam índice de origem; pré-filtro de distância nas colisões; reaproveitamento de lista de veículos por atualização; HUD a ~6,7 Hz; mapa/pausas limitados a ~15 Hz; aba oculta sem renderização. Qualidade automática ajusta DPR com custo CPU médio, modo Desempenho limita DPR a 1, Alta a 2. A métrica não mede GPU nem FPS real. Sem redução intencional de densidade, geometria ou regras. CI e benchmark Android pendentes. Testes de equivalência espacial.

# Carregamento — mapa compacto e etapas de preparo

Medido no navegador (Chrome), mesma máquina, do clique em Jogar até o mapa pronto:

| Cenário                         | Antes  | Depois |
| ------------------------------- | ------ | ------ |
| 20 Mbps                         | 15,9 s | 4,8 s  |
| Celular simulado (10 Mbps, CPU 4× mais lenta) | 56,9 s | 14,3 s |

- **Mapa compacto** (`public/maps/guaianases.map.json`, formato em `src/map-format.js`): 42,5 MB → 7,4 MB (6,7 MB → 2,7 MB com gzip). Coordenadas em inteiros com deltas, tags deduplicadas, sem `bounds` e sem a lista de nós das construções (não usados pelo jogo). Coordenadas idênticas às originais; a ferramenta confere a ida e volta antes de gravar.
- **Pré-filtro de prédios** (`nearBox` em `src/player.js`): antes de `nearPolygon`, descarta prédios cuja caixa ampliada pelo raio não contém o ponto. Resultado idêntico; vale também para a colisão a pé e a vegetação durante o jogo.
- **Divisa indexada por faixas** (`src/boundary.js`): `inside` só percorre as arestas da faixa horizontal do ponto. Resultado idêntico ao teste com todas as arestas (verificado em `tests/load-speedups.test.js`).

O mundo gerado é o mesmo: contagem de vias, construções, semáforos, travessias, locais e pontos de ônibus conferida antes e depois. Ainda não há carregamento sob demanda por setores: GPS, trânsito, imóveis e minimapa usam o mapa inteiro.
