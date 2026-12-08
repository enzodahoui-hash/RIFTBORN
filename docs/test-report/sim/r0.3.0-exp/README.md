# Simulação de balanceamento — r0.3.0-exp

Gerado por `npm run sim` (seed 2027, 1500 partidas por formato, IA Difícil × Difícil, decks legais aleatórios). Tempo: 314.6s. Intervalos: Wilson 95%.

> Simulação com NPCs, sem jogadores reais. Indica tendências do conteúdo **experimental**; não é veredito de balanceamento. Taxas de vitória isoladas não bastam para julgar uma carta (custo, contexto, origem e frequência pesam).

## Formatos (20/25/30/40 estrelas)

| Formato | Viável | n | Nocaute | Empate | Decidido por vida | por energia | Rodadas | Energia gasta/jog. | Sobra/jog. | Desempate por iniciativa (rodadas) | Duração estimada |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Arena Subterrânea (20★) | sim | 1500 | 1.1% [0.7–1.8] n=1500 | 1.4% [0.9–2.1] n=1500 | 91.9% | 5.6% | 4 | 13.98 | 1.14 | 8.2% [7.5–8.9] n=5995 | ~56s |
| Arena Imperial (25★) | sim | 1500 | 14.7% [13.0–16.5] n=1500 | 0.9% [0.6–1.6] n=1500 | 79.1% | 5.3% | 3.94 | 13.96 | 1.03 | 3.6% [3.2–4.1] n=5907 | ~55s |
| Arena Nexus (30★) | sim | 1500 | 23.1% [21.0–25.3] n=1500 | 1.1% [0.7–1.7] n=1500 | 70.5% | 5.4% | 3.9 | 13.99 | 1.03 | 2.8% [2.4–3.2] n=5854 | ~55s |
| Arena dos Imortais (40★) | sim | 1500 | 27.2% [25.0–29.5] n=1500 | 0.7% [0.4–1.3] n=1500 | 66.7% | 5.3% | 3.89 | 14.05 | 0.98 | 2.6% [2.2–3.0] n=5836 | ~55s |

## Personagens — Arena Imperial (25★)

| Personagem | ★ | Raridade | Em mão | Jogado | Vitória de rodada | Vitória de partida c/ carta na mão | Energia média |
|---|---|---|---|---|---|---|---|
| Kaori | 5 | lendario | 265 | 265 | 94.3% [90.9–96.5] n=265 | 65.3% [59.4–70.8] n=265 | 1.57 |
| Zed | 5 | mitico | 254 | 253 | 90.9% [86.7–93.9] n=253 | 61.0% [54.9–66.8] n=254 | 3.04 |
| O Exilado | 5 | mitico | 271 | 271 | 86.3% [81.7–89.9] n=271 | 63.1% [57.2–68.6] n=271 | 2.76 |
| Renji | 5 | lendario | 259 | 258 | 79.8% [74.5–84.3] n=258 | 65.6% [59.7–71.2] n=259 | 3.93 |
| Rin | 3 | raro | 637 | 629 | 79.5% [76.2–82.5] n=629 | 51.8% [47.9–55.7] n=637 | 2.19 |
| Mestre Shigure | 5 | lendario | 239 | 239 | 77.0% [71.2–81.9] n=239 | 49.4% [43.1–55.7] n=239 | 3.68 |
| Kenshi | 3 | raro | 610 | 604 | 76.2% [72.6–79.4] n=604 | 56.1% [52.1–60.0] n=610 | 5.47 |
| Don Capone | 4 | lendario | 424 | 420 | 73.8% [69.4–77.8] n=420 | 63.9% [59.2–68.3] n=424 | 4.59 |
| Oniro | 4 | epico | 434 | 434 | 67.7% [63.2–72.0] n=434 | 57.6% [52.9–62.2] n=434 | 2.43 |
| Vespera | 5 | mitico | 256 | 252 | 65.9% [59.8–71.4] n=252 | 63.7% [57.6–69.3] n=256 | 6 |
| Kuro Hana | 4 | epico | 447 | 445 | 65.4% [60.9–69.7] n=445 | 47.0% [42.4–51.6] n=447 | 4.71 |
| Mordek | 4 | epico | 440 | 432 | 63.2% [58.5–67.6] n=432 | 45.5% [40.9–50.1] n=440 | 7.34 |
| Jin | 3 | raro | 637 | 627 | 60.1% [56.2–63.9] n=627 | 47.4% [43.6–51.3] n=637 | 2.38 |
| Nyx | 4 | lendario | 412 | 408 | 59.6% [54.7–64.2] n=408 | 57.3% [52.5–62.0] n=412 | 5.01 |
| Madame Rouge | 3 | epico | 649 | 643 | 49.9% [46.1–53.8] n=643 | 49.2% [45.3–53.0] n=649 | 4.03 |
| Karasu | 2 | incomum | 828 | 816 | 41.8% [38.5–45.2] n=816 | 47.1% [43.7–50.5] n=828 | 1.43 |
| MK-09 | 2 | incomum | 861 | 824 | 35.6% [32.4–38.9] n=824 | 36.7% [33.5–40.0] n=861 | 6.23 |
| Taro | 2 | comum | 850 | 830 | 35.3% [32.1–38.6] n=830 | 42.6% [39.3–45.9] n=850 | 2.89 |
| Frangolino | 2 | comum | 862 | 835 | 26.9% [24.0–30.1] n=835 | 43.2% [39.9–46.5] n=862 | 4.56 |
| Dr. Glitch | 3 | raro | 636 | 630 | 24.1% [20.9–27.6] n=630 | 45.6% [41.8–49.5] n=636 | 2.2 |
| Brutus | 2 | incomum | 864 | 850 | 22.5% [19.8–25.4] n=850 | 49.4% [46.1–52.8] n=864 | 1.94 |
| Mão Leve | 2 | comum | 865 | 849 | 8.6% [6.9–10.7] n=849 | 43.6% [40.3–46.9] n=865 | 2.27 |

## Origens — Arena Imperial

| Origem | Bônus ativo (mãos com a origem) | Vitória com bônus ativo |
|---|---|---|
| abismo | 3.1% [2.0–4.7] n=675 | 71.4% [50.0–86.2] n=21 |
| ordem-do-eclipse | 59.9% [58.0–61.7] n=2708 | 52.2% [49.8–54.6] n=1621 |
| projeto-zero | 9.7% [8.2–11.4] n=1365 | 45.5% [37.2–54.0] n=132 |
| sindicato | 8.4% [6.8–10.3] n=990 | 74.7% [64.4–82.8] n=83 |
| imperio | 5.6% [4.3–7.4] n=834 | 66.0% [51.7–77.8] n=47 |
| selvagens | 10.9% [9.4–12.5] n=1557 | 40.8% [33.7–48.4] n=169 |
| submundo | 8.5% [7.0–10.2] n=1177 | 61.0% [51.2–70.0] n=100 |

## Raridade e custo (vitória de rodada por carta jogada)

| Raridade | Vitória de rodada |
|---|---|
| epico | 60.3% [58.2–62.5] n=1954 |
| mitico | 81.2% [78.3–83.8] n=776 |
| lendario | 75.0% [72.8–77.1] n=1590 |
| incomum | 33.1% [31.3–35.0] n=2490 |
| raro | 59.8% [57.9–61.7] n=2490 |
| comum | 23.5% [21.9–25.2] n=2514 |

| Estrelas da carta | Vitória de rodada |
|---|---|
| 2★ | 28.3% [27.1–29.6] n=5004 |
| 3★ | 57.8% [56.0–59.5] n=3133 |
| 4★ | 66.0% [63.9–67.9] n=2139 |
| 5★ | 82.6% [80.6–84.4] n=1538 |

| Estrelas do deck | Vitória de partida |
|---|---|
| 18 | 100.0% [20.7–100.0] n=1 |
| 19 | 20.0% [3.6–62.4] n=5 |
| 20 | 34.3% [20.8–50.8] n=35 |
| 21 | 30.1% [20.8–41.4] n=73 |
| 22 | 36.5% [30.0–43.6] n=189 |
| 23 | 41.3% [36.9–45.8] n=463 |
| 24 | 50.5% [47.2–53.9] n=861 |
| 25 | 55.0% [52.3–57.6] n=1373 |

Energia média investida por rodada (R1..R4): 1.29 · 1.98 · 4.02 · 7.06

## Escada de dificuldade da IA (Arena Imperial, 400 partidas por par, assentos alternados)

| Mais forte esperado | Contra | Vitória do primeiro | Empate |
|---|---|---|---|
| normal | facil | 64.8% [59.9–69.3] n=400 | 0.0% [0.0–1.0] n=400 |
| dificil | facil | 62.3% [57.4–66.9] n=400 | 0.8% [0.3–2.2] n=400 |
| especialista | facil | 60.3% [55.4–64.9] n=400 | 0.5% [0.1–1.8] n=400 |
| dificil | normal | 54.3% [49.4–59.1] n=400 | 1.0% [0.4–2.5] n=400 |
| especialista | normal | 61.3% [56.4–65.9] n=400 | 0.8% [0.3–2.2] n=400 |
| especialista | dificil | 59.3% [54.4–64.0] n=400 | 1.3% [0.5–2.9] n=400 |

## Personalidades (Difícil com personalidade × Difícil equilibrada, 400 partidas)

| Personalidade | Vitória | Energia gasta/jog. |
|---|---|---|
| agressiva | 62.0% [57.2–66.6] n=400 | 13.61 |
| defensiva | 55.8% [50.9–60.5] n=400 | 13.98 |
| economica | 42.5% [37.7–47.4] n=400 | 13.77 |
| imprevisivel | 50.2% [45.4–55.1] n=400 | 13.98 |
| energia | 46.0% [41.2–50.9] n=400 | 14.34 |
| habilidades | 49.8% [44.9–54.6] n=400 | 13.97 |
