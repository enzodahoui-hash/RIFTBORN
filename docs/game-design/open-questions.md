# Perguntas abertas ao usuário

## Etapas 05–06 (2026-12-08) — material citado como "aprovado" que não existe neste repositório

A mensagem das Etapas 05 e 06 menciona decisões de etapas anteriores que **não constam do repositório** (o histórico git vai até a Etapa 02). Nada disso foi inventado; o código ficou orientado a dados para receber o material quando ele for adicionado.

| # | Item citado | Situação no repositório | O que foi feito |
|---|---|---|---|
| Q1 | Full Art aprovada de **Zed** | Nenhum arquivo de imagem de Zed | Entrada no catálogo de assets com estado "aprovada — arquivo ausente" e placeholder rotulado |
| Q2 | **Sete origens**: Vértice, Ferrum, Coroa Partida, Instinto, Véu, Desvio, Ordem do Eclipse | O jogo usa 6 origens provisórias (Sindicato, Império, Submundo, Projeto Zero, Selvagens, Abismo) | As 7 foram cadastradas como origens de catálogo e Relicários regionais; nenhuma conversão entre as listas foi presumida |
| Q3 | **Catálogo de 70 candidatos** e os **10 da Ordem do Eclipse** (aprovados) | Existem 12 personagens jogáveis e uma lista de ideias de 90 nomes (sem Zed) | Só Zed foi cadastrado, sem dados de combate. Simulações de oferta usam um cenário hipotético de 45 personagens |
| Q4 | IVs **Força / Impacto / Técnica** 0–15, perfeito = 1/4.096 | Os IVs existentes são 3 componentes 0–15 com rótulos Potência/Impacto/Foco | Rótulos alterados para Força/Impacto/Técnica; recrutamento usa distribuição uniforme independente (1/16³ = 1/4.096) |
| Q5 | Meta de **5 a 10 personagens por dia ativo**; descarte com escolha entre créditos ou fragmentos | Não registrado antes | Adotado como meta/regra informada nesta mensagem |
| Q6 | Treinamento individual e maestria "aprovados" | Só contratos neutros (Etapa 02) | Campos mantidos; nenhuma fórmula |
| Q7 | **Meta de escassez** de lendários/míticos (ex.: "um jogador Ativo obtém N míticos por ano") | Simulação: Ativo ≈ 9,6 míticos/ano com a tabela §7 e ≈ 5,1 com a alternativa B | Sem meta, o veredito sobre "excesso" é INCONCLUSIVO; as duas tabelas ficam configuráveis |
| Q8 | Perfil **Competitivo** recebe 11,4 personagens/dia ativo (acima da meta 5–10) | Simulação com 20 partidas/dia e 1 relicário a cada 3 vitórias | Aceitar, limitar relicários por vitória por dia, ou reduzir a frequência — decisão do usuário |

**Pedido:** enviar (ou colar em `docs/`) o catálogo dos 70 candidatos com origem e raridade, os 10 da Ordem do Eclipse, a Full Art de Zed e as decisões das Etapas 03–04, para substituir os placeholders.

## Pacote RIFTBORN v1 (2026-12-08) — recebido; o que ainda depende de você

O pacote resolveu Q2 e Q3 em parte (70 candidatos, 7 origens com 10 cada, 10 da Ordem do Eclipse) e trouxe uma versão da arte de Zed (Q1), marcada "validar correspondência e versão". Fontes: `docs/game-design/riftborn/`.

| # | Pergunta | Situação | O que foi feito |
|---|---|---|---|
| R1 | A arte `ordem-do-eclipse/zed.webp` (fonte `zed_sob_o_eclipse_carmesim.png`) **é** a Full Art aprovada de Zed? | **Resolvida (2026-12-08):** conferida com a prancha de personagem da triagem (mesmos atributos 9/6 e habilidades); 7 evidências, 2 divergências menores | Promovida a pública; registro em `docs/art/validacao-identidade.json` (sha256 ligado) |
| R2 | Correspondência de Oniro, Karasu, Taro, Morgana dos Espelhos, Homem da Meia-Noite e Cartomante Cega | **Resolvida:** 5 promovidas após conferência visual; Taro fica em staging (usar conceito reformulado) | Morgana com evidência fraca (sem espelho visível) — confirme se havia outra arte prevista |
| R3 | Os 12 personagens jogáveis do protótipo (Don Capone, Nyx, Vespera…) **não existem** entre os 70 candidatos. Substituir o elenco do protótipo pelo elenco RIFTBORN? | Atributos/habilidades dos novos personagens não existem; não foram inventados | Novas artes aparecem no menu e no Elenco; cartas de combate continuam com o elenco do protótipo |
| R4 | Atributos, habilidades e bônus de origem dos personagens RIFTBORN (começando pelos 10 da Ordem do Eclipse) | Pendente (GDD §07) | Nenhum número criado |
| R5 | Escolha dos outros 35 personagens de lançamento | Pendente | Candidatos visíveis só em desenvolvimento |
| R6 | Origens do protótipo (Sindicato, Império…) → origens RIFTBORN: migrar ou aposentar? | Combate usa as 6 antigas | Sem migração |

## Pacote RIFTBORN V2 e autorização de continuidade (2026-12-08)

| # | Pergunta | Situação | O que foi feito |
|---|---|---|---|
| R7 | **Originalidade/PI de Zed.** Nome + visual (ninja das sombras, elmo com viseira em fenda) lembram um personagem de franquia existente; um arquivo da triagem (`image(20261208-123605)`) parece ilustração de terceiro assinada | Exige revisão jurídica e de direção de arte antes de comercializar (o próprio GDD pede) | Arte usada no desenvolvimento; o arquivo de terceiro **não** foi usado nem importado |
| R8 | Na referência do menu mítico, a figura do Véu é uma mulher coroada com espíritos de caveira; **Nox** (mítico do Véu no catálogo) é uma entidade de sombra. Quem é o mítico do Véu? | Divergência | Mantido Nox (catálogo + arte aprovada); trocar = editar 1 linha em `src/config/menuComposition.ts` |
| R9 | O logo V2 traz o slogan com erro de digitação ("NASCIJOS DO CAOS") | Recorte provisório | Exibido com o slogan cortado; slogan correto em texto ao lado |
| R10 | Cores dos emblemas oficiais divergem das paletas provisórias (ex.: Vértice verde × dourado; Instinto azul × verde; Desvio laranja × ciano; Coroa prata × azul) | Paletas eram provisórias | Emblemas usados como estão; paletas não alteradas até sua decisão |
| R11 | A prancha complementar chama a arena de cristal de "Arena do Vértice"; o LEIA-ME diz que ela não implica origem oficial | Seguido o LEIA-ME | Usada como fundo provisório da Arena Nexus e do evento |
| R12 | Ajuste de números do Eclipse após a simulação r0.3.0 (Kaori 94,3% e Zed 90,9% de vitória de rodada; Kaori investe em média só 1,57 de energia) | Valores aprovados mantidos; experimental | Nada alterado. Todos os números são configuráveis em `src/combat/content.ts` (ADR 0007) |
| R13 | "Juramento (proteção de dano)": interpretado como "o dano de Renji não pode ser reduzido", incluindo a redução de dano recebido do adversário | Interpretação documentada | Implementado e testado; reverter = 1 condição em `resolve.ts` |
| R14 | Títulos e biografias dos 10 personagens do Eclipse não vêm no pacote | Pendente | Cartas mostram "biografia pendente" |
| R15 | Com só 10 personagens lançados, cada raridade tem 1–3 nomes: Zed (único mítico) sai em 46,86% dos Relicários Eclipse e 0,10% do Comum. Reduzir o peso de Zed ou a fatia mítica do Eclipse? | Experimental | Mantida a tabela `econ-0.5.0-exp`; chances exibidas por personagem. ADR 0008 |
| R16 | **Escada ranqueada infla por volume.** Simulação sintética (1000 bots × 20 réplicas, semente 2027): com +20/−15 os pontos médios crescem a cada partida (193 após 60 partidas, 546 após 200). Ninguém chega a Mestre em 200 partidas. Rank × habilidade: Spearman 0,946 [0,944–0,948]. Quer pontos simétricos (ex.: ±18) ou faixas mais baixas para Mestre e Lenda? | Experimental | Parâmetros mantidos; relatório em `docs/test-report/meta/ladder-sim.md` (ADR 0009) |
| R17 | Valores de recompensa de nível (créditos e relicários a cada 5/10/25 níveis), curva de XP (120·L^0,75), passe (30 × 400 XP) e duração da temporada a partir de 2027-01-04 são hipóteses | Experimental | Configuráveis em `META_CONFIG`; nenhum impacto em economia real |
| R18 | Benefícios e preço da assinatura opcional e da trilha premium do passe | Pendente | Telas mostram "pagamentos desativados"; nada é vendível |

## Decisões econômicas pendentes (configuráveis até aprovação)
Probabilidades definitivas, preços de Relicários, taxas, custos de essência, pesos e raridade mínima da transformação, política para skin repetida, valores de descarte, nomes da escala estética, regras de monetização e de moeda premium.

## 2026-12-09 — pendentes da V5-4 (economia de missões)
- **Missão mensal "20 personagens-base novos"** (prêmio: relicário lendário): conta bases compradas no mercado (achado V5-11)? Recomendação: contar só as obtidas por relicário ou campanha. Hoje conta qualquer base nova. *Aguardando o usuário.*
- **Missões de vitória** ("vencer 2/8/30") aceitam vitórias contra NPC fácil (V5-10)? Hoje aceitam, com limite por período.
- **Fuso do calendário de login:** hoje o dia é UTC (vira às 21h no horário de Brasília). Usar o fuso de cada conta?
