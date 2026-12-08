# Etapa 01 — Entrega do protótipo e fundação visual

Aplicação: `/home/user/app` · `npm install && npm run dev` (Lab incluso em dev) · `npm run build` · testes: `node tests/{e2e,flows,perf}.mjs` (com `PLAYWRIGHT_MODULE` apontando para o Playwright global).
Docs: ADR `docs/decisions/0003-*` (proposto) · `architecture/frontend.md` · `ui/design-system.md` · bíblia visual `art/` · `docs/test-report/` · `docs/reviews/`.
**Não é um git repo e o contêiner é efêmero:** nada foi commitado; é preciso copiar `/home/user/app` e `/home/user/docs` para fora se for preservar.

## Funcionalidades reais × demonstrativas
| Área | Real (funciona de verdade, local) | Demonstrativo / simulado |
|---|---|---|
| Fundação da organização | formulário, validação, persistência em `localStorage`, prévia, prólogo | roteiro do prólogo provisório |
| Perfil | edição de dados locais, "refazer fundação" | nível/XP/moedas/estatísticas/patrimônio: valores fictícios; sem cálculo de valor |
| Coleção | busca, filtros, ordenação, favoritar, comparar 2 cópias | 36 cartas geradas por semente; sem filtro de faixa de IV, sem seleção em massa |
| Inspeção | inclinação 3D (ponteiro/toque), luz, quebra de moldura, IVs, histórico, proprietários | histórico e proprietários inventados |
| Deck builder | montar/remover/preencher, persistir, validação visual | tamanho 8 e regras de repetição **provisórios**; sem histograma de custo nem seletor de cópia |
| Arena | coreografia de 11 eventos visuais, velocidade (no Lab) | **sem regras de combate**; números cosméticos |
| Mercado | listagem, filtro, detalhe, confirmação | tudo fictício; nenhuma transação, taxa ou preço é decisão |
| Recrutamento | 5 regiões ilustradas, exploração, revelação | sorteio local sem probabilidades definidas; nada é adicionado à coleção |
| Campanha | mapa de 5 capítulos, objetivos, diálogo, recompensas | conteúdo de exemplo; sem progressão |
| Missões, Ranking | telas | dados fictícios |
| História/eventos | linha do tempo, notícias, votações (persistem localmente) | votos não somam a ninguém; resultados inventados |
| Ajustes | qualidade, reduzir movimento, efeitos pesados, contraste, escala de texto, volumes, mudo, legendas, apagar dados | — |
| Laboratórios | Card Lab (A/B, dispositivos, qualidade, luz, predefinições, FPS) e Combat Lab | somente desenvolvimento; gating não é segurança |
| Áudio | arquitetura com barramentos, mudo, legendas | sons sintetizados provisórios, não ouvidos por revisão humana |
| Clãs, alianças, territórios, equipamentos | **nada** (apenas registro de módulos reservados) | — |

## Assets: definitivos × temporários
- **Definitivos (código próprio):** sistema de tokens, componentes de UI, moldura/camadas/efeitos da carta, símbolos de origem (6), emblemas (8), ícones (SVG próprios), acabamentos (CSS).
- **Temporários/placeholder (nunca arte final):** ilustrações dos 12 personagens, 6 cenas de origem, 3 overlays de skin, 8 retratos de líder (SVG procedurais); sons (WebAudio); nomes, textos de habilidade, lore e dados de mundo.
- **Fontes:** Big Shoulders Display e Barlow (OFL), locais. Nenhuma imagem externa; nenhuma ferramenta de geração de imagem foi usada. Prompts profissionais e política de proveniência: `docs/game-design/art/`.

## Decisões tomadas (registro)
1. Stack do cliente Preact/Vite/TS/CSS — **ADR 0003 proposto, aguardando aprovação** (servidor segue adiado).
2. Arte placeholder procedural em SVG em vez de IA generativa (direitos/consistência não verificados).
3. Efeitos por CSS/SVG/Canvas, sem WebGL nem libs pesadas.
4. Valores de regra isolados em `src/config/provisional.ts`; dados fictícios isolados em `src/demo`.
5. FX da carta em `display: contents` + clip por camada (correção de blend; ver arquitetura).
6. Lab fora do build de produção por flag (conveniência).

## Pendências e riscos (honestos)
**Bloqueadores de "arte final":** os 12 personagens foram avaliados como **abaixo da direção de arte** (cabeça/olhos do mesmo molde; leem como avatar) — são placeholders, não decidem estilo. Precisa de ilustrador/pipeline autorizado (ADR de proveniência de arte ainda não aprovado).
**Risco de originalidade (a verificar juridicamente, não liberado):** nomes Don Capone, Nyx, Kenshi, Brutus; arquétipos visuais (chapéu-coco+charuto, orc verde de presas, bandana vermelha) — ver `reviews/art-review.md`.
**Visual:** acabamento Obsidiana pode esconder nome/estatísticas (visto no mercado); Prisma tinge a arte; moldura de Chrome/Gold quase iguais a raridades lendárias; capuz da Nyx sobrepõe legenda no *frame break*; cores de raridade colidem com as de origem; gemas ~3 px em miniatura.
**UX (ressalvas do review):** "Batalhar" (item pedido) abre apenas a demo de efeitos; deck builder sem histograma de custo, sem IV/acabamento no pool e sem seletor de cópia; filtros sem faixa de IV/negociável/seleção em massa; no celular o HUD omite nível/XP; sem estados offline/manutenção; modais sem *focus trap* verificado.
**Desempenho:** ~26–29 fps na Arena em desktop por software (média/alta/ultra); não medido em hardware real.
**Segurança:** cliente apenas demo; IVs/séries/sorteios gerados no cliente (nada disso pode ir ao produto); sem CSP; `JSON.parse` do localStorage sem schema (tela em branco persistente se corrompido, sem *error boundary*); cores já validadas. Requisitos de servidor por fluxo: `reviews/security-review.md`.
**Não decididos (proibido nesta etapa):** matemática de combate, vida/energia, limites de composição, fórmulas, habilidades finais, desempates, impacto competitivo dos IVs, probabilidades, progressão/XP, recompensas, economia, preços, monetização, trocas, balanceamento, multiplayer real, clãs/guerras.
**Não verificado:** dispositivos reais, Safari/Firefox, leitor de tela, daltonismo, GPU, áudio audível, instalação PWA (manifesto existe; sem service worker).
