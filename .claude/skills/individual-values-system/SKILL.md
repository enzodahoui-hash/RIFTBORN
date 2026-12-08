---
name: individual-values-system
description: Designs per-copy hidden attributes (IVs, Pokémon GO-style) so two copies of the same card differ in quality - value ranges, distributions, perfection score, probabilities of perfect rolls, power impact limits, reroll/upgrade mechanics, storage and display. Use when deciding how individual card instances are generated, how much IVs may affect combat, how rare a "perfect" copy is, or how IVs interact with market value. Not for visual rarity (collectible-rarity-system) or for card base stats (card-balance-specialist).
---

# Individual Values System

Species-level stats (the *card*) are shared; IVs are rolled **once per instance** (the *copy*) and stored. They create collecting depth and a hunt for perfection, but they can also break fairness and the market if the effect is too large.

## Design decisions (record each as an ADR)
1. **Which stats roll.** Default: 3 independent IVs (e.g. Power, Damage, Energy efficiency), integer 0–15 → 4,096 combinations. Alternatives: 4 stats × 0–10, or 1 composite.
2. **Distribution.**
   - *Uniform* (Pokémon GO wild): simple, perfect = 1/16³ = 1/4096 (0.024%).
   - *Sum of dice / binomial-like*: bunches copies near average, perfect copies much rarer; good for scarcity but harsh on newcomers.
   - *Floor-raised* (e.g. min 10 for special sources): guarantees decent copies from paid/event sources without making perfects common.
3. **Perfection score.** `perfection = (ΣIV) / (n·max)`. Show as a percentage or tier label/stars (appraisal), not raw numbers only; keep the raw values inspectable for experts.
4. **Power impact cap.** Effective stat = `base × (1 + k · IV/max)`. Choose k so best vs worst copy differs by ≤ ~8–10% in the affected stat. Design question: *should ranked play ignore IVs* (normalised stats) or allow them within brackets (as GO leagues cap CP)? Default recommendation: IVs affect casual and collection value; ranked uses a cap or bracket so skill dominates.
5. **Reroll/upgrade mechanics** (sinks): reroll one IV at a cost, "reforge" with guaranteed floor, duplicate fusion. Each must have bounded expected value (see Maths) and an economy sink role.
6. **Provenance.** Store `rolled_at`, `source` (pack/event/craft), and RNG audit id for dispute handling.

## Maths cheat-sheet
- Combinations: `(max+1)^n`; n=3, max=15 → 4096.
- Perfect (uniform): `1/(max+1)^n`.
- Copies within *d* total points of perfect, uniform, n=3: `C(d+3,3)` combos (d=2 → 10/4096 = 0.24%).
- Expected pulls to first perfect: `1/p` (geometric); P(at least one in N) `= 1 − (1−p)^N`. For 4096 combos, N=2,839 gives 50%.
- Reroll one IV with floor f: `E[new] = (f+max)/2`; compute expected cost to reach a target with the geometric formula before pricing.
- Verify generators with a chi-square goodness-of-fit over ≥100·(#bins) samples; bins with expected count <5 must be merged.

## Method
1. State the fantasy (hunt for perfect copies? just flavour?) and the maximum acceptable combat impact.
2. Pick stats, range, distribution; compute the probability table and publish it internally.
3. Tie into the balance model (`card-balance-specialist`): both extremes must be inside the allowed band.
4. Define sources and their IV floors; price in `virtual-game-economy`.
5. Define UI: appraisal, sort/filter by perfection, comparison of copies (`card-game-ui-designer`).
6. Define data model (conceptual): `card_definition(id, base_stats…)` vs `card_instance(id, definition_id, owner_id, iv_a, iv_b, iv_c, …)` — IVs immutable except via audited mutation events. Generated **server-side only** with a CSPRNG; never trust the client.
7. Security review with `game-security-auditor` (RNG seeding, reroll replay, duplication).

## Validation criteria
- Probability table exists and sums to 1; generator test passes chi-square (p>0.01) in CI.
- Best vs worst copy power gap within the declared cap in the balance simulation.
- No reroll loop yields positive expected value in currency terms (simulate).
- IVs cannot be inferred or modified client-side.
- Market impact assessed: tradable high-IV copies create a price premium; define fees/limits in `marketplace-architect`.

## Example
3 IVs 0–15 uniform, k = 0.10 on Power: a 15/15/15 copy has Power ×1.10 vs ×1.00 for 0/0/0; 45/45 perfect = 1 in 4,096; ≥ 43/45 = 10 in 4,096.

## Related
`collectible-rarity-system`, `virtual-game-economy`, `battle-simulation-tester`.
