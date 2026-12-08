# RIFTBORN — GDD atualizado (consolidação V1 → V4)

Documento-índice. A V4 (2026-12-08) prevalece sobre instruções anteriores conflitantes. Os detalhes de cada sistema
continuam em `docs/game-design/` (fichas por sistema) e as decisões em `docs/decisions/` (ADRs).

## Identidade
- **Nome:** RIFTBORN — "Nascidos do Caos" (ADR 0006). Marca **não verificada**.
- **Formato:** jogo de cartas colecionáveis multiplayer, em menus, sem mundo aberto.
- **Pilares:**
  - estratégia e blefe;
  - unidades individuais (IV);
  - raridade estética;
  - sem pay-to-win.

## Elenco de lançamento (V4 §3)
- **70 personagens, 10 por origem**, nas origens Ordem do Eclipse, Vértice, Ferrum, Coroa Partida, Instinto, Véu e Desvio.
- Lista oficial: V4 §3. Coincide com o catálogo do pacote (`app/src/assets/riftborn.generated.ts`).
- O limite anterior de 45 está **revogado**.
- **Míticos (7):**
  - Zed (protagonista)
  - Dom Marfim
  - Ômega-13
  - Aurel, Rei Sem Trono
  - Mamut Ancestral
  - Nox, Último Eclipse
  - Zeca do Trem
- A Ordem do Eclipse pertence à **Ilha das Sombras**, separada do continente.
- Os 12 personagens do protótipo ficam como **legado** arquivado, fora do lançamento.

## Sistemas
| § V4 | Sistema | Ficha / fonte |
|---|---|---|
| 4–5 | Combate e habilidades | `docs/game-design/systems/` + BALANCEAMENTO.md |
| 6 | IVs (0–15 ×3, perfeito 1/4096), 5 níveis competitivos, maestria cosmética | `docs/game-design/systems/` |
| 7–8 | Relicários (3/4/5/7/10), míticos raros, sem chaves | ECONOMIA.md, ADR 0008 |
| 9 | Coleção e decks | STATUS §1 |
| 10 | Mercado (créditos gratuitos) | ECONOMIA.md |
| 11 | Oficina de skins | ECONOMIA.md |
| 12 | Campanhas, mapa, chefões, votações | `docs/game-design/systems/meta.md` |
| 13 | 8 rankings, matchmaking, torneios, replays | ADR 0009 (local) → V4-2 (online) |
| 14 | Progressão da organização (sem vantagem de combate) | ADR 0009 |
| 15 | Clãs (50; guerras pós-lançamento) | ADR 0009 |
| 16 | Temporadas de 90 dias, passe e loja cosméticos | ADR 0009 |
| 19 | Banco, segurança, painel administrativo | ADR 0010 (V4-2) |

## Proibições que continuam valendo
- Pagamentos reais fora de sandbox.
- Venda de personagens, atributos ou níveis competitivos.
- Sorteios pagos.
- Chaves de relicário.
- Fabricação ou venda direta de míticos.
- Vantagens competitivas de assinante.
- Conversão em dinheiro real.
- Inventar lore dos personagens: fica pendente até haver texto aprovado.
