# Economia e Mercado — ficha de sistema

> Valores **experimentais** (`econ-0.5.0-exp`). Código: `app/src/economy/ledger.ts`, `market.ts`, `sim.ts`; telas `Market.tsx`, `Gallery.tsx`; laboratório `lab/EconLab.tsx` (só em desenvolvimento).

## Moedas e recursos (§21–22)
| Recurso | Origem | Uso | Regra |
|---|---|---|---|
| Créditos | jogo (vitórias, missões, descarte, vendas) | relicários, mercado | gratuito |
| Gemas premium | **não implementado** (só simulado no laboratório) | cosméticos | **nunca** vira créditos, direta ou indiretamente |
| Essência / essência premium | desencante / loja simulada | oficina | separadas; a premium contamina o resultado |
| Fragmentos de personagem, de relicário Eclipse, de skin | relicários, descarte | fabricação | inventários separados |

Ledger de **dupla entrada**: todo movimento é um lançamento que soma zero; só `sys:mint` pode ficar negativo; `sys:burn` é o sumidouro; reservas (lances, ordens) ficam em contas `escrow:<id>`. Cada comando passa por `op(opKey, …)`: idempotente (mesma chave = mesmo resultado; mesma chave com outra entrada = `IDEMPOTENCY_CONFLICT`), atômico (cópia, comando, invariantes, troca) e auditado.

## Mercado (§23–28)
- **Comprar agora**: anúncio trava a unidade; compra informa o preço esperado (`expectedPrice`) para evitar troca de preço no meio.
- **Leilões**: lance reserva créditos; lance superado libera a reserva; incremento mínimo 5%; anti-snipe +2 min; proibido lance próprio e de contas relacionadas; cancelamento só sem lances.
- **Ordens de compra**: critérios (personagem, IV mínimo, acabamento, edição…); créditos reservados; preenchimento pelo melhor preço → mais antiga → id.
- **Trocas diretas**: cada modificação incrementa a versão e **zera as confirmações**; a confirmação é da versão; troca atômica.
- **Histórico e preço de referência** por balde (personagem × faixa de IV × acabamento × edição); filtro MAD; abaixo de 5 vendas: **"Sem dados confiáveis"**. Vendas entre contas relacionadas, lavagem e anomalias de preço são **marcadas** como suspeitas e excluídas da referência.
- **Nenhum gráfico fictício**: o histórico mostra só vendas reais do universo local.

## Taxas (§29)
Simulação com 2%, 5%, 10% (hip45, 365 d): créditos removidos por taxas 120 k / 293 k / 500 k; vendas 41,8 k / 38,2 k / 32,3 k (elasticidade hipotética ε=3; sensibilidade ε=0 e ε=8 no relatório). Taxa de 5% é **padrão experimental**, não decisão.

## Descarte (§30)
Créditos ou fragmentos por raridade; unidades protegidas não podem ser descartadas; descarte de unidade especial (épica ou acima, IV perfeito, edição vinculada ou acabamento não original) exige digitar o número de emissão; origem premium nunca gera créditos.

## Laboratório de Economia (§31, §37)
Horizontes 7/30/90/365 d, 6 perfis, meta 5–10 personagens/dia ativo. Resultado (semente 2027, n=150/perfil): todos os perfis entre 4,3 e 6,1 em 365 d **exceto Competitivo (11,4 [11,4–11,4]) acima da meta** e Casual/Colecionador ligeiramente abaixo (4,7 e 4,3). Saturação de duplicatas muito alta com 45 personagens. Detalhes: `docs/test-report/economy/econ-sim.md`.

O laboratório e os geradores (`labGrant`, `labPremiumCosmetic`) **recusam o ambiente `prod`** (`NOT_ALLOWED_IN_ENV`), e a rota `econlab` não entra no build de produção (verificado no bundle).

## Segurança (§32)
Ver `docs/test-report/economy/auditoria-seguranca.md`. Limitação central: o host atual é **local (navegador)** — serve de especificação executável do servidor autoritativo, mas não impede adulteração.
