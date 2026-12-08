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
