# Trilha v13 — o compositor do jogo

**Arquivo:** `js/45-compositor.js` (carregado antes de `js/22-sons.js` em `index.html` e `novo/index.html`).

## O que mudou
Antes, a trilha repetia o mesmo loop de 4 compassos (electro house com acordes fixos, psytrance com notas sorteadas,
ambiente com notas aleatórias). Agora o jogo **escreve faixas inteiras** de ~2 minutos e toca uma atrás da outra:

| Seção | Compassos | O que acontece |
|---|---|---|
| intro | 8 | bumbo e chimbal; baixo entra no 2º bloco, filtrado |
| build | 4 | rufada 1/4→1/8→1/16, riser, filtro abrindo, 1 compasso de respiro |
| drop A | 16 | baixo crispy/rasgado, stabs, motivo; na 2ª metade entra o ride e a melodia sobe 1 grau |
| break | 8 | sem bumbo, pad e o motivo em meio-tempo, downlifter |
| build | 4 | idem |
| drop B | 16 | melodia 2 graus acima, troca de progressão, oitava acima na 2ª metade, termina no V maior |
| outro | 8 | esvazia |

- **Progressões** por região (i–VI–III–VII, i–iv–VI–V, frígio no pântano/abismo, dórico na floresta/árvore mágica);
  1 acorde a cada 2 compassos no electro, a cada 4 no trance (medido nas referências).
- **Motivo** de 3–5 notas; frase = motivo → sequência → repetição variada → resposta, e a resposta alterna sobe/desce.
- **Humano**: acento por tempo, swing 4–7 %, micro-atraso, ghost notes, condução de vozes, viradas a cada 8 compassos.
- **Gêneros**: `eh` = electro house 128–130 (cidade); `psy` = electro-trance rasgado 140–144 (exploração/combate);
  `amb` = ambiente 86 (gelo, árvore mágica). A escolha automática por região continua a mesma do v9.9b.
- **Estúdio musical** (js/18): painel "Produtor do jogo" compõe e toca uma faixa com gênero e região à escolha.
- Console: `E.trilha.info()` mostra faixa/tom/progressão/seção; `E.trilha.proxima()` pula para a próxima faixa.

## Medidas (análise `medir_faixas.py`, a mesma usada nas 11 referências do dono)
Faixa de demo electro house (7 loops) contra a faixa das referências (Dirtyloud, Felguk, Alex Mind, FTampa, D&V, Electrixx…):

| Medida | Demo | Referências |
|---|---|---|
| sub / 60–150 / 150–500 / 500–2k / 2–6k / 6–12k (dB) | −4,7 / −3,1 / −9,2 / −16,3 / −17,1 / −20,9 | −2…−7 / −3…−7 / −8…−14 / −10…−16 / −12…−19 / −17…−23 |
| centroide no drop | 2,8 kHz | 2,0–3,1 kHz |
| troca de raiz do baixo/compasso | 0,45 | 0,23–0,75 |
| nota repetida / passo / salto | 46 % / 42 % / 19 % | 30–65 % / 25–56 % / 10–28 % |
| alternância de direção | 0,60 | 0,42–0,73 |
| crest (pico/RMS) | 13 dB | 7–11 dB (as referências são masterizadas com limitador) |

## Custo
~450–1000 nós de áudio por loop de 4 compassos (o gerador antigo: ~500–650). Os nós vivem só durante as suas notas.

## Render offline
`node ferramentas/render-trilha.mjs eh cidade 7 saida.wav` (Playwright/Chromium, OfflineAudioContext).
