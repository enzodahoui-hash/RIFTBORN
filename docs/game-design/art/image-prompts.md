# Prompts de Imagem — Conclave (nome de trabalho)

> **STATUS: PROVISÓRIO.** Prompts em inglês (para geradores de imagem); instruções em português. Personagens e nomes não aprovados. O uso de arte gerada por IA está sujeito à política em `provenance.md` (nenhuma saída gerada é "final" sem revisão humana e checagem de originalidade). Os prompts NÃO foram executados nem testados em nenhum gerador; ajustes de sintaxe por ferramenta (pesos, parâmetros de proporção) são necessários.

## 1. Especificação técnica

| Item | Valor |
|---|---|
| Full art | Vertical 5:7. Geração em 2000x2800 px (ou maior); master final ≥ 2x o maior tamanho exibido |
| Frame break | Mesmo 5:7, personagem em camada separada com fundo transparente/chroma sólido para recorte; elementos que ultrapassam a moldura: cabeça, arma ou adereço (um por carta) |
| Zona de segurança | Rosto/olhos no terço superior; ~22% inferior livre de alto contraste (placa de stats); 6% de margem lateral para a moldura |
| Perfil de cor | sRGB; trabalhar em 16 bits quando possível |
| Nomes de arquivo | `faccao_set_cardid_layer.ext` (ex.: `sindicato_s00_don-capone_fullart.png`, `..._framebreak.png`) |

## 2. Prompt base de estilo (reutilizável)

Cole sempre ANTES do bloco do personagem.

```
STYLE BASE:
Premium comic-book illustration fused with cinematic fantasy concept art, adult, stylized, humorous yet imposing. Confident ink linework with varied line weight, bold simplified shapes, expressive caricatured faces and exaggerated body language, rich painted shading with soft gradients, tactile materials (leather, brass, steel, fur, glass, silk), volumetric light and atmospheric depth in three clear layers (foreground, character, background). Strong readable silhouette that works as a solid black shape at thumbnail size. Face and eyes in the upper third of the frame. One dominant key light from upper left, a colored rim light matching the faction accent, controlled contrast, a limited palette of 4 to 5 colors, clean separation between character and background. Original world mixing fantasy, technology and everyday life. Original character design only.
CAMERA: vertical 5:7 composition, three-quarter view, slightly low angle for imposing presence, 50mm to 85mm equivalent, shallow depth of field on the background, subject centered with dynamic diagonal.
QUALITY: highly detailed, crisp edges, professional trading-card key art, clean finish.
```

### Negativo base (sempre incluir)

```
NEGATIVE: text, letters, numbers, captions, watermark, signature, logo, brand, trademark, UI, card frame, border, stat boxes, copyrighted characters, resemblance to any existing franchise, anime screenshot, photo-real face of a real person, celebrity likeness, extra fingers, malformed hands, extra limbs, duplicated face, blurry, low resolution, muddy colors, oversaturated neon, flat lighting, cluttered background, cropped head, cut-off weapon, nudity, gore, hateful symbols, real religious symbols, real heraldry
```

### Sufixo FULL ART

```
OUTPUT: full art illustration, complete scene with environment, subject fully inside the frame, empty lower 22% of the image with low-detail dark values for a stats plate.
```

### Sufixo FRAME BREAK

```
OUTPUT: same character and pose, isolated cutout on a plain flat chroma-key background (#00FF00 or transparent), no environment, no ground shadow, no background elements, hard clean edges for masking, head and signature prop extend slightly outward (about 8 percent) beyond where the card frame would be, signature prop not cropped.
```

> Para chroma: nunca usar verde puro em Submundo/Selvagens (conflito com a paleta); usar magenta `#FF00FF` nesses casos e ajustar.

## 3. Prompts por personagem

Formato: `[STYLE BASE] + [bloco] + [sufixo] + [NEGATIVE]`. Cada bloco já traz paleta e luz. Substituir o nome interno por um codinome neutro no gerador (não usar nomes provisórios como "Capone" no prompt, para evitar mimetizar pessoa/personagem real).

### 3.1 Don Capone (codinome: "crimson-boss")
```
CHARACTER: A jovial, barrel-chested crime boss in his fifties with enormous shoulders, wide-brimmed hat, short cigar with a glowing golden ember, gold tooth grin, one raised heavy eyebrow, oversized signet ring on the extended hand, arms open in a welcoming but threatening gesture. Crimson pinstripe suit with brass-thread stripes, broad lapels, waistcoat with watch chain, cream shirt. Silhouette: inverted trapezoid torso with hat and diagonal cigar. Key light: warm bar-lamp light from upper left; brass rim light from behind right; cigar smoke catching a light beam. Palette: crimson #8E1B2E, brass #B88A3C, deep wine #2A0D12, cream #E9D8B4, gold #C9A227. Setting: casino back office with heavy velvet curtain, stacks of chips, a faint neon window far behind. Mood: charming, funny, menacing.
EXTRA AVOID: any resemblance to a historical gangster, scar on cheek, resemblance to movie mob characters or actors, real monogram.
```
**Frame break extra:** hat brim and extended ringed hand break the frame top and right.

### 3.2 Madame Rouge (codinome: "velvet-fan")
```
CHARACTER: An elegant dangerous woman in her forties, hourglass silhouette with an S-shaped trailing gown, tall bun pierced by a needle, half her face hidden behind an open lace fan whose five ribs are brass blades, one arched eyebrow, closed knowing smile, weight on one leg, hip shifted. Long crimson satin gown with a slit, black leather elbow gloves, brass collar necklace. Adult, tasteful, not explicit. Key light: soft rose-amber light from upper left; thin brass rim light behind right; specular glints on the fan blades. Palette: crimson #8E1B2E, brass #B88A3C, near-black #1A0A10, ivory #F2E6D0, coral #D9534F. Setting: private theater box with heavy curtains, blurred crystal chandelier, a mirror reflecting a slightly different room. Mood: refined, ironic, lethal.
EXTRA AVOID: femme fatale clichés from known games, designer brand patterns, exaggerated anatomy.
```
**Frame break extra:** fan blades break the frame top-right.

### 3.3 O Exilado (codinome: "broken-crown-knight")
```
CHARACTER: A fallen knight in battered royal-blue steel plate with worn gold trim, tattered two-pointed cloak, open helm showing a stubbled face and a scar through the eyebrow, a broken crown in two uneven arcs (one fragment fixed to the helm, the other hanging from the belt on a chain), both hands resting on a sword planted in the ground, head slightly bowed but gaze firm, bitter wry expression. Silhouette: a tower with a split crown. Key light: cold light from upper left through a ruined cathedral window; gold rim light on the crown from behind right; dust in light shafts. Palette: royal blue #1F3FA0, gold #D4AF37, midnight #0F1B45, steel gray #7C8499, dark bronze #5A4A22. Setting: roofless throne hall, broken columns, torn banners, open sky. Mood: grave, proud, tired humor.
EXTRA AVOID: horned dark-knight helm, crown of thorns, real coats of arms, crusader crosses.
```
**Frame break extra:** crown fragments break the frame top.

### 3.4 Kenshi (codinome: "ruler-blade-duelist")
```
CHARACTER: A disciplined swordsman in a low guard stance, long blade held diagonally, a fabric sash streaming in the wind, high ponytail, narrow shoulders, half-closed eyes and a faintly annoyed mouth, one hand firm on the grip, the other open. Long royal-blue coat with gold seams, single plate pauldron, fingerless gloves, tall boots, a sword with measurement marks engraved along its edge. Fictional martial academy style, not Japanese-specific. Key light: hard courtyard sun from upper left with cut-out shadows; gold rim light on blade and sash. Palette: royal blue #1F3FA0, gold #D4AF37, off-white #E8E4D8, ink navy #10142B, periwinkle #8A93B8. Setting: academy courtyard with arches, falling leaves, bronze bell. Mood: strict, comically serious, imposing.
EXTRA AVOID: samurai armor, katana cliches from known fighting games, red accents.
```
**Frame break extra:** blade tip and sash break the frame diagonally.

### 3.5 Nyx (codinome: "shadow-thief")
```
CHARACTER: A slim hooded thief crouching on tiptoes, hood with two points, a detached cast shadow on the wall in a different pose, reverse-grip dagger whose blade looks like cut-out shadow, a calling card between two fingers, glowing cat-like eyes, one corner of the mouth raised in mischief, cloth mask over nose, one hand touching her own shadow. Long black coat lined with teal, belts, thin gloves, wet matte leather. Key light: cool neon street light from lower right (deliberate exception); teal rim light behind left; most of the body in shadow. Palette: deep teal #0E6B6B, ink black #0B0F14, bright teal #3FD0C0, slate #1B2B33, gray-green #8FA9A6. Setting: rainy alley with cables and signs, steam, puddles reflecting a different city. Mood: playful, mysterious, sly.
EXTRA AVOID: white-hooded assassins from stealth franchises, skin-tight cat burglar suits, blue mutant skin with yellow eyes.
```
**Frame break extra:** hood points and dagger break the frame; keep the shadow as a separate layer if possible.

### 3.6 Mão Leve (codinome: "pocket-rascal")
```
CHARACTER: A small agile pickpocket mid-sneak, crooked cap, one long arm extended holding a stolen item (a pocket watch), toothy friendly grin, high eyebrows, innocent big eyes, free hand making a "shh" gesture, running leg in an arc. Waistcoat full of mismatched pockets with a sock, a tiara and keys hanging out, striped teal shirt, baggy tied pants, thin leather gloves. Key light: warm market lantern light from upper left; teal rim light. Palette: teal #0E6B6B, ink black #0B0F14, warm yellow #E3B23C, cream #F1E9D2, green teal #2E8F7F. Setting: night street market with stalls, paper lanterns, blurred vendors. Mood: cheeky, funny, lovable.
EXTRA AVOID: striped prisoner outfit with a money sack, anthropomorphic fox or cat thieves from known franchises.
```
**Frame break extra:** the extended arm with stolen watch breaks the frame right.

### 3.7 Dr. Glitch (codinome: "chaos-scientist")
```
CHARACTER: A delighted chaotic scientist in a lab coat with one short sleeve, hair standing in a static-charged arc, mismatched lens glasses, a mechanical arm with open tool compartments, wide eyes with different pupil sizes, manic delighted grin, leaning forward with fingers conducting the air, one foot off the ground. White frosted lab coat splashed with cyan ink, brass-tech glasses, insulated glove, hanging cables. Key light: blue-cyan holographic screen light from lower front; cold white rim light behind right; subtle chromatic aberration at the edges (no text). Palette: cyan #27C6E0, ice white #EAF7FB, deep blue #0C3B52, hot pink #FF4FA3, gray #9AA9B3. Setting: hexagonal modular lab, tubes of glowing fluid, a small unstable portal. Mood: joyful chaos, genius.
EXTRA AVOID: white wild-haired doctors from famous films or cartoons, green goggles, any readable code or text on screens.
```
**Frame break extra:** hair arc and tool arm break the frame.

### 3.8 MK-09 (codinome: "polite-sentinel")
```
CHARACTER: A tall polished containment automaton with a cylindrical torso, dome head with a horizontal visor showing two expressive bar-shaped eyes (gentle, slightly confused), mismatched arms (one claw, one disc shield), short feet, a loose cable tie at the neck, a small potted plant strapped to the shoulder. Matte ice-white shell with cyan stripes, exposed joints, brushed aluminum, glass, status lights. Key light: diffuse lab light from upper left; strong cyan rim light on visor and joints; clean specular reflections. Palette: ice white #EAF7FB, cyan #27C6E0, slate #5C6B75, dark #1B2A33, amber #F2B24C. Setting: containment corridor with hexagonal doors and soft amber emergency light in the background. Mood: naive, solemn, quietly funny.
EXTRA AVOID: single red eye, any known robot (Wall-E, Baymax, Bastion, Iron Giant, Mega Man), lettering.
```
**Frame break extra:** dome head and plant break the frame top.

### 3.9 Brutus (codinome: "stone-clan-champion")
```
CHARACTER: A colossal muscular champion with a huge inverted-triangle body, shoulders bigger than the head, fists like wrecking balls, square jaw, a single thick eyebrow, proud footballer-like grin, crooked nose, hunched attacking stride, knuckles knocking together. Cured pelts, shoulder guard made of a horn-like shell, wood and stone bracers, amber pigment tattoos, a log club with living roots and one stubborn flower growing from it. Invented culture, not based on any real people. Key light: warm campfire light from upper left; moss-green rim light behind right; dust and sparks. Palette: amber #D98A1E, moss #4F5D2A, dark brown #3A2412, bone #C9B58A, earth #8C5A2B. Setting: stone arena with totems and bones, campfire smoke, dusty sky. Mood: strong, naive, protective.
EXTRA AVOID: green orcs, Hulk-like giants, spiked shoulder pads from tabletop wargames, real tribal imagery.
```
**Frame break extra:** club and fist break the frame.

### 3.10 Frangolino (codinome: "rooster-hero")
```
CHARACTER: A small round anthropomorphic rooster hero standing like a general, huge three-pointed comb, puffed chest, blade-like spurs, short cape, beak raised, one feather-eyebrow arched in challenge, wing pointing to the horizon, shot from a low angle for monumental scale. Breastplate of wood and tiny brass, cape made of a patched sack, pot-helmet with the comb sticking out, pointed boots, a short sword with a bell-shaped hilt. Key light: golden dawn light from upper left; strong amber rim light on feathers; god rays. Palette: amber #D98A1E, moss #4F5D2A, red comb #B3261E, cream #F4E3B5, dark brown #3E2A18. Setting: farmyard fence and clay hill at sunrise, enormous sun behind. Mood: ridiculous and heroic at once.
EXTRA AVOID: Foghorn Leghorn, Chicken Little, Torchic, fast-food chicken mascots, commercial mascot poses.
```
**Frame break extra:** comb and sword raised past the frame top.

### 3.11 Mordek (codinome: "deep-priest")
```
CHARACTER: A theatrical deep-sea priest with a long teardrop-shaped robe, a tall wave-shaped mitre, a staff topped with a twisted anchor and a pearl eye, long hands, sunken eyes with bioluminescent glow, thin smile, arms open as in a sermon, head tilted back. Deep violet vestments trimmed with shells and pearls, veil of seaweed, black coral medallion, wet silk. Do not use any real religious symbol. Key light: murky surface light from above left with turbid rays; cyan-teal bioluminescent rim light behind; floating particles. Palette: violet #5B2A9E, deep blue #0B1F4A, bioluminescent cyan #2FD6C4, lilac #C8B6E2, abyss black #0A0A1A. Setting: submerged temple with coral columns, a staircase descending into darkness, a blurred school of fish. Mood: fervent, ominous, absurdly pompous.
EXTRA AVOID: Cthulhu, Dagon, Ursula, Davy Jones, Sith robes, Christian mitre or cross.
```
**Frame break extra:** mitre and staff break the frame top.

### 3.12 Vespera (codinome: "twilight-entity")
```
CHARACTER: A tall serene twilight entity with a lower body dissolving into waves and veil, large crescent-shaped horns, one arm extended holding a low glowing sphere (a tiny tide inside glass), eyes closed or half open with a glow, faint enigmatic smile, floating pose, offering the sphere like an invitation. Translucent gradient violet-to-blue tunic, crystal shoulder pieces, pearl jewelry, liquid silk, mist. Key light: low frontal light from the sphere; secondary pink horizon light behind; soft light-violet rim. Palette: violet #5B2A9E, deep blue #0B1F4A, pink #F29AC2, sky blue #7FA7E8, pale lavender #E9E3F7. Setting: a horizon where sea and sky invert, the tide rising upward, stars on the water surface. Mood: calm, mysterious, subtly playful.
EXTRA AVOID: moon goddess characters from known games, ice queens, mermaids, generic fantasy queens.
```
**Frame break extra:** horns and sphere-bearing hand break the frame.

## 4. Checklist de revisão por carta (cada personagem, cada variante)

Marcar ✔ / ✘ / n.a., com revisor e data. Nenhuma arte sai de "rascunho" sem tudo ✔.

| # | Item | Critério |
|---|---|---|
| 1 | Silhueta | Preto total reconhecível a 96 px; adereço-assinatura visível |
| 2 | Paleta | 4–5 cores da faixa da facção; hue dominante correto; sem cor-intrusa fora da skin Corrompida |
| 3 | Escala de cinza | Valores separam personagem e fundo; facção e (depois) raridade legíveis sem cor |
| 4 | Rosto | Olhos e expressão legíveis a 96 px, no terço superior |
| 5 | Zona de UI | 22% inferior sem alto contraste; margens para moldura OK |
| 6 | Luz | Direção principal e contorno conforme a ficha; consistente na carta |
| 7 | Anatomia/artefatos | Mãos, dedos, olhos, simetria, objetos duplicados, texto fantasma ou pseudo-letras |
| 8 | Texto/marca | Nenhum texto, logo, assinatura, marca-d'água ou símbolo real |
| 9 | Originalidade | Busca reversa de imagem (≥ 2 ferramentas); comparação lado a lado com a lista "Evitar"; sem semelhança com IP |
| 10 | Conteúdo | Sem nudez explícita, gore, símbolos de ódio ou religiosos reais; adequado à classificação-alvo |
| 11 | Frame break | Recorte limpo, sem franja de chroma, adereço não cortado, elemento fora da moldura não cobre o texto/stats |
| 12 | Camadas e arquivos | Nomes conforme convenção; resolução ≥ spec; perfil sRGB; peso dentro do orçamento |
| 13 | Variantes | Skin muda ≤ 1 silhueta, 1 paleta, 1 luz; personagem ainda reconhecível |
| 14 | Proveniência | Linha registrada em `provenance.md` (ferramenta, prompt, seed, data, revisor) |

## 5. Notas de uso

- Gerar 8–16 variações por carta, escolher 1, e registrar seed e versão do modelo.
- Para as skins: reutilize o bloco do personagem e acrescente "VARIANT:" com as mudanças da `character-bible.md` (secção do personagem). Mantenha a pose e o enquadramento para comparar.
- Manter consistência de personagem entre gerações exige referência visual própria (imagem aprovada como referência de imagem, quando a ferramenta permitir), não referências de terceiros.
- Limitações: não há garantia de que o gerador respeite negativos ou proporção exata; o recorte do frame break pode exigir pós-produção manual.
