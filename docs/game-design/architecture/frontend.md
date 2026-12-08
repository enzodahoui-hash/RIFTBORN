# Arquitetura do cliente web (protótipo — Etapa 01)

Stack e justificativa: ver `docs/decisions/0003-frontend-prototype-stack.md` (**proposto, aguardando aprovação**).
Aplicação em `/home/user/app`. Comandos: `npm run dev`, `npm run build`, `npm run build:lab` (inclui laboratórios), `node tests/e2e.mjs`.

## Camadas e dependências (setas = "pode importar")
```
screens ─▶ ui, cards, arena, art, audio, state, demo, config, domain
cards/arena ─▶ art, state(fx), config, domain, audio
art ─▶ domain, config, lib
state ─▶ (nada de UI)
demo ─▶ domain, config, lib          ← dados fictícios isolados; trocar por API depois
domain ─▶ nada                        ← tipos puros: CharacterDef, CardUnit, SkinDef, IVs, CosmeticAttrs…
config/provisional.ts                 ← TODO valor de regra provisório fica aqui (deckSize, ivMax…)
```
Regra do `modular-game-architecture`: domínio não importa UI. O núcleo de regras de combate **não existe** (proibido nesta etapa); a `CombatStage` só coreografa eventos nomeados e não contém matemática.

## Separações exigidas
- **Personagem × cópia**: `CharacterDef` (definição compartilhada) × `CardUnit` (cópia individual com IVs, cosméticos, histórico, proprietários).
- **Competitivo × estético**: `IVs` e atributos base × `CosmeticAttrs` (skin, acabamento, variante, padrão, série, edição, temporada, limitada). Nada estético altera poder.
- **Domínio × visão**: a UI só lê `CardView` (`cards/viewModel.ts`), nunca `CardUnit` diretamente.
- **Demo × real**: tudo fictício vive em `src/demo` e é marcado `demo: true`; selos "DEMO" na interface (desligáveis em Ajustes).

## Módulos reservados (não implementados)
`RESERVED_MODULES` em `src/routes.ts`: clãs, alianças, territórios, equipamentos. Cada um ganhará chave de rota, slot de navegação e *feature flag* sem mexer no shell. `CardUnit` pode receber `equipment[]` sem quebrar `CardView`.

## Carta (`src/cards/Card.tsx`)
Proporção 5:7, escala por *container queries* (`cqw`). Seis variantes: `compact` (coleção), `arena`, `inspect`, `market`, `cinematic`, `deck`.
Camadas (de baixo para cima): aura → casca (janela: fundo-longe, meio, grade; moldura SVG) → personagem (quebra de moldura via `clip-path` ajustável) → primeiro plano → placas SVG → texto HTML → efeitos (tom, holo, listras, brilho, glitter, estrelas, nebulosa, rachaduras, spot, sombra, rim, textura, partículas).
Detalhes que importam:
- Ponteiro/toque → variáveis CSS (`--rx --ry --px --py --mx --my --pa --ph`) escritas por `useTilt` **sem re-render**; no celular o toque faz o mesmo papel; giroscópio não é usado.
- Cada cópia tem padrão próprio via `patternFromSeed(seed)` (ângulo, matiz, escala, glitter, estrelas, rachaduras).
- **Lição técnica registrada:** camadas com `mix-blend-mode` só misturam com a arte se estiverem no *mesmo contexto de empilhamento*. O contêiner de FX usa `display: contents` e o recorte do contorno é aplicado por camada. (Antes, um `clip-path` no contêiner isolava as camadas e produzia um véu cinza sobre cartas escuras.)

## Qualidade e acessibilidade (`state/fx.ts`)
`FxProfile` = f(configurações, dispositivo): níveis baixa/média/alta/ultra, *reduced motion* (sistema ou manual), efeitos pesados ligáveis. Atributos em `<html>`: `data-quality/motion/reduced/contrast`. Animações contínuas só com a classe `.ambient`. Baixa qualidade: sem inclinação, sem partículas, sem paralaxe.

## Áudio (`src/audio/engine.ts`)
Barramentos independentes `master → {music, sfx, ui}`, mudo global, legendas de som (pílula) como alternativa de acessibilidade. Todos os sons são sintetizados (WebAudio) = **placeholder de arquitetura**, não áudio final.

## Laboratórios (somente desenvolvimento)
`#/lab`: **Card Lab** (A/B, simulação de dispositivo, qualidade, fonte de luz arrastável, predefinições, medidor de FPS, JSON copiável) e **Combat Lab** (11 eventos visuais com velocidade ajustável). Incluídos só em `import.meta.env.DEV` ou `VITE_ENABLE_LAB=true`.
> Não é controle de acesso: com servidor, ferramentas administrativas precisam de autorização real.

## Persistência
`localStorage` via `createStore`. Somente configurações, perfil demo, favoritas, votos e decks demo. Não existe conta, servidor ou verdade autoritativa.
