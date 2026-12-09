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
