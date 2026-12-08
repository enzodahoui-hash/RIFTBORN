# RIFTBORN — Balanceamento

Atualizado em 2026-12-08. **Nenhum número é definitivo** (V4 §20). Os parâmetros vivem em arquivos de
configuração (`app/src/combat/content.ts`, `app/src/combat/modes.ts`), nunca espalhados pelo código.

## Regras fixas do duelo (V4 §4; implementadas e testadas)
- Deck: 8 distintos, até 25★ na arena principal. Mão: 4 sorteados sem reposição. Vida 15, energia 15, até 4 rodadas, decisão em 15 s.
- Energia mínima de 1 por rodada, com reserva para as rodadas restantes. Sem recuperação automática. Sem Fury.
- Ataque = poder efetivo × (energia + 1) + modificadores.
- Desempate do confronto: maior poder base, depois iniciativa sorteada.
- Partida: decide pela vida restante, depois pela energia restante, depois empate.
- Bônus de origem com 2+ personagens distintos entre os 4 sorteados; pode haver mais de um ativo.
- Limite de habilidades por raridade: comum e incomum 1; raro e épico 2; lendário e mítico 3. O bônus de origem não conta.

## Estado atual — r0.3.0-exp (20 personagens: 10 do Eclipse + 10 legado nas simulações)
Fonte: `docs/test-report/sim/r0.3.0-exp/README.md` (semente 2027, n = 1500 partidas por formato, Wilson 95%). Na Arena Imperial (25★):
- **Dominantes**:
  - Kaori: 94.3% de vitória de rodada [90.9–96.5], n = 265.
  - Zed: 90.9% [86.7–93.9], n = 253.
- **Fracos**:
  - Brutus: 22.5% [19.8–25.4], n = 850.
  - Dr. Glitch: 24.1% [20.9–27.6], n = 630.
  - Frangolino: 26.9% [24.0–30.1], n = 835.
- Desempate por iniciativa em 3.6% das rodadas [3.2–4.1], n = 5907.

**Veredito: INCONCLUSIVO** para o lançamento. O elenco simulado não é o de lançamento: são 70 personagens, e 60 deles ainda sem números.

## r0.4.0-exp — 70 personagens (V4-1, 2026-12-08)
- **Propostas provisórias.**
  - Os 60 personagens fora do Eclipse vêm de um **orçamento por raridade e estrelas** (`STAR_BUDGET`), com inclinação poder/dano que preserva o total (`LEAN`).
  - As habilidades usam só efeitos que o motor já resolve.
  - Bônus provisórios das 6 origens: Vértice Dano +1; Ferrum +1 de energia ao vencer; Coroa Partida Poder +1; Instinto Dano recebido -1; Véu Ataque adversário -6; Desvio Ataque +8.
  - Arquivo: `app/src/combat/content-v4.ts`.
  - Ajuste 1: `MIN_POWER = 5`, porque comuns com poder 4 ficavam injogáveis.
- **Simulação:** `npm run sim -- n=1000 seed=2027 ladder=200`; relatório em `docs/test-report/sim/r0.4.0-exp/README.md`; NPCs usam só o elenco oficial.

| Achado (Arena Imperial 25★, Wilson 95%) | Valor | Leitura |
|---|---|---|
| Vitória com bônus de origem ativo, por origem | Instinto 45.7% [38.9–52.7] n=197 … Eclipse 60.7% [52.6–68.3] n=145; demais 50.5–56.5% | Origens próximas; **Eclipse acima** (bônus -8 de ataque, mín. 5). Candidato a revisão, mas é número **aprovado**, então não alterado. |
| Mais fortes (vitória de rodada) | Aurel 98.6% [92.2–99.7] n=69; Dra. Íris Volt 98.2% [90.6–99.7] n=56 | Combinação Poder +2 com proteção de poder é eficiente demais. Candidatos a ajuste. |
| Mais fracos | Aldo da Guarda 11.4% [7.2–17.8] n=140; Senhor Troco 14.6% [9.9–20.9] n=158 (era 5.7% antes do ajuste 1) | Habilidades defensivas de comuns 2★ pouco valem. Candidatos a buff. |
| Partida decidida por nocaute (25★) | 6.8% [5.4–8.5] n=1000 | Quase toda partida vai às 4 rodadas e decide por vida. |
| Desempate por iniciativa | 4.7% [4.1–5.4] n=3981 rodadas | Aceitável. |

**Veredito: INCONCLUSIVO.**
- n por personagem é baixo (≈50–170 mãos).
- A IA é a única população testada.
- Próxima iteração: n ≥ 5000 por formato, eficiência por estrela e matriz de origens.
