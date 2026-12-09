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
