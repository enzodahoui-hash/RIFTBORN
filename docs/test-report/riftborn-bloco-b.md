# RIFTBORN — Bloco B: migração do elenco (r0.3.0-exp)

Data: 2026-12-08. Decisão: ADR 0007. Perguntas novas: R12–R14 em `docs/game-design/open-questions.md`.

## O que mudou
- **Ruleset `r0.3.0-exp`** (`app/src/combat/content.ts`):
  - os 10 personagens da Ordem do Eclipse, com a tabela §4 e as habilidades §5, todos `status: 'oficial'`;
  - o bônus da origem: Ataque adversário −8 (mín. 5), ativo com ≥2 personagens distintos do Eclipse entre os 4 sorteados, aplicado só às cartas do Eclipse e válido a partida inteira;
  - os 12 personagens do protótipo como `legado`, com os mesmos ids e números;
  - `r0.2.0-exp` continua arquivado e exportado em `RULESET_R020` e `RULESETS`.
- **Motor** (só acréscimos):
  - nova condição `oppLifeLte`;
  - veneno com `stack:false`, que não acumula;
  - a proteção de dano também ignora a redução de dano recebido do perdedor;
  - `ModeConfig.allowLegacy` com o código de deck `LEGACY` (nenhuma arena atual o desliga);
  - `Ruleset.origins` é parcial: uma origem sem bônus nunca ativa.
- **Origens**:
  - `OriginId` reúne as 6 legadas e as 7 oficiais;
  - paletas, iluminação, símbolos e cenas placeholder foram estendidos;
  - o filtro da coleção marca as origens legadas com "(legado)".
- **Cliente**:
  - a coleção demo ganha unidades do Eclipse, acrescentadas no fim para não alterar as seeds antigas;
  - a carta usa a Full Art servida (9 personagens). Taro, ainda em staging, mantém o placeholder;
  - as cartas do protótipo levam o selo "LEGADO";
  - a biografia aparece como "pendente", sem texto inventado.

## Testes executados (resultado real)
| Suíte | Resultado |
|---|---|
| `npm run test:combat` (56 antigos + 14 novos do Eclipse) | 70/70 |
| `npm run test:economy` | 40/40 |
| `npm run test:riftborn` (inclui 3 novos de correspondência ruleset × catálogo) | 14/14 |
| `tests/flows.mjs` | 30/30 |
| `tests/battle.mjs` | 22/22 |
| `tests/riftborn.mjs` | 100/100 |
| `tests/economy.mjs` | 54/54 |
| `tests/e2e.mjs` | 70 rotas×viewports, 0 erros de console, 0 overflow |
| `tsc --noEmit` | limpo |

## Simulação (`npm run sim`, seed 2027, n=1500 por formato, IA Difícil × Difícil, Wilson 95%)
O relatório completo está em `docs/test-report/sim/r0.3.0-exp/`. O de r0.2.0 foi movido para `sim/r0.2.0-exp/`.
- A Arena Subterrânea (20★) passou a ser viável; com o elenco antigo não havia deck legal possível.
- **Arena Imperial**: nocaute em 14,7% [13,0–16,5] e empate em 0,9% [0,6–1,6].
- **Sinais** (não são vereditos):
  - Kaori vence 94,3% [90,9–96,5] das rodadas investindo em média só 1,57 de energia;
  - Zed vence 90,9% [86,7–93,9] das rodadas;
  - Mão Leve (legado) vence 8,6% das rodadas.
- **Bônus do Eclipse**:
  - fica ativo em 59,9% [58,0–61,7] das mãos que têm Eclipse. É estrutural: são 10 personagens contra 2 por origem legada;
  - a vitória de partida com o bônus ativo é de 52,2% [49,8–54,6]. Veredito: **INCONCLUSIVO**.
- **Limitação**: os decks são aleatórios entre os legais e a IA não é um jogador humano. Nenhum número foi alterado (R12).

## Screenshots
`docs/test-report/screenshots/riftborn-b/`: `collection-d.jpg`, `inspect-zed-d.jpg`, `battle-setup-d.jpg`.

## Bloqueios reais
- Não há títulos nem biografias no pacote (R14).
- A Full Art de Taro segue em staging.
- As origens oficiais além do Eclipse ainda não têm personagens. Por isso decks só com conteúdo oficial são impossíveis em 25★ e o legado continua jogável.
- A revisão de originalidade de Zed (R7) continua pendente.
