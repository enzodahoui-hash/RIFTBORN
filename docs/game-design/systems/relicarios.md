# Relicários (recrutamento) — ficha de sistema

> Etapas 05/06. Valores **experimentais** (`econ-0.5.0-exp`); nada aqui é preço, chance ou taxa final (§40 do pedido). Código: `app/src/economy/` (núcleo puro), `app/src/screens/Relics.tsx` (Câmara).

## Objetivo
Dar ao jogador personagens (com IVs e emissão únicos) e itens de progressão por **jogar**, com chances públicas, sem manipulação oculta e sem venda por dinheiro real ou moeda premium.

## Regras aprovadas pelo usuário (pedido Etapas 05/06)
| Regra | § | Implementação |
|---|---|---|
| Tiers e conteúdo: Comum 3 (1+2), Raro 4 (2+2), Épico 5 (3+2), Lendário 7 (4+3), Eclipse 10 (6+4); ≥1 personagem completo | §3 | `ECON_CONFIG.relics` · teste `relics.test.ts` |
| Fontes: PvE, PvP, missões, eventos, conquistas, campanha, chefões, progressão, créditos gratuitos. **Sem chaves.** | §4 | `AcqSource`; `grantRelic` recusa `loja-premium` (`NOT_PURCHASABLE`) |
| Eclipse: conquistas grandes, eventos, chance mínima após batalha, fragmentos; visual obsidiana/selos carmesins; animação própria; sem quase-acerto | §5 | `craftEclipseRelic` (10 fragmentos), `eligibleBattleDrop` (0,2%), `Opening.tsx` variante Eclipse |
| Todos os personagens lançados sorteáveis, incluindo Zed e míticos; sorteio em 2 etapas; chance por personagem consultável | §6 | `stageTables`, `oddsReport`, modal "Chances" |
| Tabela §7 de raridade por tier | §7 | `ECON_CONFIG.rarityWeights` |
| Relicários regionais (7 origens) aumentam a origem sem excluir as demais | §8 | `regionalBoost = 4` (hipótese E3) |
| IVs Força/Impacto/Técnica 0–15, peso igual, perfeito = 1/4096, id/emissão/histórico | §9 | `rollIVs`, `Unit.serial`, `Unit.history` |
| Sem pity oculto; proteção via fragmentos, aquisição direcionada e mercado | §10 | `craftUnitFromFragments`, relicários regionais, mercado |

## Fluxo de abertura
1. Comando `openRelic(opKey)` no **host autoritativo** (hoje: host local de demonstração) sorteia tudo, persiste e só então devolve o resultado.
2. A animação apenas **apresenta** o resultado já gravado; reabrir/recarregar no meio devolve o mesmo resultado (`replayed: true`) — testado no navegador ("reconexão").
3. Pular, abertura rápida e "movimento reduzido" disponíveis. Sem quase-acerto: a animação nunca mostra uma raridade maior antes de revelar a real.

## Sorteio em duas etapas
1. Raridade pela tabela do tier (renormalizada se uma raridade não tiver personagem elegível — ex.: catálogo demo sem raridade X).
2. Personagem dentro da raridade, por peso de catálogo (Ordem do Eclipse = 0,5 no cenário hipotético; ×3 no relicário Eclipse; ×4 na origem do relicário regional).
Chance final por personagem = P(raridade) × peso/Σpesos — exibida no modal e no `EconLab`.

## Validação de oferta (§7 "valide lendários/míticos")
Simulação (semente 2027, 150 jogadores/perfil, 365 d; `docs/test-report/economy/econ-sim.md`):
- Ativo: **9,6 míticos/ano** [IC95 9,1–10,2] com a tabela §7; **5,1** [4,7–5,4] com a alternativa B (míticos ÷ ~2).
- Taxa de perfeitos observada 0,0246% (k=427, n=1,73 M; IC95 0,0224–0,0271%) — compatível com 1/4096.
- **Veredito: INCONCLUSIVO** quanto a "excesso" — falta uma meta de escassez aprovada (pergunta Q7 em `open-questions.md`). A alternativa B está pronta como configuração.

## Fora de escopo / bloqueado
- Arte final de relicários e de Zed (Full Art aprovada não está no repositório — Q1).
- Elenco real de 45 (há 13 personagens demo + cenário sintético `hip45`).
- Servidor real: o host atual roda no navegador e **não é à prova de adulteração**.
