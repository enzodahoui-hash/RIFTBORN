# Integração RIFTBORN (pacote v1) — relatório

Data: 2026-12-08 · Ponto de restauração: tag `riftborn-restore` (= commit `b51d699`, fim das Etapas 05–06).

## Auditoria inicial (antes de mudar)
- Cliente: Preact + TypeScript + Vite (ADR 0003), rotas por hash; sem banco nem servidor (estado em `localStorage`).
- Módulos existentes e testes: combate (`src/combat`, 56 testes), economia/relicários/mercado (`src/economy`, 40 testes), telas de coleção, decks, arena, relicários, oficina, galeria, mercado; suítes de navegador flows/e2e/battle/economy.
- Catálogo de personagens jogáveis: 12 do protótipo em 6 origens antigas + Zed (não jogável). **Nenhum** dos 70 candidatos do pacote corresponde a um ID jogável, exceto Zed (`zed`), cuja arte está marcada "validar correspondência e versão".

## O que mudou
| Item | Resultado |
|---|---|
| Marca | RIFTBORN + slogan em `config/brand.ts`; título, metadados, manifesto PWA e cabeçalho. Prefixo de armazenamento, pacote npm e repositório **não** renomeados |
| Importação de artes | `scripts/import-riftborn.ts`: 86/86 arquivos conferidos (SHA-256 + dimensões); 34 públicos com variantes 480/960 px; 7 em staging (fora do público); 45 não importados (triagem, pranchas, referências, conceito alternativo). Reexecução não altera nada |
| Catálogo central | `src/assets/riftborn.generated.ts` (70 candidatos + arquivos não importados) e `src/config/riftborn.ts` (origens, paletas, destaque do menu, URLs responsivas) |
| Cartas | Novo `FullArtCard` em camadas (moldura por raridade provisória, selo de origem, estrelas, placa, status, fallback, lazy loading, `srcset`); o `Card` existente aceita Full Art inteira via `RASTER_ART.full` quando um ID jogável for associado |
| Menu principal | Reconstruído a partir da referência aprovada: título em texto, trio da Ordem do Eclipse (Renji, Kaori, Mestre Shigure), JOGAR em destaque, 4 modos (2 desativados com motivo), painéis de passe/evento/relicários com dados reais, ambientes da sede, faixa das 7 origens; parallax, partículas e névoa respeitam "reduzir movimento" e o perfil de desempenho |
| Elenco | Nova tela pública com os 10 da Ordem do Eclipse (aprovados para lançamento); Zed e Oniro com "arte em validação"; candidatos só em desenvolvimento |
| Auditoria de assets | Nova tela só de desenvolvimento (`#/assets`): personagem, ID sugerido, ID no jogo, prévia, estado, caminho, SHA, motivo; lista dos 45 arquivos não importados |
| Correção Ferrum | Correspondência conferida visualmente e coberta por teste |
| Removido | Sede antiga (`screens/Sede.tsx` e seu CSS), substituída pelo menu |

## Testes executados nesta sessão
| Suíte | Resultado |
|---|---|
| `npm run typecheck` / `npm run build` | OK; bundle de produção sem staging, triagem nem tela de auditoria |
| `npm run test:riftborn` (correspondência do catálogo) | **5/5** |
| `npm run test:combat` / `npm run test:economy` | **56/56** / **40/40** |
| `node tests/riftborn.mjs` (desktop, Pixel 7, desktop com movimento reduzido) | **76/76**, zero erros de console (`riftborn-e2e.txt`) |
| `node tests/flows.mjs` / `battle.mjs` / `economy.mjs` | **30/30** / **22/22** / **54/54** |
| `node tests/e2e.mjs` | 70 rotas×viewports, 0 erros, 0 overflow, 0 controles sem rótulo; 20 alvos de toque pequenos (sem mudança desde a Etapa 05–06) |

Não há lint configurado no projeto (não existe script `lint`). Não testado: dispositivos físicos, leitores de tela reais, rede lenta real.

## Capturas
`screenshots/riftborn/`: `desktop-menu`, `desktop-elenco`, `desktop-auditoria-assets`, os mesmos em `mobile-*` e `desktop-reduzido-*`.

## Pendências e bloqueios
- **R1** conferir a versão de Zed; **R2** seis artes a validar; **R3** decidir se o elenco RIFTBORN substitui o do protótipo; **R4** atributos/habilidades/bônus dos novos personagens; **R5** escolha dos 35 restantes; **R6** destino das origens antigas (ver `docs/game-design/open-questions.md`).
- 29 personagens sem Full Art; logo, emblemas de origem (glifos atuais são provisórios), fundos do menu e arte dos relicários ainda placeholders.
- Marca RIFTBORN sem verificação de registro.
- Módulos 08–12 do GDD consolidado (história, progressão, multiplayer, monetização, clãs) **não** foram implementados nesta entrega.

## Como acrescentar as próximas artes
Ver `docs/art/riftborn-integracao.md`.
