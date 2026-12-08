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
