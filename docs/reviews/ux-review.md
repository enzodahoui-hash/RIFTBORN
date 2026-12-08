# Revisão UX/UI — protótipo web "Conclave"

Revisor: ui-ux-designer. Data: 2026-12-07. Escopo: shell (`app.tsx`), telas Collection, Decks, Market (código) e screenshots reais (desktop 1440x900, mobile 390x844, mobile-small 360x640, e2e-results.json).
Legenda: **OBSERVADO** = visto em screenshot/código (referência citada); **INFERIDO** = deduzido, não verificado em execução.
Nota de método: os screenshots são só a primeira dobra (viewport); nada de scroll, hover, foco ou animação foi visto.

## Veredito geral
Identidade forte (não parece painel administrativo): hero cinematográfico, tipografia de display, cartas legíveis em grade. Os bloqueios estão na jornada (Batalhar leva a uma demo de FX; Decks só mostra o estado vazio) e nos pontos de ação paga/destrutiva sem resumo de confirmação.

## Veredito por tela
| Tela | Veredito | Motivo resumido |
|---|---|---|
| Início | Aprovado com ressalvas | Hierarquia clara (CTA único dourado + secundário). Ressalvas: P1-3, P2-2 |
| Coleção | Aprovado com ressalvas | Grade/IV legíveis; filtros truncados no mobile, sem filtros IV/negociável/seleção em massa |
| Inspecionar | Aprovado | Hierarquia boa em ambos os breakpoints; checkbox 13x13 (P2-1) |
| Decks | Reprovado (como entregue) | Screenshot só mostra estado vazio; sem histograma de curva; exclusão com `confirm()` nativo |
| Batalha | Reprovado como "Batalhar" | É demo de FX rotulada "Demonstração visual"; no mobile os controles ficam abaixo da dobra |
| Mercado | Reprovado para fluxo pago | Compra/lance sem resumo de confirmação, sem taxas, sem link de probabilidades/regras |
| Campanha | Aprovado com ressalvas | Boa leitura; no mobile o botão Continuar fica sob a tab bar até rolar |
| Ajustes | Aprovado com ressalvas | Reduzir movimento e alto contraste presentes (ótimo); alvos < 44px e selects truncados |
| Demais (Recrutar, Missões, Ranking, História, Perfil, Fundação, Lab) | NÃO AVALIADO | Só e2e automático (sem clipping/overflow reportado) |

## Defeitos priorizados

### P0 (bloqueadores)
- **P0-1 Mercado: ação de valor sem confirmação.** OBSERVADO `Market.tsx:38`: "Comprar/Dar lance" executa direto e fecha o modal. Mesmo simulado, é o molde da tela real. Fix: passo de confirmação com item, preço, taxa (linha própria), saldo antes/depois, botão "Confirmar" separado; para lance, valor editável e prazo. Registrar ADR de padrão de confirmação.
- **P0-2 "Batalhar" (CTA mais forte do app) não leva a um duelo.** OBSERVADO `desktop-battle.png`, `mobile-battle.png`: título "Arena de duelo" com 12 botões de efeito. Quem toca no hexágono dourado espera jogar. Fix: renomear item/rota para "Arena (demo)" ou esconder atrás de flag dev; reservar o destaque dourado para o duelo real. Se for mantido, a ação principal "Duelo demonstrativo" deve ficar acima da dobra no mobile.
- **P0-3 Decks: construtor não validado visualmente.** OBSERVADO `desktop-decks.png`/`mobile-decks.png` mostram só o vazio (decks parte vazio por padrão, `Decks.tsx:22`). Falta (OBSERVADO no código `Decks.tsx:57-72`): histograma de curva/custo, seletor de cópia por IV (pool sem identificar IV/acabamento), limite de cópias, validade com motivo é só texto corrido. Fix: semear 1 deck de exemplo para o teste e2e; adicionar histograma sempre visível; mostrar IV e acabamento no item do pool.

### P1
- **P1-1 Exclusão de deck usa `confirm()` nativo** (OBSERVADO `Decks.tsx:54`): sem resumo de consequências, inconsistente com o `Modal`. Usar modal próprio com nome do deck e nº de cartas afetadas (as cartas não são apagadas — dizer isso).
- **P1-2 Filtros truncados no mobile.** OBSERVADO `mobile-collection.png`, `mobile-small-collection.png`: "Todas as origen", "Todas as raridad", "Todos os acaba". No 360px, filtros ocupam toda a primeira tela e a grade começa na dobra. Fix: rótulo curto ("Origem", "Raridade") + contador de filtros ativos; filtros num bottom-sheet "Filtrar (n)" com busca fixa; ordenar como ícone.
- **P1-3 Mobile perde nível/XP e fichas de energia.** OBSERVADO `mobile-home.png` (cabeçalho sem marca, org nem barra); CSS `ui.css:153` esconde `currency--minor` abaixo de 480px. Energia é recurso de combate: mover para o hero/Arena ou mostrar compacta.
- **P1-4 Alvos < 44px.** OBSERVADO `e2e-results.json`: `button.switch 52x28`, `input.range` altura 28, `input[type=checkbox] 13x13` (Inspecionar), `a.small 67x19` (Início). `ui.css:79` define o switch em 28px. Fix: área clicável mínima 44px (padding/`::before`) mantendo o visual.
- **P1-5 Legendas de ações repetidas sem identificar a carta.** OBSERVADO `Collection.tsx:61,63`: `aria-label="Favoritar"`/`"Comparar"` iguais em 36 botões. Incluir o nome e IV ("Favoritar Don Capone IV 62%"). Leitor de tela não distingue (INFERIDO).
- **P1-6 Coleção incompleta vs. brief.** OBSERVADO `Collection.tsx:37-42`: faltam filtro por faixa de IV, "negociável", possuída/não possuída, seleção em massa com contagem/valor, virtualização (36 cartas hoje; INFERIDO que 500+ degradam). A comparação existe (bom).
- **P1-7 Legenda sob a carta repete o nome.** OBSERVADO `desktop-collection.png`: nome na carta e novamente em `cgrid__name`; na linha seguinte a arte da carta sobrepõe levemente a legenda ("O EXI ADO" parcialmente coberto) no desktop. Fix: z-index/margin da `cgrid__bar`; trocar o nome repetido por IV + acabamento (o dado que diferencia as cópias).

### P2
- **P2-1 Contraste.** OBSERVADO `base.css:10`: `--faint #6c6688` sobre fundo quase preto dá ~3,6:1 (cálculo meu, aproximado), abaixo de 4,5:1 se usado em texto. `--muted #9a93b2` ≈ 6,5:1 (ok). Verificar onde `.faint` é usado; o modo "alto contraste" já eleva (`base.css:36`).
- **P2-2 Mobile: CTA e conteúdo sob a tab bar.** OBSERVADO `mobile-home.png`: cartão da organização cortado pela tab bar (provável efeito de scroll, `padding-bottom` existe em `ui.css:112`; INFERIDO que é só posição de scroll). Hexágono "Batalhar" sobressai da barra e cobre conteúdo.
- **P2-3 Raridade e cor.** OBSERVADO: moldura dourada/prisma + ícone de origem, mas a tier em si (Lendário etc.) só aparece como texto no Inspecionar e não na miniatura. Verificar se há gema/contagem na miniatura (INFERIDO: não visível a 64–96px). Testar simulação de daltonismo (não feita).
- **P2-4 Selects truncados em Ajustes** (OBSERVADO `desktop-settings.png`: "Seguir o sisten"). Alargar o select ou encurtar opção ("Sistema").
- **P2-5 Estados faltantes.** OBSERVADO: erro de carregamento de tela existe com spinner (`app.tsx:26-27`), mas sem botão "Tentar de novo"; Mercado sem estado vazio por filtro (`Market.tsx:24`); sem estado offline/manutenção/reconexão em nenhuma tela (busca por "offline" não feita em todos os arquivos).
- **P2-6 Odds/probabilidades.** Não verifiquei Recrutar. Regra do projeto: link de probabilidades em toda fonte aleatória — conferir.
- **P2-7 Navegação.** OBSERVADO: 12 destinos + Card Lab (dev) no rail desktop (todas 1 toque); mobile: 4 + "Mais" (8 destinos a 2 toques). Cumpre ≤3 toques. O Card Lab (dev) aparece ao usuário final no rail e em "Mais" (`app.tsx:64,78`): esconder fora de modo dev.
- **P2-8 Texto de rodapé pequeno.** OBSERVADO: textos de ~9–10px nas cartas de destaque em miniatura (nome da habilidade/edição, `desktop-home.png`); aceitável na carta decorativa, não em dados que decidem ação.

## O que foi bom (manter)
- Hierarquia do Início: um CTA primário, um secundário, cartas ao lado em desktop, carta primeiro em mobile.
- Foco visível global `:focus-visible` 3px (OBSERVADO `base.css:53`); tab bar com rótulos de texto (sem "mystery meat").
- Reduzir movimento: opção Seguir sistema / Sempre / Nunca, ligada a `fx.ts:25-26`; Alto contraste e tamanho de texto em Ajustes.
- Selos "demo" explícitos; estado vazio de Decks e de filtros da Coleção com ação.
- Inspecionar: abas Detalhes/IV/Histórico, procedência (padrão, série, edição) visíveis.

## O que NÃO pude verificar
- Foco por teclado/ordem de tabulação, armadilha de foco em `Modal` e `more-sheet`, tecla Esc/voltar (só li código parcial).
- Efeito real de `prefers-reduced-motion` (existe lógica em `fx.ts`; `base.css:70` trata `data-reduced`, não testei na tela).
- Contraste medido por ferramenta (só estimativa por hex); simulação de daltonismo.
- Telas inteiras abaixo da dobra (screenshots só mostram o viewport), tablet e laptop (não vistos), Recrutar, Missões, Ranking, História, Perfil, Fundação e Lab.
- Estados offline/erro/carregamento em execução; desempenho com grandes coleções; latência de resposta ao toque (≤100 ms).
- Texto expandido +40% e tamanho de texto 150% (a opção existe, não foi testada).
- Leitores de tela.

## Perguntas para outros papéis
- game-designer/combat-designer: o que o item "Batalhar" deve abrir na fase atual (P0-2)?
- software-architect: mapear padrão de confirmação de valor e estados offline para o contrato de API (idempotência exibida ao usuário).
- art-director: tier de raridade em miniatura (gema/contagem) e ajuste do `--faint`.
