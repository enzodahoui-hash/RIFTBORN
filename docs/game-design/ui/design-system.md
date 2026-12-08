# Sistema de design — Conclave (nome provisório)

Fonte de verdade em código: `app/src/styles/base.css` (tokens), `ui.css` (componentes), `card.css` (carta), `screens.css` (telas).
Direção: **quadrinho premium × fantasia cinematográfica**, adulto, estilizado, divertido e imponente. Não é painel administrativo nem infantil.

## 1. Princípios
1. **Tinta e papel**: fundos de tinta profunda (`--ink-0…5`), texto em creme (`--paper`), latão (`--brass-*`) como acento principal, vermelhão como ameaça/ação, verde-água e violeta como energia/magia.
2. **Forma como identidade**: cantos chanfrados (`--bevel`), lâminas inclinadas, losangos. Nada de cantos arredondados genéricos nos elementos de jogo (raios só em controles de formulário).
3. **Material, não gradiente decorativo**: gradientes só representam metal, luz ou vidro; cada um tem função (acabamento, raridade, estado).
4. **Hierarquia**: uma ação primária por tela (botão dourado), um bloco de dados principal.
5. **Redundância**: raridade = cor **+** forma da moldura **+** quantidade de gemas; origem = cor **+** símbolo.

## 2. Tokens (extrato)
| Grupo | Tokens |
|---|---|
| Superfícies | `--ink-0 #06050b` · `--ink-1 #0b0912` · `--ink-2 #120f1d` · `--ink-3 #1a1628` · `--ink-4 #241f38` · `--ink-5 #332c4e` |
| Texto | `--paper #f3e8d0` · `--paper-2 #d8ccb2` · `--muted #9a93b2` · `--faint #6c6688` (alto contraste ativa tons mais claros) |
| Latão | `--brass-1 #ffe3a0` → `--brass-5 #6b4610` |
| Sinais | `--vermilion` `--teal` `--violet` `--sky` `--good` `--warn` `--bad` |
| Espaço (4pt) | `--s-1 4px` … `--s-8 64px` |
| Movimento | `--ease-out` · `--ease-snap` · `--ease-in-out`; `--t-fast 120ms` · `--t-med 260ms` · `--t-slow 520ms` |
| Layout | `--rail-w 92px` · `--hud-h 64px` · `--tab-h 64px` · safe-area |

## 3. Tipografia
- **Display**: *Big Shoulders Display* (variável, OFL): títulos, nomes, números, botões — sempre maiúsculas, tracking aberto em rótulos.
- **Interface**: *Barlow* 500/600/700 (OFL): texto corrido, descrições.
- Escalas: títulos `clamp(2rem, 5vw, 3.4rem)`; corpo 1rem; apoio 0,84rem; mínimo 0,72rem (apenas metadados). Escala global do texto ajustável em Ajustes (90–130 %).
- Números de jogo (poder, dano, preço) usam algarismos tabulares da família display.

## 4. Origens (6, provisórias) — cor dominante + acento + símbolo
Sindicato (vermelho/ouro, losango) · Império (azul/ouro, coroa) · Submundo (verde-água, olho) · Projeto Zero (ciano, anel de contenção cortado) · Selvagens (âmbar/musgo, garra) · Abismo (violeta/azul, espiral). Definidas em `config/universe.ts`.

## 5. Raridade (6 degraus) — cada degrau acrescenta **uma** pista na mesma moldura
1 Comum (1 gema) · 2 Incomum (rebites) · 3 Raro (filete duplo) · 4 Épico (cantoneiras) · 5 Lendário (coroa) · 6 Mítico (asas laterais). Distinguível em tons de cinza porque muda a forma, não só a cor. **Não implica poder.**

## 6. Acabamentos (protótipos; nomes e quantidades experimentais)
Original (papel e tinta) · Chrome (metal espelhado, listras que seguem a luz) · Gold (folha com glitter) · Prisma (holografia espectral em células) · Obsidiana (vidro vulcânico com rachaduras) · Cósmica (nebulosa e estrelas com paralaxe). Cada cópia tem **padrão individual** derivado de `patternSeed`.

## 7. Iluminação
Luz padrão no canto superior esquerdo; o ponteiro/toque desloca a luz (`--mx --my`), o Card Lab permite fixar uma fonte arrastável (`--lx --ly`). Sombras sempre para baixo/direita.

## 8. Componentes
Botão (`primary` dourado em lâmina · `secondary` contorno latão · `ghost` · `danger`; tamanhos sm/md/lg; estados hover, ativo, foco visível, desabilitado) · Painel chanfrado (`panel`, `--glass`, `--flat`) · Chip/Tag · Abas · Segmento A/B · Interruptor · Controle deslizante · Barras (vida/energia/XP, losango inclinado) · Moeda (HUD) · Modal · Toast · Estado vazio · Spinner.
Navegação: **trilho lateral** (desktop ≥ 900 px, 12 itens + Lab em dev) e **barra inferior** (celular: Início, Coleção, Batalhar em destaque, Decks, "Mais" com a folha dos demais).

## 9. Estados exigidos por tela
carregando (spinner) · vazio (ilustração + ação) · erro de carregamento da tela · desabilitado · bloqueado (cadeado + motivo) · selecionado/comparando · demo (selo). Offline/manutenção: **pendentes** (não há servidor).

## 10. Movimento
Entrada de tela 520 ms ease-out; hover ≤ 120 ms; revelações e impactos ≤ 1,2 s; tudo "ambiente" só com `.ambient` e qualidade ≥ média. Respeita `prefers-reduced-motion` e a chave manual. Feedback de toque ≤ 100 ms.

## 11. Responsividade
Pontos: ≤ 640 (celular), ≤ 860/960 (tablet/colunas colapsam), ≥ 900 (trilho). Cartas escalam por contêiner (`cqw`). Verificado em 1440×900, 1024×700, 820×1180, 390×844 e 360×640 (ver `docs/test-report`).

## 12. Acessibilidade (o que existe)
Foco visível, alvos ≥ 44 px (controles de formulário revisados), `aria-pressed/selected/current`, nomes acessíveis em todos os controles (verificado automaticamente), alto contraste, escala de texto, reduzir movimento, legendas de som, redundância de cor. **Não verificado:** leitor de tela real, navegação só por teclado em todas as telas, daltonismo com simulador.

## 13. Feedback sonoro
Barramentos `master/music/sfx/ui` com volumes independentes e mudo. Sons sintetizados (provisórios). Eventos: hover, clique, navegação, seleção, energia, revelação por raridade (6 timbres), impacto, habilidade, bloqueio, fúria, nocaute, vitória, derrota.

## 14. Proibições
Emojis como ícone final · gradientes sem função · cartas repetidas sem identidade própria · texto embutido em imagem · imagens externas sem direitos verificados.
