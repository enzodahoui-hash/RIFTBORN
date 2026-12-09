# RIFTBORN — Relatório de testes

Só entram aqui resultados realmente executados, com comando e data. Falhas são registradas como falhas.

## 2026-12-09 — VIS-1 (identidade visual)
| Suíte | Resultado |
|---|---|
| Typecheck cliente e servidor, build | ok |
| Navegador RIFTBORN / meta | 103/103 · 74/74 |
| e2e de telas | 80 combinações, 0 erros de console, 0 estouro horizontal, 0 texto cortado, 20 alvos pequenos (os mesmos já conhecidos) |
| Fluxo alpha completo | 16/16 (o passo 14 falhou 1 vez em 4 execuções: corrida do teste entre contar e clicar a carta; intermitente, não reproduzido à mão) |
| Servidor / combate / arte | 31 · 85 · 17 |

## 2026-12-09 — rodada completa após anti-snipe, backup e PWA

| Verificação | Resultado |
|---|---|
| Typecheck cliente e servidor; build de produção | ok |
| `test:server` (inclui backup/restauração) / `test:economy` (inclui teto do anti-snipe) | 21/21 · 57/57 |
| `test:combat` / `test:meta` / `test:riftborn` | 76 · 23 · 17 |
| `tests/alpha-e2e.mjs` (navegador + servidor reais, duas contas, PvP com recarga) | 16/16 |
| `tests/meta.mjs` / `tests/riftborn.mjs` | 66/66 · 103/103 |
| `tests/e2e.mjs` | 80 combinações; 0 erros de console; 0 overflow; 20 alvos de toque pequenos (conhecidos) |
| PWA no build de produção (`vite preview`, Chromium) | service worker ativo e controlando a página; manifesto `standalone` com ícones 192/512/maskable; casca abre offline; sem servidor, o login mostra aviso e bloqueia o envio |
| `npm run backup` / `restore` (linha de comando, banco de rascunho) | backup com integridade ok; restauração guardou o banco anterior |

**Limitações:**
- O PWA foi testado só em Chromium headless, sem o prompt real de instalação em Android/iOS.
- Sem o servidor, o botão "Entrar" fica bloqueado, mas visualmente ainda parece ativo.

## 2026-12-09 — V5-4 (missões, passe, campanha no servidor)

| Suíte | Resultado |
|---|---|
| `test:server` (inclui `quests.test.ts`, 5 novos) | 20/20 |
| `test:economy` / `test:combat` / `test:meta` / `test:riftborn` | 56 / 76 / 23 / 17 |
| typecheck cliente e servidor, build | ok |
| `tests/alpha-e2e.mjs` (navegador + servidor reais) | 16/16 (novos: 13 missões/login/passe, 14 encontro de campanha) |
| `tests/meta.mjs` | 66/66 (missões e passe agora conferem dados do servidor) |
| `tests/riftborn.mjs` | 103/103 |
| `tests/e2e.mjs` | 80 combinações, 0 erros de console, 0 overflow, 20 alvos pequenos já conhecidos |

**Limitações:** no e2e, o encontro de campanha pode terminar em derrota (estratégia simples). Nesse caso o teste confere que o progresso não avançou. A recompensa de capítulo paga uma única vez é provada em `quests.test.ts`, que repete os encontros até vencer.

## 2026-12-09 — V5-6 (torneios no servidor)
| Suíte | Resultado |
|---|---|
| Tipos e build | sem erros |
| Servidor | 30 ok / 0 falhas (2 novos: torneio completo de 8 com partidas reais e prêmios exatos 500/250/100, idempotência, limite semanal; W.O. sem prêmio) |
| Meta (puros) | 27 ok (4 novos de torneio) |
| Economia / combate / arte | 57 / 76 / 17 ok |
| Navegador: meta / RIFTBORN | 74 / 103 ok |
| Fluxo Alpha | passou |
| e2e de telas | 80 combinações, 0 erros, 0 overflow, 20 alvos pequenos já conhecidos |

**Não testado:** torneio de 16 inteiro; torneio jogado de ponta a ponta pela interface (testado pela API; pela tela só inscrição e cancelamento); várias pessoas reais ao mesmo tempo.

## 2026-12-09 — V5-5 (clãs no servidor)
| Suíte | Comando (em `app/`) | Resultado |
|---|---|---|
| Tipos (cliente / servidor) | `npx tsc --noEmit` · `npm run typecheck:server` | sem erros |
| Servidor | `npm run test:server` | 28 ok / 0 falhas (5 novos de clãs: permissões e um clã por conta; chat com limite, links, ocultar, denunciar, bloquear; 4 resgates paralelos → 1 paga 150; tomada de liderança; partida liquidada conta para o clã) |
| Economia / combate / meta / arte | `npm run test:economy` … | 57 / 76 / 23 / 17 ok |
| Navegador: meta (servidor real) | `node tests/meta.mjs` | 70 ok / 0 falhas (clã criado no servidor, sobrevive ao recarregar, 3 missões, resgate bloqueado sem progresso) |
| Navegador: RIFTBORN | `node tests/riftborn.mjs` | 103 ok / 0 falhas |
| Fluxo Alpha completo | `npm run test:alpha-e2e` | passou (sem erros de console) |
| e2e de telas | `node tests/e2e.mjs` | 80 combinações, 0 erros, 0 overflow, 20 alvos pequenos já conhecidos |

**Não testado:** clã com muitos membros reais simultâneos, carga do chat, missões do clã cumpridas por partidas de verdade (o teste de resgate ajusta o contador semanal direto no banco; o gancho partida → contador tem teste com 1 partida, não com 100).

## 2026-12-09 — V5 (cliente ligado ao servidor)
| Suíte | Comando (em `app/`) | Resultado |
|---|---|---|
| Tipos (cliente / servidor) | `npx tsc --noEmit` · `npm run typecheck:server` | sem erros |
| Combate | `npm run test:combat` | 76 ok / 0 falhas |
| Economia | `npm run test:economy` | 56 ok / 0 falhas |
| Meta | `npm run test:meta` | 23 ok / 0 falhas |
| Arte e catálogo | `npm run test:riftborn` | 17 ok / 0 falhas |
| Servidor | `npm run test:server` | 15 ok / 0 falhas |
| Build | `npm run build` | ok |
| **Ponta a ponta V5 §1.5** | `npm run test:alpha-e2e` | **14/14 passos ok**, executado 3 vezes (as duas primeiras acharam 2 problemas reais, corrigidos: deck com 7 unidades após a venda precisava ser completado antes do PvP — comportamento correto, teste ajustado; botão "Retomar partida" coberto pelo cabeçalho — corrigido). Capturas em `app/test-results/alpha-e2e/` |
| Navegador: RIFTBORN | `BASE=… node tests/riftborn.mjs` (com sessão real) | 103 ok / 0 falhas |
| Navegador: meta | `node tests/meta.mjs <url>` | 64 ok / 0 falhas (expectativas atualizadas: perfil sem resgate no cliente; passe não concede créditos) |
| Navegador: rotas × telas | `node tests/e2e.mjs <url>` | 80 combinações, 0 erros, 0 overflow (1 overflow novo no Perfil em celular foi corrigido), 20 alvos pequenos já conhecidos |
| `npm run alpha` | execução real | seed criou 2 contas; 2ª execução: "criadas [—], já existiam [alpha1, alpha2]"; login pelo proxy ok |

**Arquivadas:** `tests/legacy-local/battle.mjs` e `economy.mjs` testavam a economia e as partidas dentro do navegador, que não existem mais (ver o README da pasta).

**Não testado:**
- leilão, ordem de compra e troca direta **pela interface** (só os comandos, em `tests/server`);
- fila ranqueada pela interface;
- carga, concorrência entre processos, fuzzing;
- backup e restauração do SQLite;
- navegadores além do Chromium headless.

## 2026-12-08 — V4-2 servidor autoritativo
| Suíte | Comando (em `app/`) | Resultado |
|---|---|---|
| Tipos (cliente) | `npx tsc --noEmit` | sem erros |
| Tipos (servidor) | `npm run typecheck:server` | sem erros |
| Combate | `npm run test:combat` | 75 ok / 0 falhas |
| Economia | `npm run test:economy` | 56 ok / 0 falhas (2 novos: pacote inicial e recompensa de partida) |
| Arte e catálogo | `npm run test:riftborn` | 17 ok / 0 falhas |
| Meta e mapa | `npm run test:meta` | 23 ok / 0 falhas |
| **Servidor** | `npm run test:server` | **13 ok / 0 falhas**. Na 1ª execução: sintaxe não suportada pelo Node (parameter properties) e depois 3 falhas de teste (corpo grande cortava a conexão; `actionId` curto demais; estado `waiting`). Todas foram corrigidas antes do resultado final. |
| Build | `npx vite build` | ok |
| Fumaça do servidor real | `node server/main.ts` + `curl /api/health` e cadastro pelo proxy do Vite | ok |
| Navegador: economia | `node tests/economy.mjs` | 54 ok / 0 falhas (expectativa atualizada para `econ-0.7.0-exp`) |
| Navegador: RIFTBORN | `node tests/riftborn.mjs` | 103 ok / 0 falhas |
| Navegador: meta | `node tests/meta.mjs` | 64 ok / 0 falhas |
| Navegador: e2e | `node tests/e2e.mjs <url>` | 80 combinações, 0 erros, 0 overflow, **20 com alvos pequenos** (todos já conhecidos; o do menu em laptop sumiu com a correção de CSS) |

**Não testado:**
- concorrência entre processos;
- carga;
- fuzzing;
- backup e restauração;
- telas usando o servidor (o cliente ainda não está ligado).

## 2026-12-08 — checkpoint V3 (`3ae51c2`)
| Suíte | Comando | Resultado |
|---|---|---|
| Tipos | `npx tsc --noEmit` | sem erros |
| Combate | `npm run test:combat` | 70 ok / 0 falhas |
| Economia | `npm run test:economy` | 54 ok / 0 falhas |
| Arte e catálogo | `npm run test:riftborn` | 17 ok / 0 falhas |
| Meta e mapa | `npm run test:meta` | 23 ok / 0 falhas |
| Build | `npm run build` | ok |
| Navegador: RIFTBORN (menu, cartas, auditoria) | `node tests/riftborn.mjs` | 103 ok / 0 falhas |
| Navegador: economia | `node tests/economy.mjs` | 52 ok / **2 falhas** na 1ª execução (o teste esperava `econ-0.5.0-exp`); após atualizar a expectativa para 0.6.0, 54 ok / 0 falhas |
| Navegador: meta | `node tests/meta.mjs` | 64 ok / 0 falhas |
| Navegador: e2e (20 rotas × 4 viewports) | `node tests/e2e.mjs <url>` | 80 combinações: 0 erros de console, 0 overflow, 0 controles sem rótulo, 0 texto cortado; **21 com alvos pequenos**. 20 são conhecidos (inspeção, decks, ajustes, lab); 1 era novo no menu em laptop (links das origens com 35 px) e foi corrigido no CSS, ainda sem reexecutar o e2e. |

**Não testado ainda:**
- servidor, banco, autenticação e multiplayer, porque não existem;
- carga e concorrência real;
- leitor de tela manual.
