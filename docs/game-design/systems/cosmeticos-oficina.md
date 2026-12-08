# Cosméticos, Oficina e raridade estética — ficha de sistema

> Valores **experimentais** (`econ-0.5.0-exp`). Código: `app/src/economy/inventory.ts`, `catalog.ts`, `app/src/screens/Workshop.tsx`.

## Princípios aprovados
- Raridade estética (E1–E5) é **separada** da raridade competitiva e não dá poder (§15, regra permanente 3).
- Relicários cosméticos são categoria própria (Comum 3, Raro 4, Épico 5 espaços) e o inventário cosmético é **independente** da coleção: a skin pode ser guardada sem possuir o personagem (§11–12).
- Skins de Zed (6, narrativas) existem no catálogo com disponibilidade `pendente-aprovacao` e **não podem ser sorteadas nem fabricadas** (§19) — coberto por teste.

## Oficina (§13)
| Receita | Regra | Custo | Implementação |
|---|---|---|---|
| A — Ativar | fragmento + essência → **a mesma** skin | essência 40/90/200 por E2/E3/E4 (hipótese E7) | `activateSkin` |
| B — Transformar | **3 fragmentos quaisquer** (itens distintos, de qualquer skin, inclusive iguais) → 1 skin permanente aleatória (E2 60%, E3 30%, E4 10%); nunca devolve fragmento; sem custo extra | 0 | `transformFragments` |
| C — Desencantar | fragmento → essência (6/12/25) | — | `disenchantFragment` |

- **Proibido e testado:** 3 fragmentos iguais garantindo a mesma skin. A receita B aceita quaisquer 3 fragmentos (3 itens distintos — `BAD_INPUT` se repetir o mesmo item), mas o resultado é **sempre** sorteado pela tabela pública, nunca derivado dos fragmentos de entrada.
- Política para resultado já possuído é configurável (`duplicatePolicy`: `permitir` hoje; alternativa `evitar-se-possivel` já implementada — hipótese E8).
- Ciclos infinitos: `validateConfig` verifica que nenhuma sequência desencantar→ativar→… gera valor líquido (teste dedicado).
- Proveniência premium contamina o resultado: essência premium gasta numa ativação gera skin não negociável e não convertível em créditos.

## Forja (§14)
3 espaços por clique ou arrasto; resultado **calculado antes** da animação; "Pular" e opção de efeitos pesados desligáveis (e respeito a movimento reduzido).

## Variações (§16–18)
- **Edições normais** vs **edições vinculadas** (`bound`): a edição vinculada viaja com a unidade e não pode ser desequipada/separada.
- **Acabamentos** (`FINISH_DEFS`), incluindo **Eclipse Carmesim**.
- **Padrões determinísticos**: `patternSeed` inteiro por instância; mesmo seed = mesmo padrão.
- **Edições numeradas com teto** (`fundadores`, teto 100, esgotamento → `EDITION_SOLD_OUT`) vs **sazonais** (`temporada-1`, sem teto numérico).

## Escassez (§20)
`characterScarcity`/`inspectUnit` contam apenas o universo existente e mostram o rótulo "DEMONSTRAÇÃO: números contam apenas o universo local". **Nenhum número de circulação é inventado.**

## Pendências
Arte final de skins/acabamentos (placeholders rotulados em `app/public/assets/`), monetização premium (não implementada; apenas loja simulada no laboratório, recusada em produção).
