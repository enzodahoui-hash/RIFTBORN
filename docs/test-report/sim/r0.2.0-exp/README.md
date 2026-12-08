# Simulação de balanceamento — r0.2.0-exp

Gerado por `npm run sim` (seed 2027, 1500 partidas por formato, IA Difícil × Difícil, decks legais aleatórios). Tempo: 408.3s. Intervalos: Wilson 95%.

> Simulação com NPCs, sem jogadores reais. Indica tendências do conteúdo **experimental**; não é veredito de balanceamento. Taxas de vitória isoladas não bastam para julgar uma carta (custo, contexto, origem e frequência pesam).

## Formatos (20/25/30/40 estrelas)

| Formato | Viável | n | Nocaute | Empate | Decidido por vida | por energia | Rodadas | Energia gasta/jog. | Sobra/jog. | Desempate por iniciativa (rodadas) | Duração estimada |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Arena Subterrânea (20★) | **não** | 0 | — | — | — | — | — | — | — | — | Nenhum deck legal possível: 8 personagens distintos cabem em 20 estrelas? Não com o elenco atual. |
| Arena Imperial (25★) | sim | 1500 | 16.3% [14.5–18.2] n=1500 | 1.7% [1.1–2.4] n=1500 | 75.3% | 6.8% | 3.94 | 13.68 | 0.98 | 4.9% [4.4–5.5] n=5910 | ~55s |
| Arena Nexus (30★) | sim | 1500 | 23.7% [21.6–25.9] n=1500 | 1.0% [0.6–1.6] n=1500 | 68.7% | 6.6% | 3.93 | 13.67 | 0.99 | 4.2% [3.7–4.7] n=5893 | ~55s |
| Arena dos Imortais (40★) | sim | 1500 | 23.7% [21.6–25.9] n=1500 | 1.1% [0.7–1.7] n=1500 | 68.7% | 6.6% | 3.93 | 13.67 | 0.99 | 4.2% [3.7–4.8] n=5892 | ~55s |

## Personagens — Arena Imperial (25★)

| Personagem | ★ | Raridade | Em mão | Jogado | Vitória de rodada | Vitória de partida c/ carta na mão | Energia média |
|---|---|---|---|---|---|---|---|
| O Exilado | 5 | mitico | 668 | 668 | 83.7% [80.7–86.3] n=668 | 59.6% [55.8–63.2] n=668 | 2.82 |
| Kenshi | 3 | raro | 1036 | 1031 | 81.3% [78.8–83.5] n=1031 | 50.1% [47.1–53.1] n=1036 | 4.37 |
| Nyx | 4 | lendario | 902 | 890 | 70.4% [67.4–73.4] n=890 | 55.8% [52.5–59.0] n=902 | 2.95 |
| Vespera | 5 | mitico | 645 | 644 | 68.0% [64.3–71.5] n=644 | 62.5% [58.7–66.1] n=645 | 5.13 |
| Don Capone | 4 | lendario | 869 | 869 | 67.9% [64.7–70.9] n=869 | 54.9% [51.6–58.2] n=869 | 3.68 |
| Mordek | 4 | epico | 869 | 857 | 65.8% [62.6–68.9] n=857 | 49.3% [45.9–52.6] n=869 | 6.18 |
| Madame Rouge | 3 | epico | 1022 | 1017 | 49.9% [46.8–52.9] n=1017 | 47.0% [43.9–50.0] n=1022 | 2.75 |
| MK-09 | 2 | incomum | 1232 | 1172 | 46.0% [43.2–48.9] n=1172 | 39.9% [37.2–42.6] n=1232 | 5.15 |
| Frangolino | 2 | comum | 1226 | 1191 | 30.7% [28.2–33.4] n=1191 | 43.8% [41.0–46.6] n=1226 | 4.11 |
| Brutus | 2 | incomum | 1225 | 1210 | 30.7% [28.1–33.3] n=1210 | 49.6% [46.8–52.3] n=1225 | 1.61 |
| Dr. Glitch | 3 | raro | 1073 | 1064 | 29.1% [26.5–31.9] n=1064 | 48.1% [45.1–51.1] n=1073 | 1.73 |
| Mão Leve | 2 | comum | 1233 | 1207 | 16.7% [14.7–18.9] n=1207 | 43.9% [41.1–46.7] n=1233 | 2.25 |

## Origens — Arena Imperial

| Origem | Bônus ativo (mãos com a origem) | Vitória com bônus ativo |
|---|---|---|
| projeto-zero | 19.6% [17.8–21.4] n=1928 | 39.3% [34.5–44.3] n=377 |
| selvagens | 20.1% [18.5–21.9] n=2040 | 44.0% [39.3–48.9] n=411 |
| sindicato | 14.8% [13.2–16.6] n=1647 | 54.5% [48.2–60.6] n=244 |
| abismo | 9.5% [8.0–11.1] n=1383 | 59.5% [51.0–67.6] n=131 |
| submundo | 17.5% [15.8–19.3] n=1817 | 51.9% [46.4–57.3] n=318 |
| imperio | 10.9% [9.5–12.6] n=1536 | 67.9% [60.5–74.5] n=168 |

## Raridade e custo (vitória de rodada por carta jogada)

| Raridade | Vitória de rodada |
|---|---|
| incomum | 38.2% [36.3–40.2] n=2382 |
| lendario | 69.2% [67.0–71.3] n=1759 |
| raro | 54.8% [52.7–56.9] n=2095 |
| comum | 23.6% [22.0–25.4] n=2398 |
| epico | 57.2% [54.9–59.4] n=1874 |
| mitico | 76.0% [73.6–78.2] n=1312 |

| Estrelas da carta | Vitória de rodada |
|---|---|
| 2★ | 30.9% [29.6–32.2] n=4780 |
| 3★ | 53.2% [51.4–54.9] n=3112 |
| 4★ | 68.1% [66.3–69.8] n=2616 |
| 5★ | 76.0% [73.6–78.2] n=1312 |

| Estrelas do deck | Vitória de partida |
|---|---|
| 21 | 27.1% [16.6–41.0] n=48 |
| 22 | 43.1% [35.6–51.1] n=153 |
| 23 | 42.7% [38.4–47.2] n=475 |
| 24 | 48.3% [45.0–51.7] n=863 |
| 25 | 53.1% [50.6–55.7] n=1461 |

Energia média investida por rodada (R1..R4): 1.47 · 2.25 · 4.94 · 5.34

## Escada de dificuldade da IA (Arena Imperial, 600 partidas por par, assentos alternados)

| Mais forte esperado | Contra | Vitória do primeiro | Empate |
|---|---|---|---|
| normal | facil | 67.0% [63.1–70.6] n=600 | 0.5% [0.2–1.5] n=600 |
| dificil | facil | 68.3% [64.5–71.9] n=600 | 0.7% [0.3–1.7] n=600 |
| especialista | facil | 61.5% [57.5–65.3] n=600 | 0.7% [0.3–1.7] n=600 |
| dificil | normal | 57.0% [53.0–60.9] n=600 | 1.2% [0.6–2.4] n=600 |
| especialista | normal | 57.2% [53.2–61.1] n=600 | 0.3% [0.1–1.2] n=600 |
| especialista | dificil | 54.7% [50.7–58.6] n=600 | 1.3% [0.7–2.6] n=600 |

## Personalidades (Difícil com personalidade × Difícil equilibrada, 600 partidas)

| Personalidade | Vitória | Energia gasta/jog. |
|---|---|---|
| agressiva | 60.7% [56.7–64.5] n=600 | 13.45 |
| defensiva | 56.8% [52.8–60.7] n=600 | 13.66 |
| economica | 44.3% [40.4–48.3] n=600 | 13.39 |
| imprevisivel | 51.5% [47.5–55.5] n=600 | 13.67 |
| energia | 50.3% [46.3–54.3] n=600 | 14.01 |
| habilidades | 52.8% [48.8–56.8] n=600 | 13.68 |
