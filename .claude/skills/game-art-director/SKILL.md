---
name: game-art-director
description: Art direction for collectible cards - style guide, card frame and layer system, rarity visual language, finishes (foil/holo), pattern variants, typography, palette, asset specs, AI-assisted art provenance policy, originality checks and review checklists. Use when defining the visual identity, writing art briefs, designing card templates or reviewing art for consistency and legibility. Not for UI layout of menus (card-game-ui-designer) or animation timing (gamedev-game-feel-designer).
---

# Game Art Director

Cards are small, repeated, collectable images: **consistency and legibility beat detail**. A coherent visual system lets thousands of cards feel like one world and lets rarity be read at a glance.

## Method
1. **Pillars & mood.** Define 3 visual pillars (e.g. *bold silhouettes*, *saturated faction palettes*, *tactile materials*) and 5 reference boards. Write "do / don't" examples. Avoid imitating the look of existing IP (Urban Rivals, Pokémon, CS skins): original world, factions, shapes and names.
2. **Layered card model** (so variants are cheap and data-driven): `background → character art → frame (by tier) → faction emblem → stats plate → text → finish overlay (foil/holo mask) → wear overlay → pattern layer → serial/edition stamp`. Each layer is a separate asset or parameter so wear, pattern and finish can be generated per instance.
3. **Rarity visual ladder.** Each tier adds *one* clear cue (frame material, gem count, glow, animated finish) while keeping the same layout; verify distinguishability in grayscale and colour-blind simulation; never rely on hue alone.
4. **Faction identity.** One dominant hue + one accent + one shape language per faction; check pairwise contrast between factions at thumbnail size.
5. **Typography.** One display face for names, one text face for rules; min sizes per card scale (coordinate with `card-game-ui-designer`); verify number legibility (stats are the most important glyphs).
6. **Composition rules.** Focal point in upper-third; faces/eyes visible at thumbnail; reserve safe zones for UI overlays; consistent light direction; silhouette test (blackened art still recognisable).
7. **Cosmetic variation systems.** Wear (scratches/dirt masks mapped from float), pattern seeds (deterministic procedural arrangement from integer seed), finishes (masks + shader params). Define parameter ranges and a preview matrix to ensure every combination looks acceptable; ban combinations that hide stats.
8. **Production pipeline & specs.** Master art ≥ 2× the largest display size (document px sizes and aspect ratio), colour profile, naming convention `faction_set_cardid_layer.ext`, versioning, texture atlas/compression targets (with `gamedev-optimization-compatibility`), file size budget per card.
9. **Provenance & licensing.** Track source of every asset (artist, contract, licence, model/prompt if AI-assisted, date). Policy decision (ADR) on AI-generated art: allowed uses, human review, disclosure, copyright/legal check, platform store rules. No unlicensed fonts/stock; keep proof of rights.
10. **Review checklist per card**: palette in faction range · silhouette reads · text legible at thumbnail · tier cues correct · no accidental IP resemblance (reverse image search) · no problematic content · layers exported to spec.

## Art brief template
`Card name · faction · tier · role/fantasy (1 line) · composition (pose, camera, focal) · palette · key props · forbidden elements · variants needed · size/format · reference boards · deadline`.

## Validation criteria
- Style guide + 10 pilot cards pass the checklist and a 3-user "which is rarer / which faction" test ≥ 90% correct.
- All rarity tiers distinguishable in grayscale.
- Every variant combination preview-checked; asset spec documented and automatically validated later.
- Provenance recorded for 100% of assets.

## Output
`docs/game-design/art/` (style guide, layer spec, briefs) and decisions in `docs/decisions/`.

## Related
`card-game-ui-designer`, `collectible-rarity-system`, `gamedev-game-feel-designer`.
