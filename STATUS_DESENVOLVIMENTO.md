# RIFTBORN — Status de desenvolvimento (V5)

Atualizado em 2026-12-09 (após V5-4). Backup pré-V5: `/home/user/backups/riftborn-backup-20261209.bundle` (git bundle) e o ZIP em `/home/user/backups/`.

## V5 — situação atual (prevalece sobre as seções antigas abaixo)

- **VIS-1 (identidade visual):** feito no shell, Início, Coleção (3 colunas), Arena imersiva e tema geral. Clãs, Ranking, Passe, Perfil, Oficina, Mapa e Campanha só herdam o tema; ainda sem layout dedicado.

| Área | Estado | Evidência |
|---|---|---|
| Rodar com um comando (`npm run alpha`: migração + seed idempotente + servidor + cliente) | **Testada** | Executado em 2026-12-09: seed criou `alpha1`/`alpha2`; 2ª execução não duplicou; login pelo proxy ok. Guia: `COMO_RODAR.md` |
| Login e cadastro no cliente | **Testada** | `tests/alpha-e2e.mjs` passos 1, 8, 11 |
| Inventário único (unidades do servidor por `unitId` em Coleção, Decks, Arena, Galeria, Mercado, Oficina, Relicários, Inspeção, Início, Perfil) | **Testada** | e2e passos 4–10. `demo/units.ts` só sobra como visual de cartas do NPC/vitrine |
| Decks no servidor (só `unitId` próprios; podados ao vender/trocar/descartar; unidade travada não entra) | **Testada** | e2e passos 2, 5, 9; `tests/server` |
| Migração única dos saves locais pré-V5 (arquivados, nunca viram valor) | **Testada** | e2e passo 0 |
| Partida contra NPC pelo servidor, recompensa e XP de unidade calculados no servidor | **Testada** | e2e passos 3 e 6 |
| Tutorial (pacote inicial → 1ª partida → relicário do tutorial) | **Testada** | e2e passos 1–4 |
| Mercado entre contas reais (anúncio, compra, taxa 5%, posse atualizada) | **Testada** | e2e passos 7–9 |
| Leilão, ordens de compra e troca direta entre contas pela interface | **Implementada** | Comandos testados em `tests/server`; telas convertidas, **sem teste de navegador próprio** |
| PvP casual com reconexão (recarregar no meio e retomar) | **Testada** | e2e passo 12 |
| PvP ranqueada + tela de ranking do servidor | **Implementada** | Ranking/Elo testados em `tests/server`; a fila ranqueada usa o mesmo caminho do casual, sem e2e próprio |
| Missões diárias/semanais/mensais, conquistas e calendário de login no servidor | **Testada** | `tests/server/quests.test.ts`; e2e passo 13. Falta a alternativa mensal "30 partidas com origens diferentes" |
| Passe da temporada: trilha gratuita de 50 níveis no servidor | **Testada** | `tests/server/quests.test.ts`; `tests/meta.mjs`. Trilha premium desligada (sem compra) |
| Campanha T1 "A Primeira Ruptura": 7 regiões × 3 capítulos × 3 encontros, ordem obrigatória, recompensa única por capítulo | **Testada** | `tests/server/quests.test.ts`; e2e passo 14 |
| Campanha: mecânicas dos chefes, diálogos/escolhas, prólogo narrativo, campanha avançada mítica, votação semanal | **Não iniciada** | Rotulado na tela; lore não aprovado não foi inventado |
| Clãs e torneios no servidor | **Não iniciada** | Telas continuam locais e rotuladas "Local · não ligado ao servidor"; não concedem valor |
| Fontes de fragmentos Eclipse (V5 §3; já pagam: missão semanal de origens e capítulo 3 da campanha), desbloqueio de regiões por nível, teto de 10 min no anti-snipe | **Não iniciada** | Parâmetros em `ECONOMIA.md` |
| Simulações V5 (10 mil partidas, economia de 90 dias) | **Não iniciada** | Veredito: INCONCLUSIVO |
| Backup/restauração do banco SQLite | **Não iniciada** | Só existe backup do repositório (bundle + ZIP) |
| Estética V3 (molduras, Neo Arena etc.) | **Em desenvolvimento** (parado) | Depois da integração, pela ordem da V5 |

> Histórico (V4): o texto abaixo descreve a auditoria de 2026-12-08, quando o cliente ainda rodava a economia no navegador.

**Classificação usada:**
- **Não iniciada**
- **Em desenvolvimento**
- **Provisória**: funciona, mas usa dados ou parâmetros não aprovados.
- **Implementada**: o código existe e funciona, mas sem teste automatizado suficiente.
- **Testada**: há teste automatizado verde, com a evidência citada.
- **Bloqueada**: o bloqueio específico vem registrado.

Uma interface existir não conta como funcionalidade concluída.

## 0. Resumo honesto da auditoria (2026-12-08)

| Área | Estado real |
|---|---|
| **Onde roda** | Tudo roda **no navegador**. Os núcleos de regras (combate, economia, meta) são puros e testados, mas são executados por "hosts locais" dentro do cliente. **Não existe servidor, banco de dados, autenticação nem multiplayer online.** |
| **Persistência** | `localStorage` (`conclave.v0.*`). O jogador consegue editar os próprios dados; nada tem valor real. |
| **Contas** | **Não iniciada.** "Fundação da organização" é só um perfil local. |
| **Inventário** | **Conflito crítico.** Há dois inventários paralelos: `demo/units.ts`, gerado por semente, alimenta Coleção, Decks, Arena, Inspeção, Perfil e Início; o host de economia (`econ-client/host.ts`) alimenta Galeria, Mercado, Relicários e Oficina. Uma unidade obtida num relicário **não** chega a decks nem à arena. |
| **Elenco** | O motor de combate (r0.3.0-exp) tem os 10 da Ordem do Eclipse oficiais e 12 personagens legado. O catálogo de arte tem os 70 candidatos do pacote, e eles **coincidem exatamente** com o elenco oficial da V4 (nomes, origens, raridades). Faltam atributos e habilidades dos outros 60. |
| **Combate** | O motor está fiel às regras da V4: deck 8, 25★, 4 cartas sem reposição, 15/15, 4 rodadas, 15 s, energia mínima 1 com reserva, `ataque = poder × (energia+1) + mod`, desempate por poder base e depois iniciativa, sem Fury, bônus de origem com 2+ distintos. A autoridade existe **só em processo local**. |
| **Duplicidades** | `Collection` × `Gallery`, `Recruit` (demo, sem economia) × `Relics` (economia real local), `Roster` × catálogo. Ainda existem `demo/world.ts` (timeline, vendedores fictícios) e o tema legado de 6 origens antigas. |

## 1. Matriz por funcionalidade

### Elenco e conteúdo
| Funcionalidade | Estado | Evidência / bloqueio |
|---|---|---|
| 70 personagens com id permanente, nome, origem, raridade e estrelas | **Provisória** | `assets/riftborn.generated.ts` traz os 70; raridade e estrelas vêm do pacote. Status "candidato" até a V4-1. |
| Atributos e habilidades dos 10 do Eclipse | **Testada** | `combat/content.ts`; `tests/combat/eclipse.test.ts` |
| Atributos e habilidades dos outros 60 | **Não iniciada** | V4-1: propostas provisórias em arquivo de configuração |
| Bônus de origem das 6 origens sem elenco | **Não iniciada** | V4-1 |
| História e lore dos personagens | **Bloqueada** | Nenhum texto aprovado; aparece como "pendente", nunca inventado |
| Full Arts | **Provisória** | 9 aprovadas ou validadas, 1 em validação (Taro), 60 com arte de candidato não selecionada. Ver PENDENCIAS_ASSETS.md |

### Combate
| Funcionalidade | Estado | Evidência / bloqueio |
|---|---|---|
| Motor de regras puro (rodadas, energia, desempates, resultado) | **Testada** | 70 testes em `tests/combat` |
| Sistema modular de habilidades (gatilhos, condições, efeitos, prioridade) | **Testada** | `combat/resolve.ts`, pipeline com 15 etapas determinísticas |
| Limites de habilidades por raridade (1/1/2/2/3/3) | **Testada** | `validateRuleset` (`MAX_ABILITIES`) |
| IA de NPC com dificuldades | **Implementada** | `combat/ai.ts`, perfis de NPC |
| Jogada automática ao expirar o tempo | **Testada (servidor)** | Cronômetro do servidor (`advance`/`tick`), teste "cronômetro…"; também no host local |
| Servidor autoritativo e reconexão online | **Testada (servidor)** | `app/server/match.ts`: visão redigida por lado, reconexão por `GET /api/match/:id`, estado persistido a cada passo. Testes "partida NPC", "PvP" e "cronômetro". O cliente ainda não está ligado (V4-3). |
| Registro completo das partidas | **Implementada** | Log de eventos no host local e replays em `meta/ranked.ts` |
| Tela Neo Arena (ref 03) | **Em desenvolvimento** | Visual antigo; reformulação na ordem visual |

### IVs e progressão de unidades
| Funcionalidade | Estado | Evidência / bloqueio |
|---|---|---|
| IV 0–15 em 3 componentes, %, perfeito e zero | **Testada** | Economia: `createUnit`, testes de relicário |
| Proveniência, data e histórico de unidade | **Implementada** | Ledger e histórico da economia local |
| 5 níveis competitivos e XP por unidade | **Provisória (testada)** | `grantMatchReward` dá XP às 4 cartas sorteadas; limiares em `ECON_CONFIG.unitProgress` (proposta). O **efeito do nível em combate não foi definido** (neutro). `tests/economy/v4-faucets.test.ts` |
| Maestria cosmética ilimitada | **Provisória (testada)** | Conta acima do nível 5, sem efeito em combate. Mesmo teste |

### Relicários, míticos, oficina e economia
| Funcionalidade | Estado | Evidência / bloqueio |
|---|---|---|
| 5 relicários de recrutamento (3/4/5/7/10, ao menos 1 personagem) e relicário cosmético | **Testada** | `tests/economy/relics.test.ts` |
| Sorteio com tabela configurável, idempotência, ledger de dupla entrada | **Testada** | 54 testes de economia |
| Chance de mítico "extremamente rara" | **Provisória** | Hoje o Eclipse dá **10%** por unidade. Revisar e simular na V4-1 e V4-economia |
| Mítico não fabricável e sem revenda no mercado | **Testada** | `tests/economy/mythic-rules.test.ts` (econ-0.6.0-exp) |
| Mítico por campanha difícil | **Não iniciada** | |
| Oficina: 3 fragmentos quaisquer viram skin aleatória; 1 fragmento + essência vira a skin específica | **Testada** | `tests/economy/cosmetics.test.ts` |
| Mercado: compra imediata, anúncios, leilões, ordens | **Testada** | `tests/economy/market.test.ts` (local) |
| Trocas diretas, gráficos e volume, taxas | **Implementada / parcial** | Trocas no núcleo; gráfico depende de histórico real, nunca fictício |
| Proteção contra contas alternativas e manipulação de preços | **Em desenvolvimento** | Já existe: contas reais no servidor, `related()` e preços de referência no núcleo, anti-farm por desistência e teto NPC. Falta: detecção de contas ligadas por dispositivo/IP |

### Meta (módulos 08–12)
| Funcionalidade | Estado | Evidência / bloqueio |
|---|---|---|
| Temporadas de 90 dias, eventos, votações, arquivo | **Testada (local)** | `tests/meta/meta.test.ts` |
| Nível ilimitado da organização e missões acumuláveis | **Testada (local)** | idem |
| 8 rankings e escada | **Em desenvolvimento** | Servidor: fila por habilidade (janela de MMR que cresce), Elo e ranking `/api/ranking`, testados. Só **1 escada** (ranqueada imperial) é online; as outras 7 seguem locais |
| Torneio | **Testada (servidor)** | V5-6: 8/16, MD3 com PvP real, W.O., prêmios com limite semanal. `tests/server/tournaments.test.ts`, `tests/meta/tournament.test.ts` |
| Replays, espectador com redação | **Testada (local)** | `tests/meta/meta.test.ts` |
| Passe gratuito e premium só cosmético, loja | **Trilha gratuita no servidor** | V5-4: 50 níveis com resgate no servidor. Premium e loja: pagamentos desativados (`PAYMENTS_DISABLED`) |
| Clãs (50 membros, cargos) | **Testada (servidor)** | V5-5: fundar, pedir/aprovar, convites, cargos, expulsão auditada, transferência em 2 etapas, tomada após 30 dias, chat moderado, missões semanais (150 créditos, provisório). `tests/server/clans.test.ts` (5) e `tests/meta.mjs`. Territórios/guerras/alianças desligados |
| Mapa das 7 regiões com Ilha das Sombras separada | **Testada** | `tests/meta/world.test.ts` e tela `#/map` |
| Campanhas regionais, chefões, diálogos | **Parcial (servidor)** | V5-4: T1 com 7 regiões e 63 encontros no servidor, recompensa única por capítulo. Mecânicas dos chefes e diálogos pendentes |

### Infraestrutura
| Funcionalidade | Estado | Evidência / bloqueio |
|---|---|---|
| Banco de dados e migrações | **Testada** | `node:sqlite`, `server/db.ts` com 3 migrações versionadas só para frente. Teste "migrações…" |
| Autenticação e sessões | **Testada** | scrypt, token com hash, expiração. Teste "cadastro…". Cliente sem tela de login (V4-3) |
| Rate limit, logs, backups | **Parcial** | Rate limit testado; `audit_log` e `ledger_journal` no banco. **Backup e restauração não implementados nem ensaiados** |
| Painel administrativo com auditoria | **Em desenvolvimento** | Só `GET /api/admin/audit` (papel admin, leitura auditada). Falta a interface e as concessões com regra de duas pessoas |
| Pagamentos reais | **Bloqueada por regra** | Só sandbox até aprovação do fluxo financeiro |

### Visual (ordem da V4 §17)
| # | Tela | Estado |
|---|---|---|
| 1 | Menu principal | **Implementada.** Camadas conforme ref 01; Aurel e Zeca com arte pendente |
| 2 | Cartas e molduras | **Em desenvolvimento** |
| 3–4 | Neo Arena e arenas | Não iniciada (fundos V3 já catalogados) |
| 5 | Mapa | **Implementada** (composição a partir dos fundos; mapa sem UI pendente) |
| 6–14 | Câmara, Inventário, Coleção, Decks, Mercado, Oficina, Perfil, Clãs, Passe | Visual antigo; ainda não reformuladas |

## 2. Conflitos entre versões e como foram resolvidos

| Conflito | Resolução |
|---|---|
| **Limite de 45 personagens (V1/V2) × 70 (V4)** | A V4 prevalece. Os 70 candidatos do pacote são promovidos a elenco oficial; a lista coincide nome a nome. |
| **"Don Marfim" (arquivo do pacote) × "Dom Marfim" (adendo V3 e V4)** | Exibir **Dom Marfim**. O id permanente `don-marfim` não muda. |
| **CLAUDE.md proibia inventar atributos e habilidades, fórmulas de XP/maestria, matchmaking online e escolha de stack sem ADR aprovado** | A V4 pede explicitamente propostas provisórias configuráveis, progressão de unidades, multiplayer e infraestrutura "sem aguardar aprovação". Registrado nos ADRs 0010 (backend) e 0011 (elenco e propostas). As propostas ficam marcadas como **provisórias**; lore continua sem ser inventado. |
| **Emblemas de origem: prancha V2 × ref 01 × ref 05** | As referências divergem entre si (por exemplo, Ferrum aparece como tridente na V2 e engrenagem na ref 05; Desvio como coroa na V2 e raio na ref 05). Mantidos os recortes V2 até haver definição. Ver PENDENCIAS_ASSETS.md. |
| **Mítico no Relicário Eclipse a 10% × "sorte extremamente rara"** | Parâmetro a revisar com simulação. Não alterado sem evidência (regra 5). |
| **Dois inventários (demo × economia)** | Unificar sobre a economia (fonte única de dados) como pré-requisito do Alpha. |
| **12 personagens legado** | Continuam arquivados (ADR 0007), fora do elenco de lançamento. |

## 3. Próximos passos (ordem de execução)

1. **V4-1:** elenco de 70 oficial com propostas provisórias configuráveis, ruleset r0.4.0-exp e simulação.
2. ~~**V4-2:** servidor autoritativo com SQLite, contas, migrações, idempotência e rate limit~~ (feito, ver `docs/reviews/security-review-v4-2.md`).
2b. **V4-3:** cliente ligado ao servidor (login, inventário único da economia em Coleção, Decks e Arena, partidas pela API); backup e restauração.
3. **Visual 2–14** na ordem da §17, com screenshots e comparação lado a lado.
4. Simuladores (§20), painel administrativo e critérios do Alpha (§22).
