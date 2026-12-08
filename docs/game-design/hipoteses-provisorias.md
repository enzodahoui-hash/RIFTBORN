# Registro de hipóteses provisórias

Regras que o motor precisou assumir para funcionar e que **não foram aprovadas** pelo usuário. Cada uma está isolada no código (ponto indicado) para poder mudar sem reescrever o motor. Nada aqui é decisão permanente.

| # | Hipótese | Por que foi necessária | Onde mudar | Status |
|---|---|---|---|---|
| P1 | Drenagem de energia respeita a reserva das rodadas seguintes e é avaliada depois dos ganhos de energia da mesma rodada | O pedido diz "reduções respeitam a reserva (provisório)"; faltava a ordem com ganhos | `resolve.ts` §16 · `rules.ts → clampDrain` | pedido do usuário marcou como provisório |
| P2 | Veneno e regeneração começam a contar na rodada seguinte; veneno nunca reduz abaixo do seu mínimo | Evitar dano duplo no turno da aplicação | `resolve.ts` §16 | aberto |
| P3 | Bloqueios de habilidade mútuos se cancelam (os dois lados perdem as habilidades) | Simultaneidade sem depender de ordem | `resolve.ts` §8 | aberto |
| P4 | Proteção de habilidade é avaliada antes de qualquer bloqueio | Ordem explícita para não haver laço | `resolve.ts` §8 | aberto |
| P5 | Bloqueio de bônus só vale se a habilidade que bloqueia não foi bloqueada | Idem | `resolve.ts` §8 | aberto |
| P6 | Sinergias podem ser bloqueadas por bloqueio de habilidade | Sinergia age como habilidade da carta | `resolve.ts` (fonte `synergy`) | aberto |
| P7 | Porcentagens de ataque são somadas, aplicadas uma vez após os fixos e arredondadas para baixo | O pedido exigia arredondamento explícito | `resolve.ts` §9–11 | aberto |
| P8 | Nocaute simultâneo por efeitos = empate | O pedido marcou como provisório | `match.ts → resolvePending` | pedido do usuário marcou como provisório |
| P9 | Ação automática: carta de menor poder base disponível + energia 1 | "Simples, nunca melhor que jogar" | `match.ts → autoChoice` | aberto |
| P10 | Ausência repetida = 3 ações automáticas na partida ou 2 seguidas; efeito só reduz a recompensa (×0,5) | Sem punições definidas | `rewards.ts` | aberto |
| P11 | Valores de recompensa (XP 100/60/35, +12 por rodada vencida, +2 por dano, moedas 40% do XP, 1 fragmento por vitória, multiplicadores de dificuldade 0,8–1,5) | Demonstração da tela de resultado; só a proporção PvP +25% foi aprovada | `rewards.ts → DEMO_REWARD_TABLE` | demonstrativo |
| P12 | Modelo de tempo da simulação: 7 s de decisão média + 5,5 s de apresentação por rodada + 6 s fixos | Estimar duração sem jogadores | `sim.ts → TIME_MODEL` | suposição, não medida |
| P13 | Bônus de origem e números de todos os personagens/habilidades/sinergias (`r0.2.0-exp`) | Necessários para jogar; o pedido deixou os números para aprovação posterior | `content.ts` | experimental |
| P14 | Nomes dos modos (Subterrânea, Imperial, Nexus, Imortais) e os modos de exemplo "Maré Invertida" e "Treino" | O pedido disse que os nomes são provisórios | `modes.ts` | provisório |
| P15 | Pesos da IA (`AI_TUNING`) e o modelo do "Difícil" (nível 2 robusto, mistura 0,8) | Calibrados por simulação para a escada ficar em ordem | `ai.ts` | calibração, revisável |

Quando o usuário aprovar ou trocar uma hipótese: atualizar esta tabela, `combate.md`, o teste correspondente e o changelog do `RULESET`.

## Etapas 05–06 — economia, relicários, cosméticos e mercado (`econ-0.5.0-exp`)

Todos os valores abaixo são **experimentais**, definidos em `app/src/economy/tables.ts → ECON_CONFIG` (e `sim.ts → SIM_ASSUMPTIONS`), e mudam sem reescrever o núcleo. Nenhum é preço, chance ou taxa final.

| # | Hipótese | Por que foi necessária | Onde mudar | Status |
|---|---|---|---|---|
| E1 | Preços dos relicários em créditos: Comum 150, Raro 400, Épico 900, Lendário 2.400; Eclipse **não vendável** | Permitir "créditos gratuitos" como fonte (§4) | `ECON_CONFIG.relicPrice` | experimental |
| E2 | Tabela de raridade §7 usada como padrão; alternativa B (míticos ≈ ÷2) pronta | O pedido pediu validação e alternativas | `rarityWeights` · `scripts/econ-sim.ts` | experimental — veredito INCONCLUSIVO (Q7) |
| E3 | Relicário regional multiplica por 4 o peso da sua origem; relicário Eclipse multiplica por 3 a Ordem do Eclipse; Ordem do Eclipse peso base 0,5 | §8 pede "aumentar sem excluir" sem fator | `regionalBoost`, `eclipseOriginBoost`, `catalog.ts` | experimental |
| E4 | Fragmentos de personagem por raridade para aquisição direcionada: 20/30/50/80/120/200; 10 fragmentos de relicário → 1 Eclipse; chance de Eclipse após batalha 0,2% | §5/§10 sem números | `fragmentsToUnit`, `relicFragmentsToEclipse`, `eclipseBattleChance` | experimental |
| E5 | Relicários cosméticos com 3/4/5 espaços; skin permanente vs fragmento; pesos E2 65 / E3 27 / E4 8 | §11 sem números | `cosmeticRelics`, `skinTierWeights` | experimental |
| E6 | Escala estética E1–E5 (nomes provisórios: sobrevivente, corrompida, ascendida, fundador) | §15 sem nomes finais | `catalog.ts → buildSkins` | provisório |
| E7 | Custos de ativação (40/90/200 essência) e desencante (6/12/25) — desencante < ativação para impedir ciclos | §13 sem números | `workshop.activation`, `workshop.disenchantEssence` | experimental |
| E8 | Transformação: mínimo E2, pesos 60/30/10, repetidos **permitidos** (alternativa `evitar-se-possivel` implementada) | §13 pediu política configurável | `workshop.transform` | aberto |
| E9 | Descarte: créditos 8/15/30/60/120/300 ou fragmentos 2/3/5/8/12/20; confirmação reforçada a partir de Épica | §30 sem números | `discard` | experimental |
| E10 | Taxa de mercado 5% em venda, leilão e ordem; incremento mínimo de lance 5%; anti-snipe 2 min | §29 pediu simular 2/5/10% | `fees`, `auction` | experimental |
| E11 | Preço de referência: mínimo 5 vendas, filtro MAD k=5, faixas de IV 0/50/80/95/100% | §26–27 | `reference` | experimental |
| E12 | Modelo de comportamento dos 6 perfis (partidas/dia, créditos por vitória 40 / derrota 15, missão diária 150, elasticidade de taxa ε=3, preços fixos por raridade) | Simular sem jogadores reais | `sim.ts → PROFILES, SIM_ASSUMPTIONS` | suposição, não medida |
| E13 | Edição "Fundadores" com teto 100 e "Temporada 1" sazonal; acabamentos e padrões de demonstração | §16–18 pediu exemplos | `catalog.ts → EDITIONS, FINISH_DEFS` | demonstrativo |
| E14 | Unidades novas: 90% acabamento original | Sem distribuição definida | `generate.ts → makeUnitSpec` | experimental |
