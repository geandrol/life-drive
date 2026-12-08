# 0.4.1 — conexões
Mapa geral desenha todos os contornos de cada nível antes do asfalto, evitando contorno transversal sobre entradas conectadas. Navegação usa alternativa de busca por segmentos curtos conectados no mesmo nível quando seleção direta falha. Preserva cruzamentos independentes, níveis e limites. Não cria conexões entre vias OSM desconectadas. Testes sintéticos; trecho Rua Lepidolita precisa de validação prática.

## 0.4.1.1
Fallback de circulação manual sobre união contínua de asfalto no mesmo nível, mesmo sem nó OSM compartilhado. Amostra deslocamento a cada 15 cm, rejeita lacunas/canteiros e mudanças de nível. Não altera sentidos ou grafo do trânsito/GPS. Testes sintéticos; reprodução na Salvador Gianetti pendente.

## 0.4.1.2
Transição antecipada do nível físico do jogador ao entrar na extremidade arredondada de viaduto conectado, exigindo nó OSM comum, alinhamento e direção de movimento. Mantém nível durante aproximação ao centro da pista elevada. Descida no nó conectado. Cruzamentos independentes preservados. Validação visual no trecho real pendente.
