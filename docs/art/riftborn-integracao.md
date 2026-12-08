# RIFTBORN — catálogo de artes: como funciona e como acrescentar artes

## Onde ficam as coisas
| O quê | Onde | Público? |
|---|---|---|
| Full Arts aprovadas (`individual_aprovada`) + variantes 480/960 px | `app/public/art/riftborn/<origem>/<id>.webp` | sim |
| Artes a validar (`validar_correspondencia_e_versao`, inclui Zed) | `app/art-staging/riftborn/` | **não** (só a tela dev de auditoria) |
| Triagem, pranchas, conceitos alternativos | **não importados** (ficam no pacote do usuário) | não |
| Referência do menu | `docs/art/referencias/menu-principal.webp` | não |
| Catálogo gerado (70 candidatos + 45 não importados) | `app/src/assets/riftborn.generated.ts` | — |
| Origens, paletas, destaque do menu | `app/src/config/riftborn.ts` | — |
| Marca | `app/src/config/brand.ts` | — |
| Associação arte ↔ personagem **jogável** | `app/src/art/rasterArt.ts` (`full`) | — |
| Fontes do pacote (GDD, catálogo, manifesto) | `docs/game-design/riftborn/` | — |

## Acrescentar ou substituir artes
1. Atualize o pacote (WebP + `assets/manifest.json` com SHA-256, dimensões e status; `personagens.json` com o caminho e o status).
2. Rode na pasta `app/`:
   ```bash
   npm run import:riftborn -- /caminho/para/RIFTBORN_kit
   ```
   O script confere SHA-256 e dimensões de **todos** os arquivos (aborta se algo divergir), copia só o que está aprovado, nunca sobrescreve um arquivo existente com conteúdo diferente e nunca importa triagem/pranchas. Requer ImageMagick (`convert`, `identify`).
3. Rode `npm run test:riftborn` (correspondência e ausência de vazamentos) e confira a tela **Assets** (`#/assets`, só em desenvolvimento).
4. Para promover uma arte de staging: mudar o status no pacote para `individual_aprovada` e reimportar. **Zed** só após conferência da versão aprovada e revisão de originalidade.
5. Para usar a arte numa carta de **combate**, o personagem precisa existir no ruleset (`app/src/combat/content.ts`) com regras aprovadas; então adicione `RASTER_ART[<id do jogo>] = { full: { src, srcSet, focal }, final: true, provenance: {...} }`.

## Regras de apresentação
- Full Arts não têm texto nem moldura; a carta `FullArtCard` monta as camadas (arte → vinheta → moldura por raridade → selo de origem → estrelas → placa de nome → atributos → faixa de status).
- Recorte: `object-fit: cover` com foco em 50% / 16% para preservar rostos; sem distorção.
- `loading="lazy"`, `srcset` 480/960/original, dimensões declaradas; fallback neutro identificado ("Full Art pendente" / "Arte em validação") quando o arquivo falha ou não existe.
- Atributos só vêm do ruleset real; candidatos mostram "Atributos e habilidades pendentes de aprovação".

## Correspondência de Ferrum (corrigida no pacote v1, verificada visualmente e por teste)
Ômega-13 = androide negro · Dra. Íris Volt = cientista elétrica · Pixel = hacker · Atlas de Sucata = gigante de sucata · Capitã Ampere = comandante · Dr. Parafuso = inventor.

## Validação de identidade das artes em staging (2026-12-08)

- **Como:** o registro `docs/art/validacao-identidade.json` liga cada decisão ao **SHA-256** do arquivo. O importador `scripts/import-riftborn.ts` só promove uma arte `validar_correspondencia_e_versao` a público quando há `decisao: "promover"` com o mesmo hash. O nome do arquivo nunca conta como evidência.
- **Promovidas:**
  - **Zed:** conferido com a prancha de personagem, que tem os mesmos atributos e habilidades aprovados.
  - **Oniro, Karasu, Homem da Meia-Noite e Cartomante Cega.**
  - **Morgana dos Espelhos:** evidência fraca (sem espelho visível); apoiada na aprovação do conceito.
- **Fica em staging:** Taro, que é a primeira versão. Use o conceito reformulado quando ele chegar.
- **Resultado:** 40 artes individuais servidas (34 + 6) e 1 em staging. As cópias promovidas saíram de `art-staging/`; o git registra a mudança como movimentação.

## Pacote V2 — recortes provisórios (2026-12-08)

- **Importação:**
  - Comando: `npm run import:riftborn-v2 -- <pasta RIFTBORN_V2>`.
  - O script confere as dimensões e registra o SHA-256 (o manifesto V2 não traz hashes). O resultado vai para `public/art/riftborn/v2/`.
  - As 4 referências completas (mockups) ficam só em `docs/art/referencias/v2-*.webp`; não são servidas.
- **Catálogo central:**
  - `src/config/assetCatalog.ts` mapeia chaves semânticas para arquivos: emblema de origem, emblema de ranking, relicário por faixa, fundo de arena, oficina, mapa e logo.
  - O catálogo antigo `src/assets/manifest.ts` (usado por `AssetImg`) aponta os mesmos IDs (`relic.*`, `scene.oficina`, `emblem.origin.*`, `emblem.rank.*`, `arena.*`, `brand.logo`) para os recortes, com o estado `provisorio`.
  - Para trocar um asset: reimporte ou edite um mapeamento. As telas não mudam.
- **Regras aplicadas:**
  - Nada é ampliado acima do tamanho nativo. Emblemas: ≤ 118×102. Arena: 221×192, centralizada sobre a atmosfera em CSS da batalha, não esticada.
  - Fundos pretos embutidos: `mix-blend-mode: screen` nos emblemas.
  - Rótulo "Recorte provisório" onde a arte aparece como objeto.
- **Onde aparece:**
  - Menu: logo, 7 emblemas no rodapé, relicário Eclipse no painel, composição mítica.
  - Câmara dos Relicários: 5 relicários e o cosmético.
  - Oficina: cena.
  - Arena: prévia na seleção e fundo da batalha.
  - Elenco: emblema da origem.
  - Ranking e mapa: módulos 08–12.

## Menu com os personagens míticos (referência V2 aprovada)

- **Composição** (`src/config/menuComposition.ts`): 4 personagens atrás (Nox, Aurel, Mamut Ancestral, Ômega-13) e 3 na frente (Don Marfim, **Zed ao centro**, Zeca do Trem).
- **Arte pendente** (Aurel, Zeca do Trem): marcador com o emblema e "Full Art pendente". Arte de staging nunca é usada.
- **Fallback automático:** o trio Kaori · Zed · Renji, se o aval for retirado ou se Zed perder a arte servida.
- **Bug corrigido:** a animação de `background-position` das partículas do fundo fazia o Chromium deixar de pintar as artes mascaradas acima dela. Agora as partículas se movem por `transform`. Há um teste de navegador que garante que Zed é pintado.
