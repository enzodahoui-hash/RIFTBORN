# Changelog — RIFTBORN

Formato: data · versão de conteúdo · resumo. Versões experimentais: `r` = regras de combate, `econ` = economia, `meta` = módulos meta.



## [Não publicado] UR-2 Fúria + UR-3 nova tela de batalha
- **Fúria ligada em todos os modos** (decisão do usuário, 2026-12-09): paga +3 de energia, que não conta no ataque, para causar +2 de dano se a carta vencer. Números PROVISÓRIOS em `src/combat/modes.ts`. Validada pelo servidor (reserva de energia, `NO_FURY`, `BAD_FURY`, replay com bandeira diferente recusado) e oculta do oponente até a revelação. O NPC também usa Fúria (≈12% das rodadas em 100 partidas NPC×NPC, semente 1–100; só checagem de sanidade, sem afirmação de balanceamento).
- **Nova tela de batalha em formato de duelo**: 4 cartas grandes de cada lado; as já jogadas ficam marcadas com Venceu/Perdeu; ao escolher uma carta abre o painel de aposta (−/+, MIN/MAX, Fúria, ataque = poder × (energia+1), dano se vencer, energia que sobra). O confronto e o K.O. abrem por cima do tabuleiro. Visual próprio do RIFTBORN; só a mecânica é inspirada em jogos do gênero.
- Correção: a carta escolhida na rodada anterior podia continuar aberta quando o oponente confirmava antes.
- Testes: combate 92/92 (7 novos de Fúria), servidor 31/31, economia 58/58, meta 27/27, alpha E2E 16/16, telas 80 combinações sem erro (25 alvos de toque pequenos, eram 20).
## [Não publicado] UR-1 — Baú inicial
- Conta nova recebe um **baú inicial de 8 cartas** sorteado no servidor (antes: 10 personagens fixos). Por carta: comum 65%, incomum 30%, rara 5%; no máximo 1 rara por baú; personagens distintos, só do elenco lançado. As 8 formam o deck inicial (≤25★).
- Tela de boas-vindas virou a abertura do baú (revelação carta a carta, destaque para incomum/rara, probabilidades publicadas). O resultado é decidido e salvo pelo servidor antes da animação.
- Créditos (600) e relicários iniciais sem mudança.
- Testes: economia 58/58 (inclui distribuição em 2000 sementes), servidor 31/31, alpha E2E 16/16.
## [Não publicado] V5 — Alpha local jogável

### VIS-1 — Identidade visual (referência "Galeria da coleção")
- Navegação segmentada: lateral com 9 seções (Início, Jogar, Coleção, Decks, Relicários, Mercado, Clãs, Missões, Ranking) e abas no topo de cada seção; removida a fileira duplicada de atalhos do menu.
- Topo novo: avatar com a arte do melhor personagem da conta (só arte aprovada), nível, logo centralizado e moedas.
- Tema roxo/dourado em todo o cliente (`styles/rift-theme.css`); títulos em Cinzel (fonte OFL, pacote `@fontsource/cinzel`); números continuam em Big Shoulders.
- Coleção em 3 colunas: painel de progresso (personagens oficiais obtidos de 70), grade com filtros de raridade em pílulas e painel de detalhe com arte, estrelas, atributos, "Ver arte completa" e "Detalhes".
- Arena: partida em tela imersiva (abas e barra inferior ocultas no celular), mão do jogador visível sem rolagem; no desktop largo, mão e controles lado a lado.
- Cartas sem arte aprovada (30 de 70) passam a mostrar só assets aprovados da origem (fundo da arena + emblema) com o selo "ARTE OFICIAL PENDENTE", no lugar da cena vetorial fora do estilo. Lista em `docs/art/personagens-sem-arte.md`.
- Arte do Tostex (enviada pelo usuário, gerada em IA) integrada: recorte 4:5 sem ampliação, original guardado em `docs/art/fontes-usuario/`, procedência em `app/src/art/userArt.ts`; teste de `public/` confere o sha256.
- Correções de layout no celular (Decks, Passe, Expedições) para manter 0 estouro horizontal.

### V5-7 · Mecânicas dos chefes finais
- Cada região tem um chefe final com regra própria (`src/combat/bosses.ts`), aplicada só ao lado do NPC no encontro final do capítulo 3. Motor `e0.3.0`; sem mecânica o comportamento é idêntico ao anterior.
- A Arena mostra a regra do chefe durante a partida. Campanha `campaign-s1-0.2.0-exp`.
- Simulação N=1000 por região (`docs/test-report/sim/bosses/`): com o deck inicial, vencer o chefe final fica entre 6,0% e 12,6% — **abaixo do alvo de "vencível com deck acessível"**; ajuste pendente.
- V5-6 · tourn-0.1.0-exp: torneios no servidor (8 e 16 jogadores, sempre um aberto de cada; eliminação simples, melhor de 3 com partidas PvP reais; check-in e W.O. em 10 min; prêmios provisórios 500/250/100 com limite de 1 por semana e só para quem jogou). Aba "Torneios (servidor)" no Ranking substitui a chave local. Revisão V5-19…V5-21.
- V5-5 · clans-0.2.0-exp:
  - clãs no servidor (migração 4): fundar, buscar, entrar (aberto), pedir e aprovar (fechado), convites, cargos personalizados, expulsão/banimento auditados;
  - transferência de liderança em duas etapas e tomada após 30 dias de inatividade do líder;
  - missões semanais do clã (100 partidas, 50 vitórias, 20 encontros de campanha; 150 créditos por membro, provisório), com atividade mínima de 5;
  - chat com limite por minuto, links bloqueados, ocultar, denunciar e bloquear jogador;
  - territórios, guerras e alianças continuam desligados; revisão de segurança V5-15…V5-18.
- Leilão: prorrogação anti-snipe limitada a 10 min além do fim agendado. Backup automático do banco a cada 6 h com restauração (`npm run backup` / `npm run restore`). App instalável (PWA). ADR 0012 (hospedagem).
- V5-4 · quests-0.1.0-exp · campaign-s1-0.1.0-exp:
  - missões diárias (3/dia, resgatáveis por 7 dias), semanais, mensais e conquistas no servidor, com progresso vindo só das partidas liquidadas;
  - calendário de login de 7 recompensas (sem reset por falta) e trilha gratuita do passe de 50 níveis (20 XP por partida, 100 por diária, 300 por semanal);
  - campanha T1 "A Primeira Ruptura": 63 encontros em ordem e recompensa única por capítulo (100/200/350 créditos + relicário comum/raro/épico + XP; capítulo 3 dá 20 fragmentos Eclipse);
  - telas Missões, Passe, Campanha e os cards da Início leem do servidor; encontros começam pela Arena (`#/battle?enc=`);
  - faucet `grantQuestReward` com chave derivada e tetos; revisão de segurança V5-9…V5-14.
- V5-1 (`f9ee14d`) · econ-0.8.0-exp · r0.5.0-exp: parâmetros da V5 (pacote inicial 600 créditos, recompensas 60/35/20 e 75/44/25, 1ª vitória do dia +100, preços de relicários 150/450/1100/3000, pity raro em 20, XP de unidade 30/20/12 + 2 por rodada, curva da organização 100+40(n−1)+5(n−1)², IV ≤ +3% de ataque, bônus Eclipse −6).
- V5-2 · cliente ligado ao servidor:
  - login/cadastro; a economia do navegador foi removida (o cliente só envia comandos nomeados com chave de idempotência);
  - inventário único por `unitId` em todas as telas; decks salvos no servidor;
  - Arena: partidas NPC e PvP (casual/ranqueada) pelo servidor, retomada após queda, recompensa mostrada a partir da liquidação do servidor;
  - mercado e troca direta entre contas reais (negociantes simulados removidos);
  - removidos do cliente: concessões simuladas de relicário, "simular edição de evento", resgate de nível, créditos do passe, semente escolhida pelo cliente;
  - migração única dos saves locais antigos (arquivados neste aparelho, sem virar valor);
  - aba "Ranqueada (servidor)" no Ranking; telas ainda locais rotuladas "Local · não ligado ao servidor".
- V5-3: `npm run alpha` (migração + seed idempotente + servidor + cliente), `COMO_RODAR.md`, teste ponta a ponta `tests/alpha-e2e.mjs` (14 passos), revisão `docs/reviews/security-review-v5.md`; `vite dev` só em 127.0.0.1.

## V4
- Auditoria V4: STATUS_DESENVOLVIMENTO.md e documentos de acompanhamento; conflitos entre V1, V2, V3 e V4 registrados.
- V4-1 (`b2362bc`) · r0.4.0-exp · cat-riftborn-0.7.0: elenco oficial de 70 com propostas provisórias (ADR 0011).
- V4-2 · econ-0.7.0-exp: servidor local autoritativo em `app/server/` (ADR 0010).
  - SQLite com migrações versionadas, contas (scrypt e sessões com hash) e rate limit.
  - Comandos econômicos nomeados e idempotentes.
  - Partidas NPC e PvP com cronômetro, reconexão e liquidação única; fila por habilidade e Elo.
  - Pacote inicial de 10 personagens.
  - Recompensa de partida com XP de unidade, 5 níveis e maestria (provisória).
  - Anti-farm: desistência não paga; teto diário NPC.
  - Revisão de segurança em `docs/reviews/security-review-v4-2.md`.

## 2026-12-08 · V3 checkpoint (`3ae51c2`, tag `backup/pre-v4`)
- Assets V3 no catálogo central (7 fundos de arena, 8 ícones de recurso).
- Menu principal em camadas (ref 01) com os 7 míticos e Zed ao centro; dados reais nos painéis.
- Tela do Mapa das Origens (`#/map`) com a Ilha das Sombras separada e progresso real.
- econ-0.6.0-exp: míticos não fabricáveis e sem revenda no mercado (configurável).

## 2026-12-08 · Bloco D (`434443a`) · meta-0.1.0-exp
- Módulos 08–12 como núcleos puros: temporadas, progressão, escada local, torneio, replays, passe e loja cosméticos com pagamentos desativados, clãs.

## Anteriores
- `3546227` Bloco C: relicários no novo elenco + efeitos de abertura (ADR 0008).
- `028f7a2` Bloco B: Ordem do Eclipse jogável, r0.3.0-exp; legado arquivado (ADR 0007).
- `0daf0f6` Bloco A + V2: artes validadas e recortes V2.
