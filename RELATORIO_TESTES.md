# RIFTBORN — Relatório de testes

Só entram aqui resultados realmente executados, com comando e data. Falhas são registradas como falhas.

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
