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

## econ-0.8.0-exp — parâmetros V5 (2026-12-09)
Fonte: diretiva V5 §2–§3. Implementados em `app/src/economy/tables.ts`, `app/src/meta/config.ts` e liquidação em `app/server/match.ts`.

| Item | Valor |
|---|---|
| Pacote inicial | 10 personagens + 600 créditos + 1 relicário comum; relicário comum do tutorial ao fim da 1ª partida |
| Créditos por partida | NPC 60/35/20 (vitória/empate/derrota), só nas 30 primeiras do dia; PvP 75/44/25 |
| 1ª vitória do dia | +100 créditos |
| XP de unidade | 30/20/12 + 2 por rodada (máx. +8), ×1,25 em PvP; níveis em 0/100/300/700/1500; maestria a cada 500 depois disso |
| Organização | XP 40/25/15; próximo nível = 100 + 40(n−1) + 5(n−1)²; 100 créditos por nível, relicário comum a cada 5, raro a cada 10 (o mais raro substitui) |
| Relicários | 150 / 450 / 1100 / 3000 créditos; 1–5 personagens; pity: raro garantido após 20 aberturas sem raro |
| Mercado | taxa 5%, preço mínimo 10, troca direta sem taxa e sem créditos |
| Abandono | quem abandona não recebe nada; abandono antes de 2 rodadas não paga ninguém |

**Pendentes da V5 (não implementados):** fontes de fragmentos Eclipse, custos da oficina cosmética V5, teto de 10 min para a prorrogação anti-snipe (o leilão de até 24 h e a prorrogação de 2 min já valem), desbloqueio de regiões por nível.

**Simulação:** nenhuma simulação foi rodada com os números V5 (nem as 10 mil partidas nem a economia de 90 dias). Veredito: **INCONCLUSIVO**. Os valores são da diretiva, não validados por evidência.

## quests-0.1.0-exp e campaign-s1-0.1.0-exp — novas fontes (V5-4, 2026-12-09)
Valores da V5 §4–5, aplicados como estão:

| Fonte | Valor |
|---|---|
| Diárias | jogar 3 → 100 cr; vencer 2 → relicário comum; ativar bônus 3× → 50 cr + 20 XP org.; cada uma +100 XP de passe |
| Semanais | 15 partidas → relicário raro; 8 vitórias → 500 cr; 5 origens → 10 fragmentos Eclipse; 3 encontros de campanha → relicário comum; cada uma +300 XP de passe |
| Mensais | 60 partidas → épico; 30 vitórias → 1500 cr; 20 bases novas → lendário |
| Conquistas | 100 / 300 / 1000 cr; "sete campanhas" também dá 1 relicário Eclipse |
| Login (7 dias) | 50 cr, 100 cr, relicário comum, 100 cr, 20 essência, 200 cr, relicário raro |
| Passe gratuito | nível ímpar 50 cr, par 10 essência; ×5 comum, ×10 raro, ×25 épico, ×50 lendário |
| Campanha | 1ª conclusão de capítulo: 100/200/350 cr + relicário comum/raro/épico; capítulo 3 também dá 20 fragmentos Eclipse |

Teto teórico de entrada por semana, sem campanha e sem partidas: diárias ≈ 7 × 150 cr + 7 relicários comuns; semanais 500 cr + 1 raro + 1 comum + 10 fragmentos Eclipse; login ≈ 550 cr + 20 essência + 1 comum + 1 raro.

**Veredito: INCONCLUSIVO.** Não há simulação de 90 dias com essas fontes, e a meta de 5–10 unidades por dia não foi verificada.
