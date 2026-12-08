# Matemática do combate — `r0.2.0-exp` / motor `e0.2.0`

Documento de referência do que o código **faz hoje** (`app/src/combat/`). Fonte da verdade: `resolve.ts` (rodada pura) e `match.ts` (máquina de estados). Se divergir do código, o código está certo e este documento deve ser corrigido.

## 1. Notação
- `P` poder base (ruleset + treino; treino = 0 nesta versão), `D` dano base, `E` energia investida na rodada, `L` vida, `N` rodadas totais (4), `r` rodada atual (1..N).
- Modificadores somados são inteiros; não há frações até o passo de porcentagem.

## 2. Ordem de resolução (os 20 passos aprovados → código)
| # | Passo | Onde |
|---|---|---|
| 1 | validar ações (partida, lado, rodada, versão, estado, slot, carta usada, energia inteira ≥1, ≤ disponível, ≤ máximo pela reserva, prazo) | `match.ts → submitAction` |
| 2 | travar escolhas confirmadas (`pending`; nova ação do mesmo lado → `ALREADY_CONFIRMED`) | `submitAction` |
| 3 | sortear iniciativa (`drawInt(2)`, registrada) | `resolvePending` |
| 4 | consumir energia (`energyLeft = energia − E`) | `sideInput` |
| 5 | revelar simultaneamente (as duas ações só entram juntas no `RoundRecord`) | `resolvePending` |
| 6 | capturar o estado da rodada (snapshot `SideInput` imutável) | `sideInput` |
| 7 | avaliar condições e chances dos gatilhos de revelação | `resolve.ts` §7 |
| 8 | bloqueios e proteções | §8 |
| 9 | modificadores de poder | §9–11 |
| 10 | ataque base | §9–11 |
| 11 | modificadores de ataque | §9–11 |
| 12 | vencedor e desempates | §12 |
| 13 | modificadores de dano | §13 |
| 14 | aplicar dano | §14–15 |
| 15 | nocaute imediato (retorna sem efeitos posteriores) | §14–15 |
| 16 | efeitos posteriores (vitória/derrota/após), simultâneos | §16 |
| 17 | nocaute por efeitos posteriores | §17–18 |
| 18 | atualizar durações (veneno/regeneração) | §17–18 |
| 19 | marcar cartas usadas | `resolvePending` |
| 20 | avançar rodada ou encerrar | `resolvePending` |

Fontes de modificadores: habilidades da carta jogada, bônus de origem ativo (só se a carta é da origem), sinergias aplicáveis, efeitos de arena. Ordenadas de forma determinística por (prioridade, lado, id). Todo modificador gera uma linha no log com fonte, id, nome, valor e, se for o caso, o motivo de cancelamento.

## 3. Energia
```
reserva(r)      = N − r
máx_investível  = energia − reserva(r)
mín_investível  = 1
```
Ex.: energia 15, R1 → reserva 3, máximo 12. R4 → reserva 0, pode investir de 1 até toda a energia.
Drenagem pelo adversário: `perda = min(drenagem, energia − reserva(r+1))` após somar ganhos da mesma rodada [hipótese P1]. Ganho de energia limitado por `maxEnergy` do modo.

## 4. Bloqueios e proteções (passo 8)
1. Proteções de habilidade (`protect: ability`) tornam a carta imune a bloqueios de habilidade.
2. Bloqueios de habilidade são **simultâneos**: se as duas cartas bloqueiam habilidades uma da outra, ambas são canceladas [P3]. Uma habilidade marcada `blockable: false` não pode ser cancelada.
3. Bloqueio de bônus só vale se a fonte do bloqueio sobreviveu ao item 2 [P5]. Sinergias são tratadas como habilidades para efeito de bloqueio [P6].
4. Efeitos negativos do adversário sobre um atributo protegido (`protect: power|attack|damage`) são ignorados e registrados como cancelados.

## 5. Poder e ataque (passos 9–11)
```
poder_efetivo = max(0, limitado(P, Σ mods_de_poder))
ataque_base   = poder_efetivo × (E + 1)
com_fixos     = limitado(ataque_base, Σ mods_fixos_de_ataque) + IV.ataqueFixo
ataque_final  = max(0, ⌊ com_fixos × (1 + (Σ mods_% + IV.ataque%) / 100) ⌋)
```
Arredondamento [P7]: porcentagens são somadas e aplicadas **uma vez**, depois dos fixos, com **piso** (floor).

`limitado(base, lista)`: soma os valores; se houver reduções com mínimo, o resultado não fica abaixo do maior mínimo (a menos que o próprio valor base já fosse menor); se houver aumentos com máximo, não passa do menor máximo (a menos que a base já fosse maior). Ex.: Contrato de Seda (poder −2, mín. 1) em uma carta de poder 2 → 1.

Exemplo aprovado: poder 8, energia 5 → 8 × 6 = **48**.

## 6. Vencedor (passo 12)
1. Maior ataque final vence (sem sorte oculta).
2. Empate de ataque → maior **poder base** (antes de modificadores temporários).
3. Empate de poder base → **iniciativa** sorteada na rodada (registrada).

## 7. Dano (passos 13–15)
```
dano_vencedor = max(0, limitado(D, Σ mods_de_dano) + IV.dano)
dano_aplicado = max(0, limitado(dano_vencedor, Σ dano_recebido_do_perdedor))
vida_perdedor = max(0, vida − dano_aplicado)
```
O perdedor não causa dano convencional. Se a vida chega a 0 no passo 14, a rodada termina sem efeitos posteriores (passo 15).

## 8. Efeitos posteriores (passos 16–18)
Calculados **ao mesmo tempo** a partir do estado pós-dano (a ordem de declaração não muda o resultado):
- cura: `min(maxLife, vida + cura)`;
- veneno: perde `min(valor, vida − mínimo)` por rodada, nunca abaixo do mínimo do veneno [P2];
- regeneração: `+valor` por rodada com teto `maxLife`;
- veneno/regeneração começam a contar **na rodada seguinte** à aplicação [P2]; duração decrementa no passo 18;
- energia: ganhos primeiro, depois drenagem limitada pela reserva (§3).
Vida 0 nos dois lados após efeitos → **empate por nocaute simultâneo** [P8].

## 9. Fim da partida
Nocaute → vence quem ficou com vida. Após a 4ª rodada: mais vida → mais energia restante → empate oficial.

## 10. Aleatoriedade (auditável)
`hash32(semente, contador)` com amostragem por rejeição (sem viés de módulo). Cada sorteio: `{n, kind, context, value, range}` em `rngLog`. Tipos: `hand` (Fisher–Yates parcial, 4 de 8), `initiative` (2), `chance` (10 000; ativa se valor < p × 10 000). A IA usa um fluxo separado (semente do perfil do NPC), nunca o da partida.

## 11. Exemplo trabalhado (seed 7 da captura de tela)
Madame Rouge (P5, D5, Sindicato, com Don Capone na mão) investe 4; Dr. Glitch (P4, D6) investe 1.
- Contrato de Seda: poder do Glitch 4 − 2 = **2** (mín. 1).
- Ataque base: Rouge 5 × 5 = 25; Glitch 2 × 2 = 4.
- Velhos Sócios (sinergia de mão, Don + Madame): Rouge +6 → **31**. Glitch: Falha Produtiva (50%) depende do sorteio registrado.
- Rouge vence; dano 5 + Juros (Sindicato ativo) +1 = **6**.

## 12. Garantias verificadas por teste (`npm run test:combat`)
Vida nunca negativa; energia nunca negativa nem abaixo da reserva por efeito; cada carta usada no máximo uma vez; nenhuma ação depois do fim; mesma semente → mesma partida; 300 partidas aleatórias sem violar invariantes. Detalhes: `docs/test-report/etapa-02.md`.
