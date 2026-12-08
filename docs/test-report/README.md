# Relatório de testes — Etapa 01 (protótipo web)

Data: 2026-12-07. Ambiente: contêiner Linux, Chromium headless (Playwright), renderização **por software**. Scripts reproduzíveis em `app/tests/` (`e2e.mjs`, `flows.mjs`, `perf.mjs`). Resultados brutos: `e2e-results.json`, `flows-results.json`, `perf-results.json`. Capturas: `screenshots/` (70 = 14 rotas × 5 viewports, mais `cm-*` da coreografia de combate no celular).

## O que foi executado (e passou)
| Verificação | Resultado |
|---|---|
| `tsc --noEmit` + `vite build` | passa; ~75 kB gzip de JS+CSS no total, maior chunk de entrada 17 kB gz, 12 arquivos de fonte locais, nenhuma URL externa |
| 14 rotas × 5 viewports (1440×900, 1024×700, 820×1180, 390×844, 360×640) | **0 erros/avisos de console, 0 overflow horizontal, 0 controles sem nome acessível, 0 textos cortados** (heurística própria, ver limites) |
| 30 fluxos funcionais (`flows.mjs`) | **30/30**: redirecionamento para fundação, validação de nome, fluxo completo de fundação, 12 itens de navegação, filtros/ordenar/favoritar/comparar, inspeção (abas IV/histórico, inclinação por ponteiro), deck builder (semeado, remover, adicionar, preencher, persistência), confirmação de compra simulada, Esc fecha modal, recrutamento, voto persistente, ajustes refletidos em `<html>`, alto contraste, 7 eventos do Combat Lab sem erro, foco por teclado, zero erros de console |
| Build de produção | Card Lab/Combat Lab **não** estão no `dist` (só uma string de `title` morta no shell) |

## Desempenho (mede só cadência de `requestAnimationFrame`)
Chromium headless por **software**, CPU do contêiner. Piso pessimista, **não** representa celulares reais.
| Dispositivo simulado | Baixa | Média | Alta | Ultra |
|---|---|---|---|---|
| Desktop 1440×900 (início/coleção/inspeção/arena/mercado) | 59–60 em tudo | 42 / 56 / 40 / **29** / 60 | 37 / 56 / 34 / **27** / 60 | 35 / 57 / 38 / **26** / 60 |
| Celular 390×844 | 60 em tudo | 60 em tudo | 59–60 | 60 |
**Achado:** em desktop por software, a Arena com efeitos ativos cai para ~26–29 fps nos níveis média/alta/ultra (baixa mantém 60). Custo provável: muitas camadas com `mix-blend-mode` e animações em tela grande. **Não otimizado ainda**; em GPU real é provável que seja melhor, mas **não foi medido**. Ação: perfilar no Chrome DevTools em hardware real e reduzir camadas de blend na variante `arena`.

## Limites e o que NÃO foi verificado
- Nenhum teste em dispositivo físico, Safari/WebKit, Firefox, GPU real, bateria ou temperatura.
- Acessibilidade: sem leitor de tela, sem simulador de daltonismo, sem medição de contraste por ferramenta, sem axe; teclado só amostrado (foco chega a elemento interativo; ordem e *focus trap* de modais não verificados).
- "Textos cortados" é uma heurística (scrollWidth > clientWidth); a revisão visual por capturas foi feita por mim e pelos agentes, não por teste visual automatizado de regressão.
- Alvos de toque: interruptor (52×28) e botão "x" do slot (32×32) têm área de toque ampliada por pseudo-elemento (não detectada pelo script); não retestado após o último ajuste.
- Áudio sintetizado: **não foi ouvido** por ninguém; só verificado que não gera erro.
- Os testes de fluxo não validam a qualidade visual das animações (só que executam sem erro).

## Revisões por agentes especializados (`docs/reviews/`)
`ux-review.md` (ui-ux-designer), `art-review.md` (art-director), `security-review.md` (security-specialist). Corrigido após os relatórios: confirmação de compra, deck inicial de demonstração, rótulos acessíveis com nome da carta, contraste de texto secundário, marca "ARTE PLACEHOLDER" nas cartas grandes, validação de cores lidas do `localStorage`, pele "Corrompida" esverdeada, alvos de toque. **Pendências abertas nos relatórios:** ver seção de pendências em `docs/game-design/etapa-01-entrega.md`.
