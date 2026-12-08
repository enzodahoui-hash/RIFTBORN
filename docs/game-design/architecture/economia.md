# Módulo de economia — arquitetura

```
app/src/economy/          núcleo PURO (sem DOM, rede, relógio ou Math.random)
  types.ts                tipos de domínio, EconError
  catalog.ts              personagens, origens, skins, edições, acabamentos (dados versionados)
  tables.ts               ECON_CONFIG, tabelas de chance, validateConfig
  generate.ts             sorteios (RNG por contador), IVs, skins, transformação
  ledger.ts               dupla entrada, holds, op() idempotente/atômico, invariantes
  inventory.ts            relicários, abertura, fragmentos, oficina, descarte, edições, laboratório
  market.ts               anúncios, leilões, ordens, trocas, histórico, preço de referência
  scarcity.ts             escassez e inspeção (somente dados existentes)
  sim.ts                  Laboratório de Economia (Monte Carlo, perfis)
app/src/econ-client/      host LOCAL de demonstração (papel do servidor), hook, view-models, UI
app/src/assets/manifest.ts catálogo de assets com estado de aprovação e placeholders
app/src/screens/          Relics (Câmara), Workshop (Oficina), Gallery, Market, Sede
app/src/lab/EconLab.tsx   laboratório (só dev)
```

## Dependências
`economy` → `combat/rng.ts` (só `hash32`). `econ-client` → `economy`. Telas → `econ-client`. O núcleo não importa nada da interface.

## Contrato de comando
`fn(state, ctx, opKey, actor, …args)` → resultado. Mesmo `opKey` + mesma entrada = mesmo resultado sem efeito; entrada diferente = `IDEMPOTENCY_CONFLICT`. Falha em qualquer ponto = estado intacto.

## Invariantes (checadas após cada comando)
Soma zero por ativo; nenhum saldo negativo fora de `sys:mint`; custódia = soma das reservas; `fullInvariants` adicional nos testes: equipamento de skin coerente (dono, unidade existente, um-para-um), anúncios abertos travados e do vendedor, contador de edição = unidades emitidas.

## Caminho para servidor
Trocar o host local por um serviço que: recebe comandos autenticados, gera `opKey` no cliente e valida no servidor, persiste por transação, e expõe só visões do próprio jogador. Fora desta etapa (sem ADR de servidor).
