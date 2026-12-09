# Suítes de navegador da fase local (arquivadas na V5)

`battle.mjs` e `economy.mjs` testavam a economia e as partidas **rodando dentro do navegador** (V1–V4).
Desde a V5 o cliente só fala com o servidor autoritativo: semente escolhida pelo cliente, concessões locais
e negociantes simulados foram removidos de propósito. Essas verificações passaram para:

- `tests/server/*.test.ts` — regras de valor, partidas, liquidação única, ranking (servidor real, banco em memória);
- `tests/economy/*.test.ts` — núcleo de economia;
- `tests/alpha-e2e.mjs` — fluxo completo no navegador contra o servidor (V5 §1.5).

Mantidas só como histórico; não rodam mais contra a build atual.
