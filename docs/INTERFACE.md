# Interface no celular e tela cheia (0.4.3)

## Layout

Zonas fixas, com tamanhos que dependem da largura e da altura da tela (variáveis CSS `--tool`, `--pad`, `--stick` e `--radar` no `<body>`):

- **Superior esquerdo** (`#left-stack`): painel compacto (velocidade, hora, clima, dinheiro, combustível e condição lado a lado, rua) com o rádio logo abaixo. A altura é limitada para não alcançar o analógico.
- **Superior direito**: ferramentas (buzina, mapa, tela cheia, configurações) e, abaixo, `#radar-slot`. O minimapa continua sendo desenhado no canvas, mas na posição e no tamanho dessa área (`drawRadar` recebe `rect`).
- **Inferior**: analógico à esquerda e botões A/B/X/Y à direita. Os botões encolhem em telas baixas para não encostar no minimapa.
- **Rodapé**: só a atribuição obrigatória do OpenStreetMap. Os demais créditos ficam em Configurações.

O rádio mostra estação, música e os botões ◀ ⏻ ▶. Tocar no nome abre o volume. O ícone de ligar é um SVG, porque o caractere ⏻ não existe nas fontes do Android.

## Tela cheia

- Botão nas ferramentas (`src/fullscreen.js`), com fallback para o prefixo `webkit`. Fica escondido onde a API não existe (iPhone).
- **Tela cheia ao jogar** (Configurações): vem ligada em telas de toque e desligada no computador. A escolha fica salva.
- `public/manifest.webmanifest` usa `display: fullscreen`. Ao usar "Adicionar à tela inicial", o jogo abre sem as barras do navegador, inclusive no iPhone.

Verificado no Chrome com celular simulado (412×915 em retrato, 915×412 e 915×340 em paisagem) e em 1366×768.
