# 0.4.1 — conexões
Mapa geral desenha todos os contornos de cada nível antes do asfalto, evitando contorno transversal sobre entradas conectadas. Navegação usa alternativa de busca por segmentos curtos conectados no mesmo nível quando seleção direta falha. Preserva cruzamentos independentes, níveis e limites. Não cria conexões entre vias OSM desconectadas. Testes sintéticos; trecho Rua Lepidolita precisa de validação prática.

## 0.4.1.1
Fallback de circulação manual sobre união contínua de asfalto no mesmo nível, mesmo sem nó OSM compartilhado. Amostra deslocamento a cada 15 cm, rejeita lacunas/canteiros e mudanças de nível. Não altera sentidos ou grafo do trânsito/GPS. Testes sintéticos; reprodução na Salvador Gianetti pendente.
