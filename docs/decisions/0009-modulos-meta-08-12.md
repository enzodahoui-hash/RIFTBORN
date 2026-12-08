# ADR 0009 — Módulos meta 08–12 como núcleos puros + host local

- Status: aceito para a demonstração local (experimental). Data: 2026-12-08.
- Contexto: a autorização §9/§10 pede para continuar os módulos 08–12 em módulos independentes, configuráveis, testados e documentados, sem cobranças reais e sem apresentar demonstração como produção. A stack de servidor continua indefinida (ADR 0002).

## Decisão
1. **Regras como núcleos puros** em `app/src/meta/*` com uma configuração versionada (`META_CONFIG`, `meta-0.1.0-exp`).
   - Podem ser movidos para o servidor sem mudança.
   - O cliente usa um store local (`meta-client/store.ts`).
2. **Valor só pela economia**, com fontes dedicadas e chave idempotente derivada no núcleo:
   - `grantLevelReward(player, level)`, origem `progressao`;
   - `grantPassCredits(player, season, tier)`.
   - As quantias são recalculadas das tabelas puras e nunca vêm de quem chama.
   - O núcleo econômico passa a importar `meta/progression` e `meta/pass`, ambos puros e sem dependências de UI. A direção de dependência continua sem ciclos.
3. **Ranking em modo "escada de treino local" contra NPC**, só na arena principal. Sem matchmaking nem fila online, que exigem ADR de servidor.
4. **Monetização com flags desligadas e sem nenhum caminho de compra.** A loja tem um validador que bloqueia item aleatório pago e item competitivo.
5. **Clãs** com cargos e permissões personalizados. Territórios, guerras, alianças e diplomacia ficam atrás de flags desligadas.

## Alternativas descartadas
- Reaproveitar `labGrant` para progressão e passe: misturaria fonte de laboratório com fonte de jogo, contra a regra "laboratório não gera itens em produção".
- Simular partidas ranqueadas online com bots apresentados como jogadores: seria enganoso.

## Consequências
- O nível e o XP de passe ainda vêm de um store do cliente, editável. Em produção o servidor precisa derivar o nível do próprio registro de XP (achado D-S2, aceito só para a demo).
- A simulação da escada mostra inflação de pontos por volume (R16). Os parâmetros foram mantidos até a sua decisão.
