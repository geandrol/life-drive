# Clima e estações do ano (0.4.4)

O clima automático segue o calendário do jogo (`src/weather.js`):

- **Estações:** cada uma dura 4 dias do jogo (1 dia = 24 min reais). O jogo começa na estação real de São Paulo na data em que a página foi aberta (`seasonOfDate`).
- **Blocos de 3 horas do jogo:** o tempo é sorteado por bloco, de forma determinística (mesma semente, mesmo tempo). As chances dependem da estação e da hora.
- **A manhã do primeiro dia é sempre de sol.**

| Estação   | Chuva ou temporal | Característica              |
| --------- | ----------------- | --------------------------- |
| Verão     | ~35%              | temporais concentrados das 12h às 21h |
| Primavera | ~26%              |                             |
| Outono    | ~16%              | neblina de manhã            |
| Inverno   | ~6%               | seco, neblina de manhã      |

Antes, o clima seguia um ciclo fixo de 95 s por tempo, com chuva ou tempestade em 43% do tempo.

Em Configurações, "Estação do ano" permite fixar uma estação, e "Clima" ainda permite fixar um tempo. O painel mostra o tempo e a estação (ex.: "Chuva · Verão").
