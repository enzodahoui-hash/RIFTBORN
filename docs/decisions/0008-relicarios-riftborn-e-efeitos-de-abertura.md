# 0008 — Relicários sobre o elenco RIFTBORN e efeitos de abertura
- Status: aceito (experimental; chances configuráveis)
- Data: 2026-12-08

## Contexto
§6 da autorização: relicários com 3/4/5/7/10 itens, todos com ≥1 personagem, todos os personagens lançados obtíveis,
sem chaves, sem venda por dinheiro real. §7: efeitos de abertura por raridade + extras combináveis, apresentação
exclusiva de Zed, resultado determinado pelo servidor antes da animação, pular/rápido/gráficos reduzidos.

## Decisão
- Novo catálogo econômico `cat-riftborn-0.6.0` (`RIFTBORN_CATALOG`) usado pelo host local: 10 do Eclipse `lancado`
  (peso 1 dentro da raridade), 12 do protótipo `legado` (nunca sorteados nem fabricados; unidades existentes continuam
  válidas e negociáveis). `DEMO_CATALOG` (`cat-demo-0.5.0`) permanece arquivado e é a base dos testes antigos e da simulação econômica.
- Tabela de raridade e totais **inalterados** (`econ-0.5.0-exp`); estado local salvo continua carregando (sem migração destrutiva).
- `Reward.isNew` (somente apresentação) é calculado **dentro da transação** de abertura/fabricação: verdadeiro se o jogador
  nunca teve unidade do personagem. Persistido com o resultado; a reabertura após reconexão devolve o mesmo valor.
- Efeitos: `src/econ-client/revealFx.ts` (puro) traduz a recompensa gravada em efeitos; o CSS só desenha. Cada manchete
  corresponde a uma propriedade real (raridade, IV 100%/0%, skin permanente, número de série, inédito, Zed). Sem "quase",
  sem provocação antes da revelação. Modos reduzido/rápido mudam só a apresentação (testado).
- Apresentações exclusivas são dados (`EXCLUSIVE_REVEALS`); Zed: eclipse carmesim, sombras, 3 badaladas (som sintetizado original).

## Consequências
- Com 10 lançados, cada raridade tem 1–3 personagens: a chance de cada um ≈ a chance da raridade. Zed (único mítico)
  sai em 46,86% dos Relicários Eclipse (6 vagas × 10%) — R15 em open-questions. A hipótese H-E9 (peso 0,5 para Eclipse) deixa de fazer sentido.
- Prévia dos efeitos só no laboratório de desenvolvimento, rotulada "PRÉVIA — não é uma recompensa".
