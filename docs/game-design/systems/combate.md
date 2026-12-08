# Ficha de sistema — Combate (Etapa 02)

- **Status:** regras aprovadas pelo usuário na mensagem da Etapa 02 (2026-12-08); números de conteúdo **experimentais** (`r0.2.0-exp`).
- **Implementação:** `app/src/combat/` (núcleo puro, sem UI/rede/relógio implícito). Matemática: [`combate-matematica.md`](combate-matematica.md). Decisão: [ADR 0004](../../decisions/0004-motor-de-combate.md). Hipóteses provisórias: [`../hipoteses-provisorias.md`](../hipoteses-provisorias.md).
- **Substitui** qualquer especificação de combate anterior (a Etapa 01 não tinha regras: a arena era só coreografia).

Legenda: **[A]** aprovado pelo usuário · **[P]** hipótese provisória registrada (pode mudar) · **[D]** valor demonstrativo.

## 1. Deck
- [A] Exatamente **8 personagens**, custo de **2 a 5 estrelas** cada, **sem repetir a identidade base** (skins, acabamentos e IVs contam como o mesmo personagem).
- [A] Limite principal competitivo: **25★** (Arena Imperial). Não há limite separado para a mão.
- [A] Validação completa antes da partida: quantidade, posse, unidade repetida, personagem repetido, estrelas, banimentos/permissões do modo, disponibilidade (unidade bloqueada). Deck inválido não inicia partida (`createMatch` → `aborted`).
- Implementado em `rules.ts → validateDeck` (códigos SIZE, NOT_OWNED, DUPLICATE_UNIT, DUPLICATE_CHARACTER, STARS, BANNED, NOT_ALLOWED, UNAVAILABLE, UNKNOWN_CHARACTER), com mensagens em português.

## 2. Mão
- [A] 4 de 8, uniforme, sem reposição, pela fonte autoritativa, reproduzível por semente, registrada no log. As 70 combinações são equiprováveis (teste χ² com 70 000 sorteios).
- [A] Sem escolha manual, sem reroll gratuito. **As duas mãos são públicas**; só a escolha de cada rodada é secreta.

## 3. Raridade e custo
- [A] Personagens mais raros são mais fortes, compensados pelo custo em estrelas. Faixas: comum 2, incomum 2–3, rara 3, épica 3–4, lendária 4–5, mítica 5 (experimental).
- [A] Skins/acabamentos não dão poder. IV perfeito não aumenta custo.
- Limite de habilidades por raridade [A]: comum/incomum 1, rara/épica 2, lendária/mítica 3 (o bônus de origem não conta). Verificado por `validateRuleset`.

## 4. Arenas (modos)
| Modo | Limite | Status |
|---|---|---|
| Arena Subterrânea | 20★ | [A] existe; **inviável com o elenco atual** (deck mínimo = 21★) |
| Arena Imperial | 25★ | [A] limite competitivo principal |
| Arena Nexus | 30★ | [A] |
| Arena dos Imortais | 40★ | [A] |
| Evento: Maré Invertida | 22★, 20 s, Vespera banida, "Maré Alta" (dano +1) | [D] exemplo de evento |
| Treino contra NPC | 25★, 30 s | [D] exemplo de PvE |

Cada modo configura: limite, vida, energia, tetos, tempo de decisão, regeneração por rodada, permitidos/banidos, efeitos de arena, multiplicador de recompensa, regras competitivas e tema AV (`modes.ts`). Nomes provisórios [A]. Não há filas online.

## 5. Bônus de origem
- [A] Calculado **só com as 4 cartas sorteadas**. Ativo com **≥2 personagens distintos** da origem; o mesmo bônus para 2, 3 ou 4 (sem níveis).
- [A] Persiste a partida inteira; várias origens podem estar ativas; aplica-se só às cartas daquela origem; pode ser bloqueado por rodada (composição e bloqueio são rastreados separadamente: `origins[].active` × `calc.bonusBlocked`).
- [A] A interface mostra: origem, ativo/inativo, descrição, motivo (contagem x/2) e bloqueios (no histórico da rodada).
- Valores dos bônus: [P] provisórios (aprovação posterior, conforme o pedido).

## 6. Sinergias
- [A] Campos: id, personagens, condições, efeito, duração, prioridade, limite, descrição. Escopos: deck, mão, rodada, já usados. Sem sistema genérico de classes.
- 4 sinergias de exemplo [D] (`content.ts`).

## 7. Partida
- [A] Vida 15, energia 15, 4 cartas, até 4 rodadas, cada carta usada uma vez, 15 s por decisão (online), alvo de 1–3 minutos.
- [A] Sem Fúria; sem regeneração automática de energia no competitivo (habilidades podem recuperar). Nocaute com vida 0.
- [A] A resolução não depende dos gráficos (o motor roda sem UI; a UI só apresenta `RoundRecord`).

## 8. Energia
- [A] Mínimo 1 por rodada. Reserva = rodadas totais − rodada atual. Máximo investível = energia − reserva. Ex.: R1 com 15 → máx. 12; R4 investe de 1 até tudo.
- [A] Não é obrigatório gastar tudo na R4; sobra de energia desempata.
- [A] Validação autoritativa contra zero, negativo, acima do disponível, reserva, fracionário, consumo duplo e adulteração (`submitAction`).
- [P] Reduções de energia (drenagem) respeitam a reserva. Tetos de recuperação configuráveis por modo.

## 9. Escolhas simultâneas
- [A] Carta + energia secretas; travadas após confirmar; o oponente só vê "confirmado"; revelação quando ambos confirmam ou o tempo acaba; sem revelação parcial; nunca turnos alternados. A `PlayerView` redigida garante isso também para o NPC.

## 10. Ataque, dano e desempates
- [A] Ataque = Poder × (Energia + 1). Poder efetivo é modificado antes; depois modificadores de ataque (origem, habilidade, sinergia, IV, arena) com prioridades, limites e arredondamento explícito; ataque final = max(0, …).
- [A] O vencedor aplica seu dano efetivo; vida = max(0, vida − dano). O perdedor não causa dano convencional.
- [A] Ataques iguais → maior poder **base** → iniciativa (sorteada a cada rodada, registrada, não alternada, não ordena escolhas).
- [A] Após 4 rodadas: mais vida → mais energia restante → empate oficial.
- [P] Nocaute simultâneo por efeitos → empate.

## 11. Habilidades (motor declarativo)
Gatilhos: revelação, vitória, derrota, após a rodada. Condições: primeira/última rodada, rodada anterior vencida/perdida, vida menor/maior, energia investida/restante, aliado na mão/já usado, oponente específico, origem ativa, negação. Efeitos: poder, ataque, ataque %, dano, dano recebido, bloqueio de habilidade, bloqueio de bônus, proteção, cura, ganho de energia, drenagem, veneno, regeneração; com limites mín./máx., duração, chance (exibida ao jogador) e limite por partida. Nenhum código de habilidade fica na interface.

## 12. Ordem de resolução (20 passos)
Implementada exatamente como aprovada; ver `combate-matematica.md §2` (com o arquivo/função de cada passo).

## 13. Aleatoriedade
[A] Só para: sorteio da mão, iniciativa e chances explícitas de habilidade. Cada sorteio é registrado com índice, tipo, contexto, valor e faixa (`rngLog`). A semente só é revelada ao jogador após o fim.

## 14. IVs, evolução, maestria
[A] Contratos preparados (`IvModifiers`, `TrainingModifiers`), **neutros** em toda partida real. A Battle Lab permite "IV de TESTE" rotulado. Nenhuma fórmula, escala ou contagem foi definida (§31).

## 15. Versionamento de balanceamento
[A] Tabela central versionada e congelada (`RULESET`, id + changelog). A partida guarda a referência da versão na criação e recusa ações com outra versão (`RULESET_MISMATCH`). Identidade da unidade (IV original, série, edição, skin, histórico) não é tocada pelo balanceamento.

## 16. NPCs
[A] Partidas ilimitadas; dificuldade escolhida (Fácil, Normal, Difícil, Especialista); personalidades (agressiva, defensiva, econômica, imprevisível, energia, habilidades + equilibrada). A dificuldade vem só da qualidade de decisão; o NPC recebe a própria `PlayerView` (nunca a escolha secreta); sem LLM. Calibração e escada medidas por simulação (relatórios por conjunto de regras em `docs/test-report/sim/<ruleset>/`).

## 17. Ação automática por tempo esgotado
[P] Carta de menor poder base disponível com energia 1 (sempre válida, respeita a reserva, nunca melhor que jogar ativamente). Registrada (`auto`). Ausência repetida (3 automáticas ou 2 seguidas) reduz só a recompensa (×0,5); nenhuma punição definida.

## 18. Recompensas
[A] PvE dá XP; PvP ≈ +25%. Derrota dá XP proporcional ao desempenho. Proteção contra duplicidade (chave `matchId:lado`). [D] Todos os valores absolutos são demonstrativos.

## 19. Máquina de estados
created → validating → drawing → bonuses → intro → selecting ⇄ waiting → revealing → resolving → animating → round_end → (selecting | ko | finished) → rewarded; aborted em deck inválido. Proibido: reutilizar carta, agir após o fim, confirmação duplicada, alterar ação confirmada, resolução dupla, adulteração de atributos (todos com teste).

## 20. Não definido nesta etapa (§31)
Quantidade/escala/distribuição/fórmula de IVs; limites de evolução; fórmulas de XP; maestria; aquisição; raridades estéticas; preços; economia; mercado; leilões; monetização; ranking final; matchmaking; história; eventos; clãs; alianças.
