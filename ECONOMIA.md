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
