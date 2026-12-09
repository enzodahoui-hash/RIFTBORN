# Revisão de segurança — V5 (cliente ligado ao servidor, inventário único)

Data: 2026-12-09 · Escopo: `app/src/net/*`, `app/src/econ-client/host.ts`, `app/src/inventory/units.ts`, `app/src/battle/remoteHost.ts`,
`app/src/screens/{Arena,Login,Welcome,Market,Gallery,Relics,Workshop,Pass,Profile,Ranking}.tsx`, `app/server/{seed,main}.ts`,
`app/scripts/alpha.mjs`, `app/vite.config.ts`. Método: checklist `game-security-auditor` sobre o diff da V5 (complementa `security-review-v4-2.md`).

## Ativos e fronteira de confiança
- Ativos: saldos (créditos, essência, fragmentos), unidades (IV, nível, XP), relicários, anúncios/leilões/ordens/trocas, sessões, resultado de partidas, ranking.
- Fronteira: **todo** valor passa por `POST /api/cmd` (comandos nomeados), `/api/match/*` e `/api/decks`. O navegador só guarda uma **réplica de leitura** (`/api/state`) e o token de sessão.

## O que mudou e por que reduz risco
| Antes (V4) | Agora (V5) |
|---|---|
| Economia inteira rodando no navegador (`run(fn)`), editável pelo jogador | Removida. `exec(nome, input, chave)` só envia a intenção; o servidor valida tipo, faixa, posse, estado e taxa e devolve a réplica |
| Concessões no cliente: "Fontes simuladas" de relicário, "Simular edição de evento", resgate de nível, créditos do passe | **Removidas.** Nível da organização e relicário do tutorial são pagos na liquidação da partida no servidor; créditos do passe ficam rotulados como pendentes e não concedem nada |
| Negociantes simulados (bots) com contas próprias | Removidos. Troca direta só entre contas humanas (`trade.open` recusa outro tipo) |
| Semente de partida escolhida pelo cliente ("Mesma semente") | Removida. Semente CSPRNG do servidor, revelada só depois do fim |
| Recompensa de partida calculada no cliente (`computeRewards` + `applyGrant`) | Removida. A tela mostra `GET /api/match/:id/settlement`, liquidação única no servidor |
| Dois inventários (demo × economia) | Um só: unidades do servidor por `unitId`; decks guardam só `unitId`s próprios e são podados a cada leitura |

## Achados
| ID | Severidade | Descrição | Situação |
|---|---|---|---|
| V5-1 | Média (aceito na Alpha, R5) | Token de sessão em `localStorage`: um XSS poderia lê-lo. Não há HTML de terceiros nem `dangerouslySetInnerHTML` com dado de usuário nas telas revisadas | Aceito para a Alpha local. Produção: cookie `HttpOnly; SameSite=Strict` + CSRF token |
| V5-2 | Baixa | `/api/state` lista **id e nome de todas as contas** (`players`), o que permite enumerar quem existe no servidor | Aceito na Alpha (servidor local). Produção: enviar só os jogadores que aparecem em anúncios/trocas do próprio usuário |
| V5-3 | Baixa | Atrás do proxy do Vite todas as requisições chegam de `127.0.0.1`: o limite de login/cadastro por IP é **compartilhado** entre todos os usuários locais (10 por minuto) | Aceito (uso local). Produção: IP real do proxy confiável, nunca `X-Forwarded-For` cru (o servidor hoje usa só o socket, o que é seguro) |
| V5-4 | Baixa | Senha padrão das contas de teste do `npm run alpha` (`riftborn-alpha`) é conhecida | Só no seed local; sobrescrevível por `RIFTBORN_SEED_PASSWORD`; o seed só roda com `RIFTBORN_SEED=1`. **Nunca** usar em banco compartilhado |
| V5-5 | Informativo | Polling da partida a cada 700 ms + réplica a cada 15 s ≈ 1,5 req/s por aba, abaixo do limite de 8/s por conta | Ok. Muitas abas da mesma conta podem esbarrar no limite (429), sem efeito em valor |
| V5-6 | Informativo | A tela de PvP espelha a visão (p2 → p1) **só na apresentação**; ações levam `round/slot/energy`, e o lado vem da sessão no servidor | Ok |
| V5-7 | Informativo | A migração única dos saves pré-V5 arquiva `econ`, `decks` e `rewards-demo` só neste aparelho e **não envia nada** ao servidor | Ok. O teste e2e passo 0 prova que um save com 99 999 créditos não altera a conta |
| V5-8 | Informativo | `vite dev` passou a escutar só em `127.0.0.1`; o servidor já escutava só em `127.0.0.1` | Ok (V5: "modo local só em localhost") |

Nenhum achado Crítico ou Alto novo. Os riscos aceitos da V4-2 continuam valendo (processo único, sem backup automático, sem teste de carga).

## Testes que cobrem estes pontos
- `tests/alpha-e2e.mjs` (14 passos, navegador real + servidor real): migração sem valor, pacote inicial, deck só com unidades próprias, recompensa de partida do servidor, relicário, venda, compra por outra conta, poda do deck, persistência após recarregar, duas sessões, PvP com recarga no meio.
- `tests/server/server.test.ts` (15): idempotência, posse, partidas, liquidação única, anti-farm, trocas, poda de decks.
- `tests/meta.mjs`: perfil sem botão de resgate; passe não concede créditos.

---

## Adendo V5-4 (2026-12-09): missões, calendário de login, passe e campanha no servidor

**Escopo:** `app/src/meta/quests.ts`, `app/src/meta/campaign.ts` (tabelas puras), `app/server/quests.ts`, ganchos em `app/server/match.ts` (liquidação), rotas `/api/quests`, `/api/quests/claim`, `/api/campaign`, `/api/campaign/start`, faucet `grantQuestReward` em `app/src/economy/inventory.ts`.

**Novas fontes de valor:** missões diárias/semanais/mensais, conquistas, calendário de login, trilha gratuita do passe, recompensa de 1ª conclusão de capítulo.

**Controles:**
- O cliente só **nomeia** o que quer resgatar (`mission` + id, `login`, `pass` + nível). Quantidades vêm das tabelas versionadas do servidor.
- O progresso vem apenas de partidas **liquidadas pelo servidor** (dentro da mesma transação da liquidação). Partidas abortadas e quem abandona não contam.
- Cada pagamento usa uma chave **derivada** (`quest:<período>:<missão>:<conta>`, `ach:…`, `login:<n>:…`, `pass:s<T>:<nível>:…`, `camp:<capítulo>:…`) no ledger idempotente. O faucet recusa chave sem prefixo conhecido ou que não termine na conta, e tem tetos rígidos (créditos ≤ 2000, essência ≤ 200, fragmentos ≤ 50 por resgate).
- Resgate + marcação no documento da conta acontecem na **mesma transação** (`world.mutate` + `extra`). Teste com dois resgates paralelos: exatamente um paga.
- A dificuldade do encontro de campanha vem do conteúdo, não do cliente. Encontros só abrem em ordem.

| ID | Severidade | Descrição | Situação |
|---|---|---|---|
| V5-9 | Média | **Farm de XP de passe contra NPC.** Cada partida legítima dá 20 XP de passe | Mitigado: partidas contra NPC só dão XP de passe enquanto ainda pagam créditos (20 por dia). Total da trilha limitado a 50 níveis por temporada |
| V5-10 | Média (aceito na Alpha) | **Missões de vitória contra NPC fácil.** "Vencer 2/8/30" aceita vitórias contra NPC | Aceito: limitado por período. Revisar com a simulação de economia (INCONCLUSIVO) |
| V5-11 | Média (aceito na Alpha) | **"20 bases novas no mês" comprável no mercado.** Dá para comprar bases comuns baratas e resgatar o relicário lendário mensal | Limitado a 1 por mês. Proposta: contar só bases obtidas por relicário/campanha. Decisão de economia pendente |
| V5-12 | Baixa | **Conquista "Primeira negociação" com conta própria.** Uma venda entre duas contas da mesma pessoa vale 100 créditos, uma vez | Aceito. Vendas marcadas como suspeitas não contam |
| V5-13 | Baixa | **Calendário de login usa dia UTC.** Para quem está no Brasil, o "dia" vira às 21h | Aceito. Fuso por conta fica para depois |
| V5-14 | Informativo | **Mecânicas dos chefes não aplicadas.** O chefe é um NPC comum, o que facilita a recompensa de capítulo | Rotulado na tela. Pendente no motor de combate |

Nenhum achado Crítico ou Alto.

**Testes:** `tests/server/quests.test.ts` (5) e `tests/alpha-e2e.mjs` passos 13–14 (navegador real).

---

## Adendo V5-5 (2026-12-09): clãs no servidor

**Escopo:** `app/src/meta/clanV5.ts` (regras puras), `app/server/clans.ts` (único dono das tabelas `clans` e `clan_members`, migração 4), rotas `GET /api/clans`, `GET /api/clan`, `POST /api/clan/action`, ganchos na liquidação de partidas e no resgate de missões, documento `social` (lista de bloqueio).

**Nova fonte de valor:** 3 missões semanais de clã (100 partidas, 50 vitórias, 20 encontros de campanha), 150 créditos por membro, valores **provisórios**.

**Controles:**
- Um clã por conta, garantido pela chave primária de `clan_members` e não só pelo código.
- Toda operação usa a conta autenticada; permissões conferidas pelo núcleo puro (`can`, hierarquia de cargos). Gravação com versão otimista: uma escrita concorrente é recusada em vez de sobrescrever.
- Os contadores semanais só sobem em partidas **liquidadas pelo servidor** (mesma transação da liquidação) e em missões resgatadas. O cliente não informa progresso.
- Resgate com chave derivada `clan:<semana ISO>:<missão>:<conta>` no ledger idempotente; marcação no documento do clã na mesma transação. Teste com 4 resgates paralelos: exatamente um paga 150.
- Para receber, o membro precisa de **5 atividades próprias** na semana (evita entrar no fim da semana só para coletar).
- Expulsão, banimento, cargos, transferência e tomada de liderança ficam no log de auditoria.
- Transferência de liderança em duas etapas (o alvo aceita). Tomada só com o líder inativo há 30 dias, e só pelo oficial ativo (≤ 7 dias) mais antigo.
- Chat: 280 caracteres, links bloqueados, 5 mensagens por minuto, ocultação por moderador, denúncia e bloqueio pessoal. O Preact escapa todo texto (sem HTML injetado).
- Territórios, guerras e alianças respondem `FEATURE_DISABLED` no servidor.

| ID | Severidade | Descrição | Situação |
|---|---|---|---|
| V5-15 | Média (aceito na Alpha) | **Clã de contas alternativas.** Um grupo de contas da mesma pessoa pode cumprir as 3 missões e cada conta recebe até 450 créditos por semana | Limitado pelo teto diário de partidas NPC com créditos e pela atividade mínima. Proposta: exigir idade mínima de conta/clã ou contar só partidas PvP. Decisão de economia pendente |
| V5-16 | Baixa | **Convites sem limite por remetente.** Quem tem permissão de convite pode convidar qualquer usuário | Aceito: o convite só aparece para o convidado e não move valor. Limite por hora fica para depois |
| V5-17 | Baixa | **IDs de conta visíveis aos membros.** `GET /api/clan` devolve o id interno de cada membro (usado para bloquear/expulsar) | Aceito: o id não dá acesso a nada sem a sessão |
| V5-18 | Informativo | **Moderação sem painel.** Denúncias ficam no clã e no log de auditoria; não há fila global de moderação | Pendente para antes de abrir ao público |

Nenhum achado Crítico ou Alto.

**Testes:** `tests/server/clans.test.ts` (5: permissões e um clã por conta, chat, resgate paralelo, tomada de liderança, partida liquidada) e `tests/meta.mjs` (clã criado no servidor, sobrevive ao recarregar, missões bloqueadas sem progresso).

---

## Adendo V5-6 (2026-12-09): torneios no servidor

**Escopo:** `app/src/meta/tournament.ts` (regras puras), `app/server/tournaments.ts` (único dono da tabela `tournaments`, migração 5), rotas `GET /api/tournaments`, `GET /api/tournaments/:id`, `POST /api/tournaments/:id/{join,leave,checkin}`, gancho na liquidação de partidas, `Matches.startTournamentGame`.

**Nova fonte de valor:** prêmios 500/250/100 créditos (campeão, vice, semifinalistas), **provisórios**.

**Controles:**
- O servidor mantém sempre um torneio aberto de 8 e um de 16; jogadores não criam torneios. Um torneio ativo por conta.
- O deck é validado na inscrição e de novo a cada partida; deck que deixou de ser válido (unidade vendida) perde o confronto.
- Sementes: MMR do servidor; empates desfeitos pelo CSPRNG do servidor.
- As partidas são PvP reais do runtime autoritativo (escolhas secretas até a revelação). Partidas de torneio dão XP, **não créditos** nem bônus de 1ª vitória, e não mexem no rating.
- W.O. depois de 10 min sem check-in, conferido pelo relógio do servidor.
- Prêmio com chave derivada `tourn:<torneio>:<lugar>:<conta>` (idempotente). Só para quem jogou ao menos uma partida (avançar só por W.O. não paga) e no máximo um prêmio por conta por semana ISO; o limite é conferido de novo imediatamente antes de cada pagamento.
- A visão pública não expõe decks nem MMR dos outros jogadores.

| ID | Severidade | Descrição | Situação |
|---|---|---|---|
| V5-19 | Média (aceito na Alpha) | **Torneio de contas alternativas.** 8 contas da mesma pessoa, com desistências combinadas, rendem até 950 créditos por semana | Limite semanal por conta e "jogou ao menos uma partida". Proposta: idade mínima de conta, exigir partidas com 2+ rodadas, detecção de contas ligadas. Decisão pendente |
| V5-20 | Baixa | **Desistência precoce conta como partida jogada** para o requisito do prêmio | Aceito na Alpha; entra na proposta acima |
| V5-21 | Baixa | **Inscrição que trava o torneio.** Quem se inscreve e some só sai por W.O. (10 min por rodada) | Aceito |

Nenhum achado Crítico ou Alto.

**Testes:** `tests/meta/tournament.test.ts` (4), `tests/server/tournaments.test.ts` (2: torneio completo de 8 com 2 partidas jogadas inteiras, prêmios exatos, idempotência e limite semanal; W.O. sem prêmio).


---

## Adendo V5-7 (2026-12-09): mecânicas dos chefes

**Escopo:** `src/combat/bosses.ts`, `resolve.ts` (fonte `boss`), `server/match.ts` (`startCampaign`).
- A mecânica é escolhida pelo servidor a partir do encontro; o cliente não envia nem escolhe mutadores.
- Mutadores são públicos (texto da regra) e não revelam escolhas ocultas; `PlayerView` só ganha `mutators` e `perMatchUses`.
- Sem nova fonte de valor: a recompensa do encontro continua a da campanha, paga uma vez.
- Achados: nenhum. Risco de design (não de segurança): dificuldade alta com deck inicial (ver simulação).

---

## Adendo UR-1 (2026-12-09): baú inicial sorteado

- Sorteio feito em `grantStarterPack` com o RNG autoritativo do servidor (`draw`), dentro da mesma operação idempotente do cadastro: repetir o pedido devolve as mesmas 8 cartas; não há como "rolar de novo" pelo cliente.
- O cliente só revela o que já está salvo; a animação não decide nada. O marcador "baú visto" fica no navegador e não tem valor.
- Teto: no máximo 1 rara; épica/lendária/mítica impossíveis (`BAD_INPUT` se a tabela for mal configurada).
- Risco aceito (já existente): contas múltiplas permitem "farmar" baús em busca de rara. Valor baixo (rara ≈ preço de referência de mercado modesto) e taxas/limites de mercado já se aplicam. Sem achados críticos ou altos.

---

## Adendo UR-2 (2026-12-09): Fúria

- Entrada nova `fury` na ação: o servidor aceita só booleano, recusa se o modo não tiver Fúria e soma o custo à energia antes de checar saldo e reserva. Não há caminho para gastar mais energia que a disponível.
- Informação oculta: a escolha de Fúria fica em `pending` e só sai em `myPending` para o próprio jogador; o teste `opponent Fury stays hidden until the reveal` cobre isso.
- Idempotência: repetir o mesmo `actionId` com Fúria diferente é recusado (`DUPLICATE_ACTION`).
- Não toca em moedas ou itens. Sem achados críticos ou altos.
