# Sistemas meta — módulos 08 a 12 (meta-0.1.0-exp)

Status: **experimental, demonstração local**. Não existe servidor, multiplayer online nem pagamento. Cada número está em `app/src/meta/config.ts` (`META_CONFIG`). Para mudar um número: editar o valor, subir a versão e registrar aqui.
Decisão: ADR 0009. Relatório de testes: `docs/test-report/riftborn-bloco-d.md`.

## Arquitetura
- **Núcleos puros** (`app/src/meta/`), sem DOM, relógio nem armazenamento, testados com `npm run test:meta`.
  - `seasons.ts` — temporadas, eventos, votações, narrativa pessoal.
  - `progression.ts` — nível da organização, recompensas por nível, desbloqueios, missões acumuláveis, calendário.
  - `ranked.ts` — faixas, pontos/MMR, reset de temporada, classificação, chave de torneio, replay, visão de espectador.
  - `pass.ts` — passe gratuito/premium, validação da loja cosmética.
  - `clans.ts` — clãs, cargos e permissões, contribuição, chat moderado.
  - `ladderSim.ts` — simulação da escada.
- **Valor** passa só pelo núcleo econômico, com fontes próprias e chave idempotente derivada no próprio núcleo:
  - `grantLevelReward(level)` — origem `progressao`;
  - `grantPassCredits(season, tier)`.
  O valor é recalculado a partir das tabelas puras; quem chama não informa quantias.
- **Cliente local**: `app/src/meta-client/store.ts`, em localStorage, rotulado como "Local · demo".

## 08 — História, temporadas, eventos, votações
- **Temporadas**
  - Janelas fixas de 90 dias a partir de `2027-01-04`; antes disso é "Pré-temporada".
  - Os nomes giram por uma lista configurável. As datas são configuração, não calendário anunciado.
- **Eventos**
  - Tipos: chefão, torneio, narrativo, recrutamento, comunitário.
  - Fases futuro/ativo/encerrado, com o último dia inclusivo.
  - Os eventos exibidos são **modelos sem lore**.
- **Votações**
  - Um voto por jogador elegível, a partir do nível 3.
  - Recusadas se fechadas ou com opção inválida.
  - A contagem mostra só votos locais; nenhum total é inventado.
- **Narrativa pessoal**
  - A escolha fica fixa, exceto ao rever no arquivo.
  - Recompensas únicas nunca são concedidas duas vezes (`claimUnique`).
  - Os capítulos oficiais não existem.
  - A lore do protótipo aparece no Arquivo marcada como **Legado**.
- **Mapa conceitual V2**: recorte provisório no tamanho nativo; não é clicável; territórios desativados.

## 09 — Progressão
- **Curva do nível da organização**
  - XP para ir do nível L ao L+1 = `round(120 · L^0.75)`: rápida no início e depois mais lenta, sem teto.
  - Prestígio a cada 10 níveis.
- **XP**: vem das partidas locais concluídas (`rewardsStore.orgXp`). O cabeçalho e o Perfil mostram esse nível real; o nível fictício anterior saiu.
- **Recompensa do nível N**
  - 40 + 10·⌊N/5⌋ créditos.
  - Relicário comum a cada 5 níveis, raro a cada 10, lendário a cada 25.
- **Desbloqueios**: só acesso a recursos (arena 1, missões 2, votações 3, mercado 4, ranqueada 5, clãs 6, torneios 8, arquivo 10). Na demo tudo fica acessível para teste.
- **Missões diárias**
  - +3 por dia, acumulando até 7 dias de ausência (21).
  - Faltar nunca apaga nada.
  - O calendário conta dias visitados, não sequências.
- **Não definido** (proibido sem aprovação): XP/nível competitivo de unidades e fórmulas de maestria.

## 10 — Ranking, torneios, replays, espectadores
- **Faixas e divisões**
  - Escória, Iniciante, Mediano, Avançado e Superior têm divisões IV–I de 100 pontos cada (0–1999).
  - Mestre a partir de 2000 e Lenda a partir de 2600, ambos contínuos.
  - Desafiante = Top 100 entre os Lenda; a posição sozinha nunca concede Desafiante.
- **Pontos e MMR**
  - Vitória +20 e derrota −15, ajustados por ±8 conforme a expectativa Elo; piso 0.
  - MMR oculto: Elo com início 1000 e K = 32.
  - Reset de temporada: mantém 50% dos pontos e 50% do desvio de MMR.
- **Escada de treino local**
  - Só partidas da arena Imperial (25★) contra NPC contam; cada partida conta uma vez (idempotente por `matchId`).
  - Os oponentes da tabela são bots simulados e rotulados. Sem valor competitivo.
- **Torneio**
  - Eliminação simples, semeadura padrão (1 contra último) e folgas automáticas.
  - Resultado inválido ou repetido é recusado.
  - Na demo, o vencedor é registrado manualmente.
- **Replay**
  - Só depois do fim da partida, com semente e rodadas reveladas.
  - Ficam os 10 últimos, gravados automaticamente ao fim de cada partida local.
- **Espectador**: visão pública sem `myPending`, sem limites de energia e sem semente durante a partida; só flags de confirmação. Testado. Sem servidor não há partidas de terceiros para assistir.

## 11 — Monetização (somente cosmética)
- `paymentsEnabled`, `subscriptionEnabled` e `premiumPassPurchasable` = **false**. Não há caminho de compra no código: `buyShopItem` e `unlockPremium` sempre retornam `PAYMENTS_DISABLED`.
- **Passe**
  - 30 níveis de 400 XP.
  - Trilha gratuita: créditos nos níveis ímpares e título no nível 10, 20 e 30.
  - Trilha premium: só emblemas, versos e molduras (arte pendente); nunca relicários, créditos ou poder.
- **Loja cosmética**
  - Separada do mercado entre jogadores.
  - `validateShop` bloqueia item aleatório pago, item competitivo e item não cosmético.
  - Os preços exibidos são referência, não vigentes.

## 12 — Clãs
- **Regras gerais**
  - Até 50 membros; nome com 3–24 caracteres; sigla com 2–5 maiúsculas ou números.
  - Entrada por convite ou em clã aberto; banimento impede voltar.
  - O líder precisa transferir a liderança antes de sair.
- **Cargos personalizados**
  - Permissões: convidar, remover, editar cargos, atribuir cargos, moderar chat, editar perfil, dissolver.
  - Ninguém cria ou atribui cargo de autoridade igual ou superior à sua, nem concede permissão que não tem.
- **Contribuição e nível**: XP de contribuição; nível do clã = 1 + ⌊XP/1000⌋. É social, nunca poder.
- **Chat**: até 280 caracteres, links bloqueados, moderadores podem ocultar mensagens.
- **Recursos desativados por flag**: territórios, guerras, alianças, diplomacia.
- **Demo**: membros simulados rotulados; sem servidor ninguém mais vê o clã.
