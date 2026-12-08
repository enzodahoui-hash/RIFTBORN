# RIFTBORN — Bloco A (validação de artes + menu mítico) e pacote V2

Data: 2026-12-08. Ambiente: Node 22, Chromium (Playwright), servidor de desenvolvimento Vite.

## Alterações
- **Validação de identidade:**
  - 6 artes promovidas de staging a público, com o registro ligado ao SHA-256: Zed, Oniro, Karasu, Morgana dos Espelhos, Homem da Meia-Noite e Cartomante Cega.
  - Taro fica em staging (primeira versão).
  - Detalhes em `docs/art/riftborn-integracao.md` e `docs/art/validacao-identidade.json`.
- **Pacote V2:**
  - 27 recortes provisórios importados (dimensões conferidas, SHA-256 registrado) e catálogo central `src/config/assetCatalog.ts`, ligado ao `AssetImg` existente.
  - As 4 referências ficaram só em docs.
- **Menu:**
  - Composição dos 7 míticos (Zed ao centro), seguindo a referência V2 aprovada, com marcadores de arte pendente para Aurel e Zeca do Trem.
  - Logo provisório com o slogan embutido cortado; emblemas oficiais no rodapé.
- **Outras telas:** relicários (5 + cosmético) na Câmara; cena da Oficina; prévia e fundo da arena em tamanho nativo.
- **Bug corrigido:** a animação de partículas por `background-position` impedia o Chromium de pintar as artes mascaradas. As partículas agora se movem por `transform`, e um teste de navegador verifica a pintura de Zed.

## Testes executados (todos nesta sessão)
| Suíte | Resultado |
|---|---|
| `npm run test:riftborn` (catálogo, validação, menu, assets V2) | 11/11 |
| `node tests/riftborn.mjs` (desktop, Pixel 7, desktop com movimento reduzido) | 100/100 |
| `npm run test:combat` | 56/56 |
| `npm run test:economy` | 40/40 |
| `node tests/economy.mjs` (E2E economia) | 54/54 |
| `node tests/flows.mjs` | 30/30 |
| `node tests/battle.mjs` | 22/22 |
| `npx tsc --noEmit` | sem erros |

## Screenshots
`docs/test-report/screenshots/riftborn-v2/`: menu (desktop e celular), relicários, oficina e seleção de arena.

## Bloqueios reais e pendências
- **R7:** originalidade/PI de Zed antes de comercializar.
- **R8:** identidade do mítico do Véu na referência ≠ Nox.
- **R9:** erro de digitação no logo.
- **R10:** cores dos emblemas × paletas.
- **R11:** nome da arena de cristal.
- Full Arts de Aurel e Zeca do Trem; conceito reformulado de Taro; versões abertas dos baús, transparência real e arte em alta resolução (pendências do próprio V2).
