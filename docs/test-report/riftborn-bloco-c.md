# RIFTBORN — Bloco C: relicários no elenco oficial e efeitos de abertura

Data: 2026-12-08. Decisão: ADR 0008. Pergunta nova: R15.

## O que mudou
- **Catálogo e host**
  - `RIFTBORN_CATALOG` (`cat-riftborn-0.6.0`) no host local: só os 10 personagens do Eclipse são sorteáveis.
  - O protótipo fica como `legado`: não é sorteado nem fabricado, e as unidades antigas continuam válidas e negociáveis.
  - A região "Ordem do Eclipse" funciona. As origens legadas saíram da lista e as oficiais sem personagens aparecem desabilitadas.
- **Recompensas**: `Reward.isNew`, só para apresentação e calculado dentro da transação.
- **Efeitos de abertura**
  - Implementados em `revealFx.ts` (puro), `Opening.tsx` e `economy.css`.
  - Por raridade: Comum (brilho branco + partículas), Incomum (energia verde), Rara (explosão azul + ondas), Épica (raios violetas + distorção), Lendária (feixes dourados + entrada triunfal) e Mítica (escurecimento + ruptura dimensional + revelação cinematográfica).
  - Extras: IV 100% (anel prismático + símbolo ◆), IV 0% (inversão de cores + energia negativa), skin permanente (transformação), edição numerada (carimbo "nº N"), inédito ("Novo recrutamento" + selo NOVO).
  - Zed: eclipse carmesim, sombras e 3 badaladas (`bell`, síntese original).
  - Todos se combinam.
  - Pular e abertura rápida continuam como antes. "Gráficos reduzidos" (qualidade baixa ou movimento reduzido) usa versões estáticas, sem partículas.
- **Mercado**: a aba de preços de referência agora abre no personagem lançado mais comum no universo local (antes abria em `kenshi`, hoje legado).
- **Econ Lab**: catálogo RIFTBORN por padrão e aba "Efeitos de revelação", uma prévia rotulada que não gera nem mostra recompensa.

## Chances exatas (cálculo fechado, `oddsReport`, tabela econ-0.5.0-exp)
Cada célula mostra "por vaga / ao menos 1 no relicário".

| Personagem | Raridade | comum (1 vagas) | raro (2 vagas) | epico (3 vagas) | lendario (4 vagas) | eclipse (6 vagas) |
|---|---|---|---|---|---|---|
| Zed | mitico | 0.100% / 0.10% | 0.300% / 0.60% | 1.000% / 2.97% | 3.000% / 11.47% | 10.000% / 46.86% |
| Kaori | lendario | 0.467% / 0.47% | 0.900% / 1.79% | 2.000% / 5.88% | 7.333% / 26.26% | 13.333% / 57.62% |
| Renji | lendario | 0.467% / 0.47% | 0.900% / 1.79% | 2.000% / 5.88% | 7.333% / 26.26% | 13.333% / 57.62% |
| Mestre Shigure | lendario | 0.467% / 0.47% | 0.900% / 1.79% | 2.000% / 5.88% | 7.333% / 26.26% | 13.333% / 57.62% |
| Oniro | epico | 2.250% / 2.25% | 3.500% / 6.88% | 9.000% / 24.64% | 17.500% / 53.67% | 15.000% / 62.29% |
| Kuro Hana | epico | 2.250% / 2.25% | 3.500% / 6.88% | 9.000% / 24.64% | 17.500% / 53.67% | 15.000% / 62.29% |
| Rin | raro | 6.000% / 6.00% | 10.000% / 19.00% | 17.500% / 43.85% | 12.500% / 41.38% | 7.500% / 37.36% |
| Jin | raro | 6.000% / 6.00% | 10.000% / 19.00% | 17.500% / 43.85% | 12.500% / 41.38% | 7.500% / 37.36% |
| Karasu | incomum | 27.000% / 27.00% | 35.000% / 57.75% | 25.000% / 57.81% | 10.000% / 34.39% | 4.000% / 21.72% |
| Taro | comum | 55.000% / 55.00% | 35.000% / 57.75% | 15.000% / 38.59% | 5.000% / 18.55% | 1.000% / 5.85% |

## Testes executados
| Suíte | Resultado |
|---|---|
| `npm run test:economy` (40 antigos + 8 novos) | 48/48 |
| `npm run test:combat` | 70/70 |
| `npm run test:riftborn` | 14/14 |
| `tests/economy.mjs` | 54/54 (falhou 2× antes da correção do padrão do mercado, depois passou) |
| `tests/flows.mjs` / `battle.mjs` / `riftborn.mjs` | 30/30 · 22/22 · 100/100 |
| `tests/e2e.mjs` | 70 rotas×viewports, 0 erros de console |
| `tsc --noEmit` | limpo |

Os testes novos cobrem:
- elenco lançado = elenco oficial do ruleset;
- cada personagem lançado obtível em todos os 5 tiers;
- legado nunca sorteado: 2000 aberturas por tier, sementes 900+ e 5000+;
- fabricação de legado recusada e unidade legada ainda anunciável;
- semântica de `isNew`, incluindo reconexão;
- efeitos: um por raridade, combinações, manchetes ligadas a propriedades reais, e modos reduzido e rápido sem alterar fatos.

## Revisão de segurança (checklist `game-security-auditor`, feita no próprio fluxo)
- `isNew` não move valor. É calculado dentro de `op()` (atômico e idempotente) e persistido; a reabertura devolve o resultado gravado.
- Trocar o catálogo não cria nem destrói itens. Os invariantes do ledger foram verificados (`fullInvariants` vazio) nos testes novos.
- Relicários continuam sem chaves e sem venda por moeda premium (`NOT_PURCHASABLE`). O Eclipse continua com `priceCredits: null`.
- A prévia do laboratório não toca no estado econômico, e o laboratório só existe em builds de desenvolvimento.

## Screenshots
`docs/test-report/screenshots/riftborn-c/`:
- prévias do laboratório: `fx-comum`, `fx-raro`, `fx-epico`, `fx-lendario`, `fx-mitico-zed`, `fx-raro-perfect-serial`, `fx-comum-zero`, `fx-comum-skin`;
- `opening-real.jpg`: abertura real, em que o host sorteou Taro e marcou "Novo recrutamento".

## Limitações
- Os efeitos são CSS e áudio sintetizado, provisórios, sem arte final.
- Edições numeradas não saem de relicários (só de concessão de evento). O carimbo foi testado só na prévia e na unidade.
- A Full Art de Taro segue em staging, então a carta usa o placeholder.
