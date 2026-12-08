# Revisão de Identidade Visual — protótipo web "Conclave" (nome de trabalho)

Autor: art-director. Data: 2026-12-07. Escopo: só leitura; nenhum código alterado. Não é parecer jurídico.
Convenção: **VI** = visto em screenshot real; **INF** = inferido de código/docs (não visto).
Telas vistas: desktop-home, collection, inspect_u-don-capone-0, lab, battle, recruit, campaign, market; mobile-home, mobile-inspect, m-lab. Não existem `cd-*.png` em `app/docs-shots/` (só `cm-*`, `m-*`); não abri os `cm-*`.

## 1. Veredito

**Sistema de cartas (moldura, camadas, quebra de moldura, tipografia de stats): bom, perto de "premium".** A moldura chanfrada, o hex de PODER, o escudo de DANO e a cabeça que vaza da moldura (VI: chapéu do Don Capone, cabelo do Kenshi, coroa do Exilado, clava do Brutus) dão imponência real.
**Arte dos personagens: NÃO atinge o briefing.** Os 12 placeholders usam o mesmo molde (cabeça redonda, olhos-elipse brancos, busto frontal). VI: leem como avatar/sticker de app (estilo "Mii/Bitmoji"), infantil e genérico, longe de "quadrinho premium x fantasia cinematográfica adulta". Aceitável como placeholder; inaceitável como direção visual final.
**Acabamentos:** Chrome e Original/Gold bons; Prisma é bonito em moldura mas lava a arte; Obsidiana destrói a leitura (VI no mercado). Cósmica: não vista (INF abaixo).
**Rotulagem de placeholder:** honesta nos comentários e nas telas ("DEMO", "DADOS FICTÍCIOS"), mas **a carta em si não carrega marca de placeholder** (ver 7).

## 2. Escada de raridade (6 degraus) — parcialmente aprovada

VI (coleção/mercado): os degraus altos se distinguem por forma, não só cor: nailheads nas laterais (t>=2), cantoneiras (t>=4), crista no topo (t>=5, VI nas Madame Rouge e Exilado) e pontas laterais (t>=6, VI nas Exilado rosa). Isso é bom e funciona em cinza.
Problemas:
- **Fileira de gemas (1 a 6 losangos) é o único sinal contínuo e tem ~17/500 da largura**: a ~100 px de largura são ~3 px; ilegível em miniatura (VI coleção: não consigo contar). INF por geometria.
- **Luminância não monotônica** (calculada dos hex em `universe.ts`, aprox.): Lendário ~.45 > Incomum ~.35 > Raro ~.23 > Mítico ~.20 ~ Épico ~.19. Em cinza, Épico/Mítico/Raro colapsam; só os ornamentos salvam.
- **O acabamento substitui a cor da moldura** (`materialStops`): Chrome/Gold/Prisma/Obsidiana/Cósmica apagam o matiz da raridade; só restam gemas e ornamentos. VI: Don Capone Lendário "Gold" e "Original" são quase iguais (moldura dourada) — raridade e acabamento se confundem.
- **Colisão raridade x origem** (`universe.ts`): Mítico #ee3d55 = Sindicato #d83a3a; Raro #3b86e8 ~ Império #3a63d8; Épico #9a52e8 ~ Abismo #7a4ff0; Lendário #e8a62a ~ Selvagens #c98a1e; Incomum verde ~ Submundo. Dois eixos independentes usando as mesmas 5 cores.
Correções pequenas:
1. `Frame`: dar às gemas escala x1.6 (r=11, passo 26) e mover para uma "placa de topo" opaca; ou repetir o número de gemas em ornamentos já existentes.
2. Raridade em escala de valor monotônica: ajustar `light/main` para L crescente (Comum cinza-escuro, Mítico claro), mantendo matiz.
3. Em acabamentos não-Original, manter um filete de 2 px na cor `r.main` no `edge` (hoje `edge` só usa `r.light` para chrome/gold/prisma).
4. Decidir no ADR de raridade: cor de raridade OU cor de origem domina a moldura; a outra vai para o medalhão.

## 3. Os 6 acabamentos

| Acabamento | Visto? | Leitura |
|---|---|---|
| Original | VI | Limpo e sóbrio; o melhor para legibilidade. |
| Chrome | VI (coleção, mercado) | Distinto e premium: prata fria, bandas finas. Aprovado. |
| Gold | VI parcial | Quente e rico, mas indistinguível de Lendário Original (acima). |
| Prisma | VI (home, lab, coleção) | Moldura arco-íris pastel parece "candy/sticker"; sobre a arte, `color-dodge` + `fx-art-tex` (pontos halftone visíveis) + glitter tingem tudo de roxo-magenta e rebaixam o contraste do texto de habilidade (VI home). Ruidoso. |
| Obsidiana | VI no mercado | **Defeito:** carta quase preta; nome e PODER/DANO ficam foscos, sem contraste (VI "DON CAPONE" desbotado, 7 e 5 apagados). Viola "banir combinações que escondem stats". |
| Cósmica | **Não vista** | INF: `multiply` roxo + nebulosa cônica com `blur(10px)` + 2 camadas de estrelas; risco alto de ruído e de esconder stats, igual à Obsidiana. Testar. |
Correções: (a) Obsidiana/Cósmica: `fx-tone` com `multiply` poupar a faixa inferior: adicionar máscara `mask-image: linear-gradient(#000 0 60%, transparent 78%)` nesse layer; e um `text-shadow` extra de 1 px em `--rar-light` em `.f-obsidiana .card-text`. (b) Prisma: reduzir `.f-prisma .fx-holo` opacidade base de .2 para .12 e restringir o glitter à moldura (máscara por `evenodd` já existente no SVG). (c) `fx-art-tex` (halftone): desligar abaixo de largura de 160 px.

## 4. Quebra de moldura e camadas

Pontos fortes (VI): sombras projetadas, paralaxe em 4 planos, vazamento do chapéu/coroa/lâmina por cima da moldura é a melhor decisão de imponência do sistema.
Defeitos:
1. **VI coleção:** o capuz da Nyx (vaza até y=-90 no box de 420, ~21%) **invade a linha de legenda da fileira de cima** ("O EXILADO / Prisma" é cortada pela ponta do capuz). `clip-path: inset(-26% -9% 0 -9%)` é grande demais para a grade. Fix: `.card-char[data-break=on]{clip-path:inset(-14% -6% 0 -6%)}` em `v-compact/market` e/ou `row-gap` da grade >= 8% da largura da carta.
2. **Nyx e Mordek leem como "mancha escura com olhos"** (VI Nyx; INF Mordek): rosto quase preto sobre fundo teal/azul-escuro. Falha no teste "olhos visíveis em miniatura".
3. Placa de habilidade cobre o peito/gravata e o hex de PODER cobre a mão/braço do personagem (VI inspect): o terço inferior da arte é sempre sacrificado; a zona de segurança de 22% do bible está respeitada, mas a placa de habilidade (58-70%) invade o torso.
4. A estrela cheia do rating colide com o hex de DANO: VI inspect, 5ª estrela "off" tem um traço amarelo curvo (a corrente de relógio do Don Capone sai por baixo e parece um artefato).
5. Skins por filtro CSS: `.s-corrompida` aplica `hue-rotate(38deg)` à arte inteira. VI mercado: Madame Rouge fica com pele verde-limão, parece erro de cor e não "cor-intrusa em 10-15% da área" como pede o bible. Fix: aplicar o filtro só em camada de máscara/overlay (ou `hue-rotate` apenas num `<g>` de acessórios), `saturate` alto e `hue-rotate` <= 12deg no corpo.

## 5. Origens: cores e símbolos

Símbolos (`emblems.tsx`) são geométricos e distintos em silhueta: losango, coroa, olho, círculo-cortado, três garras, espiral. Aprovado, com ressalvas:
- **O losango é sobrecarregado** (VI inspect): símbolo do Sindicato = gema de raridade = ícone de acabamento "Original" = nó da campanha = pip de raridade. Troque o Sindicato por retângulo vertical com listras (alinha com "retângulos e listras" do bible).
- Projeto Zero: círculo com barra diagonal lê como "proibido/nulo" (INF). Intencional ("Zero")? Se não, inclinar o corte e usar hexágono (bible: hexágonos).
- O medalhão do Império é uma coroa, igual à coroa do Exilado em cena; redundante.
- **Cores:** pares do bible já listados como risco (carmesim x âmbar, verde-azulado x violeta, azul x ciano). VI recruta: Submundo (teal), Projeto Zero (ciano-gelo) e Abismo (violeta) separam bem por valor; **Selvagens aparece verde-floresta (VI recruta e batalha), mas o bible define âmbar + musgo**: a cena e a pele do Brutus verde destroem a identidade âmbar. Fix: cena de Selvagens com céu/âmbar dominante e verde só como acento.
- Hex do bible (`#8E1B2E`, `#1F3FA0` etc.) diferem dos de `universe.ts` (`#d83a3a`, `#3a63d8`...): o código está mais saturado e claro que a bíblia. Escolher uma fonte de verdade.

## 6. Personagens (12) — silhueta, consistência, fidelidade ao bible

VI: Don Capone, Madame Rouge, O Exilado, Kenshi, Brutus, Nyx. INF (só código): Mão Leve, Dr. Glitch, MK-09, Frangolino, Mordek, Vespera.
- **Todos são bustos frontais simétricos**; o bible exige corpo inteiro, poses e silhuetas próprias ("ampulheta com leque", "torre com coroa partida", "gota alta"). Fidelidade baixa nas poses; boa nos adereços-assinatura (charuto, leque-lâmina, coroa, relógio roubado, planta do MK-09 **ausente**).
- Silhueta (teste de preto total, INF por geometria): fortes: Don Capone (chapéu), Kenshi (coque+lâmina), Exilado (coroa), Dr. Glitch (cabelo), Frangolino (crista tripla), Vespera (crescente). Fracas: Nyx (capuz arredondado), Mão Leve, Brutus (cabeça enorme em vez do "V" de ombros), MK-09, Mordek.
- Faltas: Madame Rouge sem leque (VI), Nyx sem sombra desalinhada, MK-09 sem plantinha.
- Quase cada rosto reutiliza o mesmo componente `Eye` (elipse branca + pupila + brilho): é isto que cria o ar "sticker/infantil". Fix pequeno: três linguagens de olho por origem (Sindicato: pálpebra pesada e meia-lua; Império: fenda estreita; Selvagens: pupila grande; Abismo: sem esclera), e traço de tinta variável (`stroke-width` 3 a 8) em vez de uniforme.
- Cor primária de iluminação: bible pede luz do alto-esquerdo; o `Cel` desloca (-9,-7), consistente. Bom.

## 7. Honestidade da rotulagem de placeholder

- Positivo: cabeçalho de `characters.tsx` e `emblems.tsx` diz "PLACEHOLDER ... NÃO é arte final"; telas dizem "DEMO", "DADOS FICTÍCIOS", "Texto demonstrativo", "SEM REGRAS" (VI).
- **Lacuna:** `provenance.md` exige marca visual discreta (listras diagonais) e sufixo `_placeholder`. Em nenhuma carta VI há marca; `Card.tsx` não a gera; os nomes `faccao_s00_...` do provenance não correspondem a arquivos reais (a arte é código, sem arquivos). A carta de destaque na home diz "DEMO" só na legenda externa.
- **Risco real:** uma captura de carta isolada (VI inspect, mobile-inspect) parece um produto final: "Lendário", "Edição Base · Temporada 0", série #042/250 no lab. Fix: faixa diagonal translúcida de 6% no canto inferior-direito dentro de `.card-fx` (`repeating-linear-gradient(135deg,transparent 0 6px,rgba(255,255,255,.18) 6px 8px)` com `mask` no canto), controlada por `PROVISIONAL.placeholderArt = true`; e `<title>`/`aria-label` com "(arte provisória)".
- Aviso de ledger: `provenance.md` diz que não inspecionou arquivos; confirmo que não há arquivos de arte, só SVG gerado em código.

## 8. Tipografia em tamanhos pequenos

VI: nomes (display condensado, caixa alta, sombra dura) e números de PODER/DANO (12cqw) são **excelentes** em coleção e mercado; o melhor ponto de legibilidade. Problemas:
- Texto de habilidade 2.9cqw: ~7 px a 240 px de carta (VI inspect no desktop: legível; VI mobile-inspect: legível; INF: ilegível abaixo de 200 px). Já escondido em `compact`; manter.
- `c-edition` 2.1cqw e `c-sub` 2.5cqw: ~5 px em cartas de 240 px (VI mercado: borrão). Esconder abaixo de 220 px ou subir para 3cqw.
- IV 6.6cqw + barrinhas de 1cqw: barrinhas ~2 px, não leem (VI coleção).
- `.c-name` com `--ns` reduz até 0.82: "MADAME ROUGE" ainda cabe (VI mercado); OK.
- `ORIGINAL` etiqueta 2.7cqw em fundo escuro: ok em 400 px, ruído em 190 px (VI mercado).

## 9. Risco de semelhança com IP existente (sinalizar, não liberar)

Alto:
- **Don Capone**: nome evoca Al Capone (pessoa real); o visual (chapéu-coco, bigode, charuto, terno de risca-de-giz, gravata vermelha) é o estereótipo "mafioso" que o próprio bible mandou evitar; chapéu-coco+bigode também remete a mascotes de jogos de tabuleiro (INF). Mudar nome (já no bible) **e** retirar bigode/chapéu-coco.
- **Brutus**: VI pele verde, presas, clava = orc genérico de fantasia; bible proíbe "orc verde". Mudar a pele para âmbar/terracota e as presas para chifre/casco.
- **Kenshi**: VI faixa vermelha na testa + coque = arquétipo de lutador de jogos de luta/anime (INF: sem ID de personagem específico); bible proíbe vermelho no Império. Trocar a faixa por azul/ouro.
- **Dr. Glitch**: cabelo branco eletrizado + jaleco + óculos assimétricos = "cientista maluco" (bible proíbe cabelo branco). Pintar cabelo de ciano/preto.
- **Madame Rouge**: cabelo ruivo + batom + vestido vermelho (VI) é o clichê explícito que o bible proíbe; chapéu com pena/chifre longo é ambíguo.
Médio: **Nyx** (nome mitológico comum, capuz + olhos brilhantes ciano é o desenho de "ninja/ladrão de jogos stealth"); **Mordek** (mitra pontuda + barba de tentáculos = bispo/Davy Jones; bible pede onda original); **Exilado** (elmo/capuz + coroa partida é comum); **MK-09** (domo + antena com bola vermelha); **Frangolino** (galo guerreiro, crista vermelha).
Formas: moldura octogonal chanfrada, hex de poder e escudo de dano são genéricos (não vi semelhança específica; INF: sem busca reversa realizada). Compatibilidade com UIs conhecidas: a barra lateral e o layout de duelo "carta A vs carta B" são convencionais.
Ações: busca de marcas dos 12 nomes; busca reversa de imagem quando houver arte final; revisor distinto do autor.

## 10. Lista priorizada de defeitos (correção pequena)

P0: (1) Obsidiana apaga stats (VI) -> máscara + sombra (seção 3). (2) Placeholder sem marca na carta (7). (3) Brutus/Don Capone/Madame Rouge/Dr. Glitch/Kenshi replicam clichês proibidos (9).
P1: (4) Quebra de moldura invade a legenda da fileira acima (seção 4.1). (5) Gemas minúsculas e escala de valor não monotônica (2). (6) `hue-rotate` na Corrompida (4.5). (7) Prisma ruidoso/halftone (3). (8) Selvagens verde em vez de âmbar (5).
P2: (9) Losango sobrecarregado (5). (10) Texto de edição/subtítulo minúsculo (8). (11) Rostos sem linguagem de olho própria; arte infantil (6). (12) Valores hex divergentes entre bible e `universe.ts`.

## 11. O que precisa ser substituído antes de qualquer arte ser chamada de final

- Os 12 personagens (todo `characters.tsx`) e as 6 cenas (`scenes.tsx`): arte comissionada ou IA com intervenção humana substancial, conforme `provenance.md` (status `placeholder` hoje).
- Avatares (`Avatar`) e emblemas de organização (8): placeholders.
- Símbolos de origem: revisão final (losango, círculo cortado) e busca de similaridade.
- Nomes: Don Capone, Nyx, Kenshi, Brutus (decisão pendente de creative-director + jurídico).
- Fontes: confirmar licença das fontes display (Big Shoulders Display e a de UI) em `provenance.md`; não há linha de proveniência para elas, molduras e texturas de acabamento.
- Molduras/acabamentos podem seguir como "sistema" depois dos ajustes P0/P1, mas exigem linha própria de proveniência.
- Nenhum ativo com série ou edição limitada pode usar arte atual (política do provenance, seção 5.10).

## 12. Não pude verificar

- Cósmica e Obsidiana em uso real além de uma miniatura de mercado; efeitos de combate (`cm-*`), animação (`ambient`), partículas, `prefers-reduced-motion`.
- Mão Leve, Dr. Glitch, MK-09, Frangolino, Mordek, Vespera como cartas renderizadas (só leitura de código).
- Teste daltônico (simulação) e cinza real: avaliei por cálculo de luminância dos hex e por inspeção visual, sem ferramenta de conversão. Sem teste de 3 usuários (meta >= 90% do skill): **INCONCLUSIVO**.
- Busca de marcas e busca reversa de imagem; nenhuma foi feita. Nenhuma conclusão jurídica.
- Cores medidas em pixels reais; usei os hex do código.
