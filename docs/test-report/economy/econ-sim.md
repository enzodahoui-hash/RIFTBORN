# Laboratório de Economia — resultados da simulação

> Gerado por `node scripts/econ-sim.ts 150 2027` em 187.5 s. Semente **2027**, **150 jogadores por perfil** (900 no total), horizonte 365 dias com cortes em 7/30/90/365.
> Config: `econ-0.5.0-exp` (EXPERIMENTAL). Intervalos: IC 95% (média ± 1,96·dp/√n entre jogadores; Wilson para proporções).
> **Todo comportamento de jogador é hipótese** (ver tabela de premissas). Catálogo `hip45` = elenco HIPOTÉTICO de 45 (10 da Ordem do Eclipse), não o catálogo real.

## Premissas de comportamento (hipóteses)

```json
{
 "creditsPerWin": 40,
 "creditsPerLoss": 15,
 "dailyMissionCredits": 150,
 "dailyMissionRelic": "comum",
 "winsPerRelic": 3,
 "weeklyRelic": "raro",
 "bossEpicPerDay": 0.08,
 "achievementLegendaryPerDay": 0.02,
 "cosmeticComumPerDay": 0.5,
 "cosmeticRaroPerDay": 0.1,
 "cosmeticEpicoPerDay": 0.02,
 "marketPrice": {
  "comum": 60,
  "incomum": 120,
  "raro": 300,
  "epico": 900,
  "lendario": 3000,
  "mitico": 12000
 },
 "perfectPriceMultiplier": 20,
 "feeElasticity": 3
}
```

| Perfil | P(ativo/dia) | Partidas/dia | Compra | Reserva | Cópias mantidas | Excedente |
|---|---:|---:|---|---:|---:|---|
| Casual | 0.4 | 3 | comum | 0 | 3 | credits |
| Ativo | 0.85 | 8 | raro | 200 | 2 | credits |
| Veterano | 0.9 | 12 | epico | 1000 | 2 | fragments |
| Colecionador | 0.8 | 6 | epico | 0 | ∞ | none |
| Negociante | 0.9 | 5 | raro | 3000 | 1 | market |
| Competitivo | 0.95 | 20 | raro | 500 | 2 | credits |

## Personagens por dia ativo (meta do usuário: ~5–10, todos os métodos) — hip45, taxa 5%

| Perfil | 7 d | 30 d | 90 d | 365 d |
|---|---|---|---|---|
| Casual | 3,3 [3,2–3,5] | 4,1 [4,0–4,2] | 4,4 [4,3–4,4] | 4,7 [4,6–4,7] |
| Ativo | 4,9 [4,7–5,0] | 5,5 [5,4–5,5] | 5,8 [5,8–5,9] | 6,1 [6,1–6,1] |
| Veterano | 4,9 [4,8–5,1] | 5,7 [5,7–5,8] | 5,9 [5,8–5,9] | 6,0 [6,0–6,0] |
| Colecionador | 3,3 [3,2–3,4] | 3,9 [3,8–3,9] | 4,1 [4,1–4,2] | 4,3 [4,3–4,3] |
| Negociante | 2,4 [2,3–2,5] | 4,2 [4,1–4,3] | 5,0 [5,0–5,1] | 5,4 [5,4–5,5] |
| Competitivo | 9,4 [9,3–9,6] | 10,6 [10,5–10,7] | 11,0 [11,0–11,1] | 11,4 [11,4–11,4] |

## Oferta por jogador em 365 dias (média [IC95]) — hip45, taxa 5%

| Perfil | Personagens | Míticos | Lendários | Perfeitos | Zed | Relicários abertos | Eclipse | Duplicatas | Descartados |
|---|---|---|---|---|---|---|---|---|---|
| Casual | 681 [673–689] | 2,0 [1,8–2,2] | 16,7 [15,9–17,5] | 0,18 [0,11–0,25] | 0,45 [0,34–0,55] | 703 [695–711] | 0,91 [0,75–1,06] | 639 [631–646] | 561 [553–568] |
| Ativo | 1.899 [1.890–1.909] | 9,6 [9,1–10,2] | 65,9 [64,2–67,6] | 0,46 [0,35–0,57] | 2,21 [1,94–2,47] | 1.464 [1.457–1.470] | 7,26 [6,87–7,65] | 1.855 [1.845–1.865] | 1.812 [1.802–1.822] |
| Veterano | 1.965 [1.958–1.972] | 15,0 [14,3–15,6] | 90,6 [88,9–92,4] | 0,51 [0,40–0,62] | 3,25 [2,96–3,55] | 1.558 [1.553–1.563] | 9,69 [9,26–10,11] | 1.921 [1.914–1.928] | 1.877 [1.870–1.884] |
| Colecionador | 1.263 [1.256–1.269] | 9,2 [8,7–9,8] | 53,8 [52,4–55,2] | 0,29 [0,21–0,38] | 2,07 [1,84–2,31] | 947 [943–951] | 5,07 [4,75–5,40] | 1.219 [1.213–1.226] | 0 [0–0] |
| Negociante | 1.791 [1.780–1.802] | 8,7 [8,1–9,2] | 59,6 [57,9–61,3] | 0,41 [0,30–0,51] | 1,80 [1,57–2,03] | 1.362 [1.356–1.368] | 5,25 [4,97–5,54] | 1.747 [1.736–1.758] | 1.474 [1.465–1.483] |
| Competitivo | 3.955 [3.943–3.967] | 20,4 [19,6–21,2] | 132,3 [130,0–134,6] | 1,00 [0,83–1,17] | 4,79 [4,39–5,19] | 2.936 [2.929–2.943] | 17,55 [16,98–18,12] | 3.911 [3.898–3.923] | 3.865 [3.853–3.877] |

Taxa de perfeitos sobre todas as unidades: **0.0246%** (k=427, n=1733135, IC95 0.0224–0.0271%; teórico 1/4096 = 0,0244%).
Taxa de míticos sobre todas as unidades: **0.562%** (IC95 0.551–0.573%).

## Cosméticos por jogador em 365 dias — hip45, taxa 5%

| Perfil | Fragmentos de skin | Skins de relicário | Ativações | Transformações 3→1 | Skins permanentes (total) | Essência | Fragmentos de personagem |
|---|---|---|---|---|---|---|---|
| Casual | 116,4 [114,0–118,8] | 3,83 [3,54–4,11] | 28,9 [28,1–29,7] | 28,9 [28,2–29,6] | 61,6 [60,4–62,8] | 1.178 [1.147–1.208] | 2.510 [2.477–2.542] |
| Ativo | 250,6 [247,3–253,8] | 8,83 [8,37–9,29] | 63,4 [62,6–64,3] | 62,1 [61,1–63,1] | 134,4 [132,9–135,9] | 2.559 [2.525–2.593] | 6.293 [6.253–6.333] |
| Veterano | 266,9 [263,7–270,1] | 9,11 [8,60–9,61] | 65,6 [64,6–66,6] | 66,8 [65,8–67,8] | 141,5 [140,0–143,1] | 2.647 [2.608–2.686] | 14.481 [14.407–14.554] |
| Colecionador | 238,7 [235,8–241,5] | 8,13 [7,68–8,57] | 0,0 [0,0–0,0] | 79,2 [78,3–80,2] | 87,4 [86,3–88,5] | 2.381 [2.341–2.420] | 4.085 [4.058–4.112] |
| Negociante | 268,3 [264,7–271,9] | 8,60 [8,08–9,12] | 66,3 [65,4–67,2] | 67,0 [65,9–68,2] | 141,9 [140,3–143,6] | 2.674 [2.637–2.712] | 5.849 [5.809–5.889] |
| Competitivo | 282,1 [278,6–285,6] | 9,13 [8,65–9,62] | 69,3 [68,5–70,2] | 70,6 [69,5–71,7] | 149,1 [147,5–150,7] | 2.794 [2.759–2.829] | 13.001 [12.947–13.055] |

## Créditos — criação, remoção, concentração

| Cenário | Dia | Criados | Removidos (relicários) | Removidos (taxas) | Líquido por dia ativo | Gini (saldo) | Vendas no mercado |
|---|---:|---:|---:|---:|---:|---:|---:|
| hip45|fee0.02 | 30 | 12.473.669 | 11.500.650 | 7.441 | 44,9 | 0,527 | 3013 |
| hip45|fee0.02 | 365 | 169.957.679 | 168.888.700 | 119.860 | 3,6 | 0,531 | 41805 |
| hip45|fee0.05 | 30 | 12.538.460 | 11.562.750 | 18.267 | 44,2 | 0,530 | 2896 |
| hip45|fee0.05 | 365 | 170.140.079 | 168.878.100 | 293.334 | 3,7 | 0,526 | 38195 |
| hip45|fee0.1 | 30 | 12.582.209 | 11.582.350 | 31.350 | 44,7 | 0,523 | 2366 |
| hip45|fee0.1 | 365 | 170.150.040 | 168.683.350 | 499.764 | 3,7 | 0,520 | 32330 |
| demo13|fee0.05 | 30 | 13.211.520 | 12.213.950 | 21.351 | 45,2 | 0,526 | 3025 |
| demo13|fee0.05 | 365 | 171.520.177 | 170.248.850 | 297.948 | 3,7 | 0,529 | 38254 |
| hip45|fee0.05|altB | 30 | 12.503.354 | 11.518.500 | 17.688 | 44,7 | 0,525 | 2912 |
| hip45|fee0.05|altB | 365 | 167.646.865 | 166.406.100 | 288.567 | 3,6 | 0,529 | 38667 |
| hip45|fee0.05|elasticity0 | 30 | 12.546.008 | 11.568.400 | 22.419 | 44,1 | 0,529 | 3181 |
| hip45|fee0.05|elasticity0 | 365 | 169.795.981 | 168.481.600 | 343.134 | 3,7 | 0,530 | 44074 |
| hip45|fee0.05|elasticity8 | 30 | 12.490.493 | 11.508.450 | 15.156 | 44,9 | 0,523 | 2259 |
| hip45|fee0.05|elasticity8 | 365 | 170.142.006 | 168.935.000 | 225.444 | 3,7 | 0,517 | 29471 |
| hip45|fee0.10|elasticity0 | 30 | 12.499.912 | 11.494.850 | 45.054 | 44,5 | 0,533 | 3354 |
| hip45|fee0.10|elasticity0 | 365 | 169.526.371 | 167.888.100 | 677.784 | 3,7 | 0,528 | 44080 |
| hip45|fee0.10|elasticity8 | 30 | 12.539.631 | 11.544.250 | 18.258 | 45,3 | 0,520 | 1496 |
| hip45|fee0.10|elasticity8 | 365 | 170.247.960 | 168.981.250 | 295.710 | 3,7 | 0,521 | 19276 |

## Oferta de lendários/míticos: tabela §7 vs. alternativa B (hip45, 365 d)

| Tabela | Míticos/jogador (Ativo) | Lendários/jogador (Ativo) | Míticos/jogador (Competitivo) | % míticos no total |
|---|---|---|---|---|
| §7 experimental | 9,6 [9,1–10,2] | 65,9 [64,2–67,6] | 20,4 [19,6–21,2] | 0.562% |
| Alternativa B | 5,1 [4,7–5,4] | 45,5 [44,2–46,9] | 11,1 [10,6–11,7] | 0.302% |

> Mítico no hip45 = 4 personagens. Com a tabela §7, cada personagem mítico recebe em média (míticos/jogador ÷ 4) cópias por jogador por ano. Veredito sobre "excesso" exige uma meta de escassez aprovada pelo usuário — **INCONCLUSIVO** sem essa meta.

## Limitações

- Preços de mercado são fixos por raridade (hipótese); não há formação de preço, então "inflação" aqui = crescimento do estoque de créditos, não de preços.
- Elasticidade da taxa é hipótese (ε=3; sensibilidade ε=0 e ε=8 incluída).
- Sem simulação de comportamento adversarial (bots/fraude) — coberto por testes de regra, não por esta simulação.
- Catálogo hip45 é sintético. Re-executar quando o catálogo real de 45 for entregue.
