# Simulação da escada ranqueada (meta-0.1.0-exp)

Comando: `node scripts/ladder-sim.ts 1000 20 2027` · 1000 bots × 20 réplicas (sementes 2027..2046) · 5.1 s.

**Modelo SINTÉTICO**: habilidade oculta ~ N(1000, 200); P(vitória) = expectativa Elo entre habilidades reais. Não usa o motor de combate, não prevê jogadores reais — serve para verificar a FORMA da escada com os parâmetros de `META_CONFIG.ranked`. IC 95% = t de Student entre réplicas.

## temporada-1 (60 partidas)

| Faixa | Parcela dos jogadores (IC 95%) |
|---|---|
| Escória | 95.7% [95.6–95.8] |
| Iniciante | 4.3% [4.2–4.4] |
| Mediano | 0.0% [0.0–0.0] |
| Avançado | 0.0% [0.0–0.0] |
| Superior | 0.0% [0.0–0.0] |
| Mestre | 0.0% [0.0–0.0] |
| Lenda | 0.0% [0.0–0.0] |
| Desafiante | 0.0% [0.0–0.0] |

Correlação de Spearman habilidade↔pontos: 0.863 [0.860–0.867] · no piso (0 pontos): 0.7% [0.6–0.8] · pontos médios: 193

## temporada-1 (200 partidas)

| Faixa | Parcela dos jogadores (IC 95%) |
|---|---|
| Escória | 27.2% [27.0–27.4] |
| Iniciante | 59.8% [59.5–60.0] |
| Mediano | 12.7% [12.5–12.9] |
| Avançado | 0.3% [0.2–0.3] |
| Superior | 0.0% [0.0–0.0] |
| Mestre | 0.0% [0.0–0.0] |
| Lenda | 0.0% [0.0–0.0] |
| Desafiante | 0.0% [0.0–0.0] |

Correlação de Spearman habilidade↔pontos: 0.946 [0.944–0.948] · no piso (0 pontos): 0.0% [0.0–0.0] · pontos médios: 546

## 2 temporadas (200 + reset)

| Faixa | Parcela dos jogadores (IC 95%) |
|---|---|
| Escória | 7.7% [7.5–7.8] |
| Iniciante | 47.5% [47.3–47.7] |
| Mediano | 38.7% [38.5–38.9] |
| Avançado | 5.9% [5.9–6.0] |
| Superior | 0.1% [0.1–0.2] |
| Mestre | 0.0% [0.0–0.0] |
| Lenda | 0.0% [0.0–0.0] |
| Desafiante | 0.0% [0.0–0.0] |

Correlação de Spearman habilidade↔pontos: 0.964 [0.963–0.965] · no piso (0 pontos): 0.0% [0.0–0.0] · pontos médios: 773

