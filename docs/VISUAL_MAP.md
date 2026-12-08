# Fase 1 — 0.2.6
Construções com paletas determinísticas por ID OSM, classificação residencial/comercial/prédio/galpão, fachadas projetadas com janelas, portas, portões e vitrines decorativos, telhados com cumeeiras, variações cromáticas, caixas-d'água e painéis solares ocasionais. Detalhes recortados aos polígonos originais; fachadas visíveis dependem da inclinação. Estilo em cache por construção, detalhe reduzido em zoom distante, opção desligável. A aparência não representa uma reconstrução fotográfica de imóveis reais: cores, aberturas e equipamentos são estimados/decorativos. Geometria de colisão, interiores, entradas, logos, GPS e ruas permanecem originais. Muros externos não adicionados para evitar obstáculos fictícios. Fase 2: ruas/calçadas. CI e conferência visual pendentes.

## Fase 2 — 0.2.7
Ruas com variação determinística de tons de asfalto, superfícies de terra, concreto e pavimento quando indicadas no OSM; calçadas com blocos, guias e sarjetas. Remendos, rachaduras, tampas e ralos decorativos esparsos em posições estáveis. Vagas pintadas apenas quando tags indicam estacionamento lateral; detalhes evitam cruzamentos e áreas de serviço. Faixas centrais e travessias melhoradas. Detalhes em zoom próximo, cache de geração e opção desligável. Não foram adicionadas lombadas fictícias ou novas regras físicas. Superfícies e calçadas não alteram largura navegável, rede GPS ou colisões. CI e teste visual pendentes.

## Fase 3 — 0.2.8
Postes, luminárias, lixeiras, bancos, placas decorativas e vasos, com geração determinística em vias de superfície e abrigos candidatos junto a pontos GTFS ajustados. Verificação de distância de vias, construções, trilhos, travessias, entradas, paradas e áreas de serviço; espaçamento entre objetos. Geração no carregamento, render apenas em zoom próximo e área visível, opção desligável. Objetos são cenográficos, sem colisão física nem iluminação noturna nesta fase; posição e aparência não são inventário real. CI e teste visual pendentes.

## Fase 4 — 0.2.9
Vegetação procedural variada: árvores frondosas, palmeiras, floridas, arbustos e flores. Sombras leves e movimento suave de copa, compatível com inclinação de 15°. Distribuição estável em polígonos verdes OSM (inclui jardins, bosques e áreas de recreação), recorte por área visível e cache limitado de validação. Evita ruas, construções, trilhos, áreas de serviço, entradas e mobiliário urbano. Opção para voltar à vegetação simples. Espécies e posições decorativas, não inventário botânico real; sem colisões novas. CI e verificação visual pendentes.

## Fase 5 — 0.3.0
Luz solar fixa com azimute e elevação compartilhados, sombras proporcionais à altura estimada/OSM dos imóveis, camada Canvas reutilizada com máscara de telhados e bases, sombras direcionais em veículos, jogador, postes e vegetação detalhada. Leve gradiente ambiente; opção desligável; interior mantém iluminação anterior. Sem alteração física, sem ciclo horário ainda, sem sombras 3D exatas nem iluminação noturna. CI e teste visual pendentes.

## Fase 6 — 0.3.1
Ciclo de 24 minutos reais por dia virtual, inicia às 08h, pausa com mapa/configurações e possui modos fixos dia, fim de tarde e noite. Relógio, luz solar direcional variável, transições e iluminação cenográfica de postes, veículos, fachadas e postos. Postos redesenhados em sprites vetoriais originais, paletas inspiradas em marcas e logo somente quando aprovado, ilha de bombas, cobertura parcial, vagas de 5,3 m ou 5,6 m. Validação geométrica de lote inteiro contra todas as vias de superfície próximas; acesso separado do pátio. Se não houver espaço livre, não cria vaga fictícia sobre pista. HUD busca postos utilizáveis. Sem garantia de reprodução exata do imóvel real; não há importação de fotografias. CI e teste visual pendentes.

## 0.3.1.1 — correção de postos
Corrigida chave faltante no gerador de pátios (CI anterior falhou por SyntaxError). Pátio integralmente afastado das vias, acesso de 4 m separado, validação contra vias vizinhas e projeção real do segmento; pintura termina na borda da pista. Cobertura ampliada e marcador deslocado para dentro do pátio. Trilhos verificados por segmento. Teste de regressão de acesso estreito. Validação visual no mapa real ainda pendente.

## Fase 7 — 0.3.2
Clima automático com períodos de 95 s e modos fixos, chuva/neblina graduais, tempestade com clarões moderados, umidade do pavimento e reflexos aproximados de faróis. Sem alterar aderência, colisão ou GPS. Efeitos externos não desenhados no interior; mapa e HUD preservados. Testes de transição e umidade; CI e validação visual pendentes.

## Fase 8 — 0.3.3
Web Audio API com síntese original, sem arquivos externos: motor variável, até três fontes de trânsito espacial com atenuação/pan estéreo, som ambiente diurno/noturno, chuva, trovão, freio, colisão, passos, portas, serviços e pássaros. Buzina J e botão. Volume separado, ativação após gesto, silêncio com pausa/aba oculta, ambiente abafado no interior. Sons são aproximações sintetizadas, não gravações realistas; sem música de rádio. Testes de funções puras; CI e teste auditivo em Android pendentes.

## 0.3.4 — áudio e colisões
Aumento de volume padrão, ganho de 2,3x e compressor de dinâmica; timbre de motor com mais harmônicos para alto-falantes pequenos. Colisões veiculares com retângulos orientados (SAT) nas dimensões dos sprites, teste de movimento em subpassos, liberação de sobreposição ao afastar, bloqueio de tráfego e ônibus, distância frontal projetada e pedestres contra retângulos. Opção de mostrar hitboxes para diagnóstico. Margem de seguimento não é colisão. Sem alteração na colisão com limites de ruas/edifícios. CI e teste físico/auditivo pendentes.

## 0.3.5 — identidade sonora e mixagem
Sete perfis de síntese harmônica distintos: carros comuns, esportivos, SUVs/utilitários, motos, caminhões, ônibus e trens. Frequências de combustão, marchas virtuais, filtros e ruído mecânico por categoria; áudio ferroviário posicionado por railPosition. Canal exclusivo Meu veículo, orçamento de ganho do tráfego para evitar mascaramento, ambiente e clima independentes. Corrige teste de seguimento de ônibus tratando explicitamente o veículo como ônibus. Sons sintetizados, não amostras gravadas; validação auditiva no Android e CI pendentes.

## 0.3.6 — transição de níveis
Seleção de segmento conectado orientada pelo movimento nas extremidades, preserva cruzamentos sem conexão entre níveis. Colisões usam nível de destino na transição, ignorando outros níveis; bombas só bloqueiam superfície. Limites regionais preservados. Testes sintéticos de rampas e cruzamentos; validação no mapa real pendente.

## 0.3.6.1 — ônibus em viadutos
Seleção de vias GTFS por alinhamento e continuidade do nível anterior, em vez de via mais próxima em XY. Ônibus nasce no nível e faixa correspondentes; em vias de mão única com múltiplas faixas utiliza o mesmo deslocamento lateral do tráfego. Rejeição de hitboxes com coordenadas não finitas. Testes sintéticos; reprodução específica no navegador ainda pendente.

## 0.3.6.2 — ajustes iniciais
Zoom inicial 6× (antes 5×) e volume padrão do canal Meu veículo 35% (antes 100%), com controles manuais preservados. Sem alteração de ambiente, física ou inclinação. Teste de sincronização dos valores iniciais.

## 0.3.6.3
Emendas visuais em nós OSM conectados entre níveis, sem conectar cruzamentos independentes. Tráfego segue mão direita, suavização da posição lateral entre segmentos e escolha antecipada de próxima via permitida, sem retorno automático na contramão. Jogador nasce na faixa correta, mantém controle livre. Ônibus limita deslocamento lateral e pode ajustar orientação quando bloqueado. Hitboxes retangulares de veículos >=5,8 m reduzidas 10% comprimento e 12% largura; sprites e carros comuns preservados. CI e teste no viaduto real pendentes.

## 0.3.6.4
Ponto de parada separado da posição gráfica do semáforo. Associação de faixa mapeada à aproximação por direção e nível; parada 0,8 m antes da borda da faixa (3 m de extensão), considerando comprimento visual do veículo. Carros e ônibus antecipam frenagem em segmentos anteriores e limitam avanço no vermelho/amarelo. Sem faixa associada, mantém recuo anterior. Teste sintético; conferência no cruzamento real pendente.

## 0.3.6.5
Ônibus: rejeita correspondência GTFS com via de mão única em sentido proibido; corrige deslocamento lateral na normal da via e limita centro do ônibus à faixa direita em mão dupla. Sem faixa associada, linha de parada 1,5 m antes da posição gráfica longitudinal do semáforo, considerando para-choque. Testes de regressão; validação no trecho real pendente.

## 0.3.7.1 — níveis e oclusão
Mantém nível GTFS anterior em cruzamentos ambíguos e exige nó compartilhado próximo para transição entre níveis. Oculta indicadores, rótulos e faróis de veículos inferiores quando sob pista elevada. Renderização por níveis preservada; sem alteração na importação Lajeado em execução. Testes sintéticos; confirmação no cruzamento real pendente.
