# 0004 — Motor de combate: regras da Etapa 02 e núcleo puro em TypeScript
- Status: **aceito quanto às regras** (aprovadas pelo usuário na mensagem da Etapa 02, 2026-12-08) · **proposto quanto à tecnologia** (segue o ADR 0003, ainda aguardando aprovação)
- Data: 2026-12-08

## Contexto
A Etapa 02 pediu a implementação definitiva do motor de combate, integrada ao protótipo visual, com regras detalhadas (deck 8 / limite 25★, mão 4 de 8 pública, escolhas simultâneas secretas, ataque = Poder × (Energia + 1), reserva de energia, desempates, 20 passos de resolução, habilidades declarativas, NPC sem informação privilegiada, simulações e testes). A regra permanente nº 1 proíbe fixar stack sem ADR; a nº 2 exige servidor autoritativo; a nº 8 pede núcleo puro e conteúdo como dados.

## Opções consideradas
1. **Regras dentro dos componentes da arena** (Preact). Rápido, mas mistura regra e apresentação, impede servidor e simulação. Rejeitada.
2. **Núcleo puro em TypeScript, sem dependências, executável no Node e no navegador.** Mesmo código para cliente local, futura simulação no servidor e testes; sem nova dependência (`node --test` nativo com remoção de tipos do Node 22).
3. **Núcleo em outra linguagem (Rust/Go) compilado.** Melhor isolamento de servidor, mas antecipa a decisão de stack do servidor, que não foi aprovada. Adiada.

## Decisão
- Opção 2: `app/src/combat/` é um módulo **puro** (sem DOM, rede, armazenamento, relógio ou aleatoriedade implícitos). Tempo (`now`) e semente entram como parâmetros; a aleatoriedade é um gerador por contador com log auditável.
- Conteúdo como dados versionados (`RULESET` congelado, com id e changelog); a partida guarda a versão e recusa ações de outra versão.
- Contratos de multiplayer (`PlayerView` redigida, mensagens cliente/servidor, idempotência por `actionId`) definidos agora, **sem** rede. A partida contra NPC usa um "host local" que cumpre o papel do servidor e só entrega a visão redigida para a interface e para a IA. **Isto não é multiplayer online.**
- Testes com o executor nativo do Node (`npm run test:combat`), simulação por `npm run sim`.
- As regras aprovadas estão em `docs/game-design/systems/combate.md`; as lacunas preenchidas sem aprovação estão em `docs/game-design/hipoteses-provisorias.md`.

## Consequências
- O mesmo arquivo de regras poderá rodar num servidor JavaScript/TypeScript sem reescrita; se o ADR de servidor escolher outra linguagem, os testes e o log de sorteios servem de especificação executável (vetores de teste para portar).
- No navegador a partida local **não é à prova de adulteração** (o jogador pode ler a memória da página). Integridade competitiva depende do servidor autoritativo futuro.
- O Node 22+ passa a ser requisito de desenvolvimento para os testes (já era para o Vite). Imports com extensão `.ts` no núcleo (`allowImportingTsExtensions`).
- Arena Subterrânea (20★) é inviável com o elenco atual (deck mínimo 21★); fica no código, bloqueada na interface com explicação, até haver mais personagens de 2★ ou mudança no limite.
