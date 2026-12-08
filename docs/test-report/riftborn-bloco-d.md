# RIFTBORN — Bloco D: módulos 08–12 (história, progressão, ranking, torneios, replays, monetização cosmética, clãs)

Data: 2026-12-08. Decisão: ADR 0009. Ficha: `docs/game-design/systems/meta.md`. Perguntas novas: R16–R18.
**Tudo aqui é demonstração local**: sem servidor, sem multiplayer online, sem pagamento, sem valor real.

## O que mudou
- **Núcleos puros** (`app/src/meta/`, configuração `meta-0.1.0-exp`): seasons, progression, ranked (inclui torneio, replay e espectador), pass (inclui a loja), clans e ladderSim.
- **Economia** (`economy/inventory.ts`): duas novas fontes de créditos e relicários.
  - `grantLevelReward(player, level)`
  - `grantPassCredits(player, season, tier)`
  - Quantias recalculadas das tabelas e chave idempotente derivada no núcleo.
- **Cliente**
  - `meta-client/store.ts`: estado local. O fim de partida da Arena grava o replay e atualiza a escada de treino, idempotente por `matchId`.
  - `meta-client/ui.tsx`: emblema de faixa V2 nunca ampliado, mais etiquetas "Local · demo" e "Indisponível".
- **Telas**
  - **Ranking**: escada com os 8 emblemas V2, classificação com bots simulados, histórico, torneio e replays.
  - **Missões**: banco acumulável e calendário cumulativo; as missões em si continuam demo.
  - **História**: temporada, eventos-modelo, votação com regra real, arquivo com a lore do protótipo marcada como Legado, mapa V2.
  - **Perfil**: nível real a partir do XP, resgate de níveis pela economia e desbloqueios.
  - **Passe**: gratuito/premium, loja cosmética e assinatura, com "pagamentos desativados".
  - **Clãs**: fundar, buscar, membros simulados, cargos, chat e flags desligadas.
- **Cabeçalho**: o nível fictício "12 · 340/800" deu lugar ao nível real calculado pelo XP.
- **Menu principal**: "Escada Ranqueada — Treino local vs NPC" e "Clãs — Local · demo" passam a abrir as telas. Antes eram itens desativados.
- **Rotas novas**: `#/pass` e `#/clans`. "Clãs" saiu da lista de módulos reservados.

## Testes (executados nesta sessão)
| Suíte | Resultado |
|---|---|
| `npm run test:meta` (novo) | 21/21 |
| `npm run test:economy` (+4 da fonte de progressão/passe) | 52/52 |
| `npm run test:combat` | 70/70 |
| `npm run test:riftborn` | 14/14 |
| `tsc --noEmit` | limpo |
| `tests/meta.mjs` (novo, desktop + Pixel 7) | 64/64 |
| `tests/flows.mjs` (votação reescrita para a nova regra) | 31/31 |
| `tests/battle.mjs` | 22/22 |
| `tests/riftborn.mjs` (verificação do menu atualizada) | 103/103 |
| `tests/economy.mjs` | 54/54 |
| `tests/e2e.mjs` (+ `/pass`, `/clans`) | 80 rota×viewport; 0 erros de console; 0 overflow; 0 controles sem rótulo; 20 alvos pequenos, todos pré-existentes (inspect/decks/settings/lab) |

**Testes antigos alterados por mudança intencional de comportamento:**
- **flows**: a votação agora exige nível 3, fica na aba "Votações" e mostra só a contagem local. Antes mostrava percentuais com totais fictícios.
- **riftborn**: o menu deixou de ter modos desativados; a verificação passou a ser "nenhum modo desativado é link" e "escada e clãs rotulados como locais".

Capturas: `docs/test-report/screenshots/riftborn-d/` (ranking, torneio, perfil, mapa, passe e clãs; desktop e mobile).

## Simulação da escada (evidência, R16)
- Comando: `node scripts/ladder-sim.ts 1000 20 2027`.
- Modelo **sintético**: habilidade oculta ~ N(1000, 200) e P(vitória) por expectativa Elo. Não usa o motor de combate.
- IC 95% por t de Student entre 20 réplicas.

| Cenário | Spearman rank×habilidade | Pontos médios | Faixa mais alta com >0,1% |
|---|---|---|---|
| 60 partidas | 0,863 [0,860–0,867] | 193 | Iniciante (4,3%) |
| 200 partidas | 0,946 [0,944–0,948] | 546 | Avançado (0,3%) |
| 200 + reset + 200 | 0,964 [0,963–0,965] | 773 | Superior (0,1%) |

O ranking acompanha a habilidade. Porém, com +20/−15, os pontos crescem por volume de partidas, e Mestre, Lenda e Desafiante ficam inalcançáveis nesses horizontes. **Parâmetros mantidos**; a decisão é do usuário (R16). Veredito sobre o equilíbrio da escada: **INCONCLUSIVO** sem dados reais de jogadores.

## Revisão de segurança (`game-security-auditor`)
- **Escopo**:
  - as duas fontes novas;
  - a ligação no cliente (Perfil e Passe);
  - replay e espectador;
  - permissões de clã;
  - os caminhos de pagamento.

| ID | Achado | Severidade | Situação |
|---|---|---|---|
| D-S1 | `grantLevelReward`/`grantPassCredits` recebiam a quantia de quem chama. A idempotência impedia alterar a quantia depois, mas não impedia inflar o 1º resgate | Crítica em produção (cunha valor) | **Corrigido**: o núcleo recalcula pela tabela; a assinatura recebe só nível ou temporada/nível. Testes incluem entrada hostil |
| D-S2 | O nível (XP) e o XP de passe vêm de stores do cliente, editáveis no navegador | Crítica em produção | **Aceito só para a demo** (sem valor real). Em produção, o servidor deriva o nível do próprio registro de XP (ADR 0009) |
| D-S3 | Repetir o resgate apagando o estado local de "resgatados" | Alta | Protegido: a chave é derivada no núcleo econômico. Teste no navegador confirma que o saldo não muda |
| D-S4 | Replay ou espectador vazando escolha oculta | Crítica | Replay recusado antes do fim. A visão de espectador remove `myPending`, os limites e a semente. Teste unitário |
| D-S5 | Escalada de privilégio em clã | Alta | Bloqueada: não cria nem atribui cargo de autoridade ≥ à própria, não concede permissão que não tem, cargo de líder só por transferência. Testes |
| D-S6 | Spam ou phishing no chat do clã | Média | Limite de 280 caracteres e bloqueio de links. **Falta limite de taxa**: precisa de servidor |
| D-S7 | Caminho de compra escondido | Crítica (regra do projeto) | Não existe: flags `false`, `buyShopItem`/`unlockPremium` sempre recusam, saldo intacto (teste no navegador). `validateShop` bloqueia item aleatório pago e item competitivo |
| D-S8 | Escada de treino conta a mesma partida duas vezes | Baixa | Idempotente por `matchId`. Sem valor competitivo |

- **Concorrência**: no host local tudo roda numa thread só. Em produção, as fontes precisam de transação com versão; `op()` já é atômico sobre um rascunho.

## Bloqueios e o que não foi feito
- **Multiplayer e ranking online, filas, torneios com inscrição, espectador ao vivo**: dependem do ADR de servidor (stack indefinida).
- **Capítulos, eventos e textos oficiais**: a lore não foi inventada; ficam modelos e o legado rotulado.
- **Arte**: cosméticos do passe e da loja ("arte pendente").
- **XP e maestria de unidades**: fórmulas proibidas sem aprovação.
- **Pagamentos e assinatura**: desativados por regra; benefícios e preço pendentes (R18).
- **Missões**: os objetivos e recompensas continuam os de demonstração; só o banco e o calendário são reais.
