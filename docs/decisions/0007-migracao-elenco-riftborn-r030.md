# 0007 — Migração do elenco para RIFTBORN (ruleset r0.3.0-exp) e arquivamento do protótipo
- Status: aceito (dados de personagens aprovados pelo usuário; parâmetros numéricos experimentais)
- Data: 2026-12-08

## Contexto
A autorização de continuidade (§3–§5) pede substituir progressivamente os 12 personagens e 6 origens do protótipo
pelo elenco oficial, arquivar o antigo como conteúdo legado **sem excluir dados históricos nem quebrar testes**, e
implementar os 10 personagens da Ordem do Eclipse com estrelas/poder/dano/raridade e habilidades definidos pelo usuário.
Restrição dura: a arena de 25★ precisa continuar aceitando decks mistos — os 8 Eclipse mais baratos somam **28★**,
então um deck só do Eclipse é impossível em 25★.

## Opções consideradas
1. **Renomear/remapear ids** dos personagens antigos para novos — quebra decks salvos, unidades demo, replays, testes.
2. **Remover o protótipo** do ruleset — inviabiliza decks de 25★ até existirem mais origens oficiais.
3. **Novo ruleset com elenco oficial + legado arquivado com os mesmos ids** (escolhida).

## Decisão
- `RULESET` passa a `r0.3.0-exp`: 10 personagens oficiais (`status: 'oficial'`) + os 12 do protótipo com **ids, números e
  habilidades idênticos** (`status: 'legado'`). `r0.2.0-exp` continua exportado (`RULESET_R020`, `RULESETS`) para auditoria/replays.
- Nenhum id foi renomeado; ids oficiais = chaves do catálogo RIFTBORN (verificado por teste, sem colisão com o legado).
- `OriginId` = 6 origens legadas ∪ 7 oficiais. Só origens com bônus definido podem ativar (`Ruleset.origins` parcial);
  hoje: 6 bônus legados + Ordem do Eclipse.
- Bônus do Eclipse: Ataque adversário −8 (mín. 5), ativo com ≥2 personagens **distintos** do Eclipse entre os 4 sorteados,
  só nas cartas do Eclipse, persistente na partida (regra geral de composição já existente).
- Motor (aditivo, sem mudar resultados do r0.2.0): condição `oppLifeLte` (Sentença do Eclipse); veneno `stack:false`
  (Flor Venenosa não acumula); proteção de **dano** também ignora reduções de dano recebido do perdedor (Juramento × Resistência Demoníaca).
- `ModeConfig.allowLegacy` (padrão: permitido). Nenhuma arena atual o desliga; existe para quando houver elenco oficial suficiente.
- Coleção demo: unidades do Eclipse acrescentadas **ao final** (seeds das unidades antigas inalteradas). Full Art jogável
  só para arte servida (9 personagens); Taro (staging) usa o placeholder.

## Consequências
- Todos os testes anteriores (56 de combate) passam sem alteração; 14 novos testes cobrem o Eclipse.
- Simulação `docs/test-report/sim/r0.3.0-exp/` (seed 2027, n=1500/formato): a Arena Subterrânea (20★) passa a ser viável;
  sinais a observar (não vereditos): Kaori com vitória de rodada 94,3% [90,9–96,5] e Zed 90,9% [86,7–93,9];
  bônus do Eclipse ativo em 59,9% das mãos com Eclipse (origem com 10 personagens × 2 nas legadas), mas vitória de partida
  com o bônus ativo de 52,2% [49,8–54,6] — **INCONCLUSIVO** quanto a desequilíbrio.
- Bios/títulos dos personagens oficiais não existem no pacote: exibidos como "biografia pendente" (nada inventado).
- Remover o legado no futuro = novo ruleset sem os ids legados + `allowLegacy:false`; dados antigos continuam legíveis via `RULESETS`.
