# RIFTBORN — Economia

Atualizado em 2026-12-08. Configuração: `app/src/economy/tables.ts` (**econ-0.6.0-exp**, EXPERIMENTAL).

## Princípios (fixos)
- **Duas moedas.** Créditos são gratuitos, ganhos jogando, e movem a economia competitiva e o mercado. A moeda premium é só cosmética.
- **Sem conversão em dinheiro real.** Sem conversão premium→créditos, sem chaves, sem sorteio pago (relicários de recrutamento não se compram com dinheiro nem com premium).
- **Ledger de dupla entrada.** Toda mudança de valor tem chave de idempotência e transação atômica (núcleo testado: 54 testes).

## Relicários de recrutamento
| Tipo | Recompensas | Personagens (mín.) | Preço em créditos |
|---|---:|---:|---:|
| Comum | 3 | 1 | 150 |
| Raro | 4 | 2 | 400 |
| Épico | 5 | 3 | 900 |
| Lendário | 7 | 4 | 2400 |
| Eclipse | 10 | 6 | não vendido |

## Míticos
- **Emissão: só por sorte rara em relicário ou campanha difícil.**
  - Não fabricáveis: `mythicCraftable: false`.
  - Sem venda em loja.
  - Campanha difícil: **não iniciada**.
- **Revenda entre jogadores desativada.** Controlada por `MARKET_RULES.mythicTradable = false`; o sistema já suporta as duas posições e aguarda decisão do usuário.
- **Chance atual por unidade:** comum 0.1%, raro 0.3%, épico 1%, lendário 3%, Eclipse 10%.
  - A V4 pede "sorte extremamente rara"; o Eclipse a 10% é **alto**.
  - A revisão será feita com simulação de cenários de emissão, porque a regra 5 exige n, IC e semente.

## Simulação anterior
- Fonte: `docs/test-report/economy/econ-sim.md`, `econ-0.5.0-exp`. Semente 2027, 900 jogadores, 365 dias, catálogo hipotético de 45.
- **Precisa ser refeita** com o elenco de 70 e econ-0.6.0.

## Pendências
- Gráficos e volume de preço: só com histórico real de transações, nunca dados fictícios.
- Proteção contra contas alternativas e manipulação de preço: exige servidor e contas (V4-2).
- Pagamentos reais: permanecem em sandbox até aprovação do fluxo financeiro.

## econ-0.7.0-exp — faucets liquidados pelo servidor (V4-2)
Todos os valores são **propostas provisórias** em `app/src/economy/tables.ts`; nenhum foi simulado ainda.

**Pacote inicial (`starterCharacters`)**
- 10 personagens, nenhum mítico, uma vez por conta (chave `starter:<conta>`).
- IVs sorteados pelo RNG do servidor.
- Formam um deck legal de 25★ (teste).

**Recompensa de partida (`matchRewards`)**

| Modo | Vitória | Empate | Derrota |
|---|---|---|---|
| NPC | 30 | 15 | 8 |
| Casual | 40 | 20 | 10 |
| Ranqueada | 50 | 25 | 12 |

- Paga uma vez por (partida, conta).
- **Derrota nunca custa créditos.**

**Anti-farm**
- Quem desiste não recebe nada.
- Desistência antes de 2 rodadas não paga ninguém e não mexe no rating.
- Partidas NPC pagam créditos só nas primeiras **20 por dia UTC** (`npcDailyCreditMatches`); o XP continua.

**XP de unidade (`unitProgress`)**
- 40, 25 ou 15 XP (vitória, empate, derrota) para as 4 cartas sorteadas.
- Níveis 1–5 em 0/100/300/700/1500 XP; maestria a cada 500 XP acima disso.
- **Sem efeito em combate** até aprovação.

**Nível da organização:** calculado com o XP guardado no servidor, e o próprio servidor concede as recompensas (fecha o achado D-S2 nesse caminho).

**Pendente:** simular o fluxo de créditos por jogador/dia com esses valores (Monte Carlo com semente) antes de qualquer ajuste. Hoje o veredito é **INCONCLUSIVO**.
