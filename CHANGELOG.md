# Changelog — RIFTBORN

Formato: data · versão de conteúdo · resumo. Versões experimentais: `r` = regras de combate, `econ` = economia, `meta` = módulos meta.

## [Não publicado] V4 — em andamento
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
