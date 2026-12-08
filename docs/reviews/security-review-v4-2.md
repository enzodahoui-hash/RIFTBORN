# Revisão de segurança — V4-2: servidor autoritativo (`app/server/`)

Data: 2026-12-08. Método: checklist do `game-security-auditor` aplicado ao código do servidor, revisado internamente. **Não houve auditoria externa nem teste de invasão.** O ambiente é local e **não é produção**.

## Escopo e ativos
- **Ativos:** contas e sessões; saldos (créditos, fragmentos, essência); unidades, cosméticos e relicários; resultado e informação oculta das partidas; rating; log de auditoria.
- **Atores:** jogador honesto; trapaceiro com cliente modificado; farmador com várias contas; insider com acesso ao banco.
- **Fronteira de confiança:** toda requisição HTTP em `/api/*`. O cliente é hostil.

## Controles implementados (com teste)
| Controle | Onde | Teste (`tests/server/server.test.ts`) |
|---|---|---|
| Senha com scrypt e sal por conta; comparação em tempo constante; o scrypt roda mesmo para usuário inexistente | `auth.ts` | "cadastro: senha nunca armazenada em claro…" |
| Token de 32 bytes aleatórios; só o SHA-256 vai para o banco; expira em 7 dias | `auth.ts` | idem |
| Mensagem de erro idêntica para usuário inexistente e senha errada | `auth.ts` | idem |
| Comandos de valor só por registro nomeado. Faucets (pacote inicial, recompensa de partida, nível) **não** ficam acessíveis pela rede; `__proto__` e `constructor` são rejeitados | `econ.ts COMMANDS` | "comando idempotente…" |
| Idempotência por (conta, chave): a mesma chave devolve o mesmo resultado, inclusive falhas; chave reutilizada com outra entrada dá `IDEMPOTENCY_CONFLICT`; a opKey do núcleo leva a conta como prefixo | `econ.ts` | idem |
| Dono verificado em cada objeto (IDOR) | núcleo da economia | "IDOR…" |
| Atomicidade: estado, comando e diário gravados numa só transação, com versão otimista; se a gravação falha, o estado é recarregado do disco | `econ.ts persist` | "persistência…" |
| Compras concorrentes da mesma oferta resultam em exatamente uma venda | núcleo + serialização | "concorrência…" (ver risco R1) |
| Partida: lado e ruleset vêm do servidor; campos extras do cliente (`side`, `attack`) são ignorados; rodada e energia são validadas pelo motor | `match.ts act` | "partida NPC…" |
| A escolha do oponente nunca vaza antes da revelação; espectador sem pendências; semente revelada só no fim | `viewFor` | "PvP…" |
| Liquidação única por partida: chave `match:<id>:<conta>` mais a flag `settled` gravada na mesma transação | `match.ts settle` | "partida NPC…" e "cronômetro…" |
| Cronômetro no servidor com jogada automática mínima | `match.ts advance` | "cronômetro…" |
| Limite de corpo (32 KiB), JSON inválido, rate limit por IP (login/cadastro) e por conta (API e comandos) | `http.ts` | "limites…" |
| Derrota ranqueada nunca custa créditos | `grantMatchReward` | "PvP…" e `tests/economy/v4-faucets.test.ts` |

## Achados

| ID | Severidade | Descrição | Situação |
|---|---|---|---|
| V42-1 | **Alta** | **Farm por desistência.** Desistir encerrava a partida como "concluída" e pagava recompensa de derrota (NPC) ou de vitória ao parceiro (PvP com conta combinada). Era repetível por bot. | **Corrigido.** Quem desiste nunca recebe; desistência antes de 2 rodadas resolvidas não paga ninguém e não altera rating. Teste "anti-farm…". |
| V42-2 | Média | Partidas NPC rápidas como fonte infinita de créditos. | **Mitigado.** Teto diário (UTC) de 20 partidas NPC com créditos (`npcDailyCreditMatches`, provisório). O XP continua. Teste "anti-farm…". |
| V42-3 | Média | **D-S2 do bloco D.** O nível da organização vinha do cliente. | **Corrigido no caminho do servidor.** O XP da organização é calculado e guardado no servidor, e os níveis são concedidos por ele mesmo. O host local antigo continua inseguro até o cliente migrar. |
| R1 | Média (risco aceito no Alpha) | A serialização das operações depende de um único processo Node: os comandos são síncronos no event loop e a versão otimista do mundo detecta escrita concorrente. Com mais de um processo, o estado em memória não seria compartilhado. | Documentado no ADR 0010. Escalar exige trocar o documento único por linhas com bloqueio. |
| R2 | Média | O rate limit por IP usa o endereço do socket. Atrás do proxy do Vite, todos os jogadores aparecem como 127.0.0.1 e dividem o limite de login. | Aceitável em dev. Em produção, ler `X-Forwarded-For` só de proxy confiável. |
| R3 | Média | O scrypt é síncrono (cerca de 50 ms) e pode virar CPU-DoS no login. | Mitigado pelo rate limit. Em produção, usar versão assíncrona ou worker. |
| R4 | Baixa | Unidades não ficam travadas durante a partida. Uma unidade vendida no meio da partida termina a partida e não recebe XP (filtro na liquidação). | Aceito. Avaliar trava `match` na V4-3. |
| R5 | Média | O token ficará no `localStorage` quando o cliente migrar, exposto a XSS. | Pendente: avaliar cookie `HttpOnly` + `SameSite=Strict` com proteção CSRF ao integrar o cliente. |
| R6 | Baixa | O papel `admin` só pode ser dado direto no banco. O painel admin é apenas leitura do log, e cada leitura é auditada. | Painel completo com regra de duas pessoas para concessões: pendente. |
| R7 | Info | IVs continuam **neutros** em combate no servidor, porque a curva IV→combate não foi aprovada. | Coerente com a regra 3. |

## Não verificado
- Carga real e concorrência entre processos.
- Fuzzing das rotas.
- Restauração de backup do arquivo SQLite. O procedimento ainda não foi escrito nem ensaiado.
- Revisão de dependências: não há dependências novas além de `@types/node`.
