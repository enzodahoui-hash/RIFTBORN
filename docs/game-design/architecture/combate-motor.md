# Arquitetura do motor de combate (Etapa 02)

```
app/src/combat/        NÚCLEO PURO (sem DOM, rede, storage; relógio e semente por parâmetro)
  types.ts             tipos de domínio, ações, registros, erros
  rng.ts               gerador por contador + amostragem por rejeição + log de sorteios
  content.ts           RULESET versionado e congelado (personagens, habilidades, origens, sinergias) + lint
  modes.ts             arenas/modos configuráveis
  rules.ts             validação de deck, sorteio da mão, origens, sinergias, limites de energia
  resolve.ts           resolveRound(): os passos 5–18, função pura
  match.ts             máquina de estados: createMatch, startRound, submitAction, expireTimer, resolvePending, ackRound
  protocol.ts          PlayerView redigida (viewFor) + mensagens cliente/servidor + parser defensivo
  ai.ts                NPC: recebe só a própria PlayerView
  local.ts             partida sem interface (NPC × NPC) para simulação/replay
  sim.ts               simulador estatístico (Wilson 95%)
  rewards.ts           recompensas demonstrativas + concessão idempotente

app/src/battle/        ADAPTADORES DO CLIENTE (podem importar UI/estado; o núcleo não importa nada daqui)
  bridge.ts            coleção demo → OwnedUnit (IV neutro), validação para a tela de decks, autocompletar
  localHost.ts         "servidor local" da partida contra NPC: guarda o MatchState privado, expõe só viewFor(p1)
  present.ts           textos pt-BR, CardView de lutadores, livro-razão demo de recompensas

app/src/screens/Arena.tsx   configuração → apresentação → rodadas → resultado (só lê PlayerView/RoundRecord)
app/src/screens/Decks.tsx   construtor de deck com arena, validação e motivos
app/src/lab/BattleLab.tsx   ferramenta interna (só DEV / VITE_ENABLE_LAB)
app/scripts/simulate.ts     relatório de balanceamento (npm run sim)
app/tests/combat/*.test.ts  testes unitários/integração do núcleo (npm run test:combat)
app/tests/battle.mjs        partida completa no Chromium, desktop e celular
```

## Regras de dependência
- `combat/*` só importa `combat/*` (verificável: `grep -r "from '@/" app/src/combat` deve vir vazio).
- A interface **nunca** calcula resultado: renderiza `PlayerView` e anima `RoundRecord` já resolvidos. Pular a animação não muda nada.
- A IA recebe `viewFor(estado, lado)`; nunca o `MatchState`.

## Fluxo de uma rodada (local)
1. `localHost.startRound(now)` → `selecting`, prazo = now + segundos do modo.
2. Jogador confirma → `submitAction` valida e trava; NPC decide no seu tempo (atraso cosmético, independente da ação do jogador) com a própria visão.
3. Ambos confirmados ou prazo vencido (`expireTimer` gera ações automáticas) → `resolvePending` → `RoundRecord`.
4. A interface apresenta o registro; ao terminar, `ack()` → `round_end` → próxima rodada.

## Caminho para o online (não implementado)
Mover `match.ts` + `protocol.ts` para o processo servidor; o cliente envia `ClientMsg.action` (o lado vem da sessão autenticada) e recebe `ServerMsg.view/opponentConfirmed/reveal`. Faltam: transporte, autenticação, persistência do estado e do log, relógio do servidor, reconexão (`join` com `lastVersion`), recompensas no ledger de dupla entrada (regra nº 4) e auditoria pelo `game-security-auditor`.
