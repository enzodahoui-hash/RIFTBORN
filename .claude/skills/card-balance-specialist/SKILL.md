---
name: card-balance-specialist
description: Mathematical balancing of collectible cards - stat/ability cost models, power budgets, win-rate and pick-rate targets with confidence intervals, power-creep policy and balance change notes. Use when assigning stats or costs to cards, evaluating whether a card or deck is overpowered, setting statistical targets, planning nerfs/buffs or new sets. Not for round structure (card-combat-designer), economy prices (virtual-game-economy) or running the simulations themselves (battle-simulation-tester).
---

# Card Balance Specialist

Balance means *every choice is worth considering*, not that every card is equal. Rarity must never be a power proxy unless the design explicitly says so (see `collectible-rarity-system`).

## Inputs
Combat spec (`docs/game-design/combat.md`), card list or archetype matrix, IV spread (`individual-values-system`), target win-rate band, telemetry/simulation results if any.

## Method
1. **Build a power-budget model.** Choose the base currency (e.g. 1 "point" = 1 Power). Price each stat and ability in points by fitting a cost function on reference cards (linear regression or hand-solved), then require `Σ cost(stat, ability) ≤ budget(level/energy tier)`. Document every ability's cost with its derivation. Outliers (cards ≥1.5σ from the fitted line) are flagged for review, not auto-fixed.
2. **Price conditional abilities by expected value**: `value × P(condition)`. Estimate P from simulation, not intuition.
3. **Include the IV spread in the budget.** If IVs scale stats by ±x%, the worst and best instance of a card must both lie inside the allowed power band (default: best/worst ratio ≤ 1.10 in ranked play, or normalise by brackets).
4. **Set targets before measuring.** Defaults: each card included in decks wins 45–55% (Wilson 95% CI inside the band), each archetype 47–53%, pick rate of no single card >60% of decks in its faction, first-mover advantage 48–52%.
5. **Size the samples.** Games needed for a ±E win-rate interval at 95%: `n ≈ 1.96² · p(1−p) / E²` → ±1% needs ≈9,600 games per tested cell; ±3% ≈1,070. Report intervals, never bare percentages; do not act on cells whose interval straddles the band.
6. **Diagnose dominance by the offending term**, not by blanket nerfs: cost, condition frequency, stat, synergy or counterplay gap. Prefer changing cost/condition over raw stats to preserve card identity.
7. **Measure diversity**: share of decks per archetype, Herfindahl index (`HHI = Σ share²`, healthy < 0.15 for ≥8 archetypes), and counter-matrix coverage (each archetype has ≥1 favourable and ≥1 unfavourable matchup).
8. **Power-creep policy**: new sets add *options* (sideways), not strictly better cards. A new card may exceed the budget by ≤5% only if it is narrower. Maintain a rotation/rebalance cadence and publish it.
9. **Change protocol**: one lever per change, a *Balance Change Note* (card, old→new, hypothesis, predicted metric shift, falsifying metric, rollback condition), re-simulate, then ship. Avoid changing >10% of the pool at once.
10. **Economic side effects**: a nerf devalues cards players own. Coordinate with `virtual-game-economy` (compensation, no-refund policy) before shipping nerfs to tradable cards.

## Validation criteria
- Every card has a documented budget derivation and falls within ±1.5σ or has a written justification.
- Simulation report with confidence intervals for all headline claims.
- No strictly dominated card (same or worse in every dimension than another at same cost).
- No card whose removal changes the best deck by >5% win rate without an explicit "build-around" design note.
- Balance Change Note exists for each shipped change.

## Example
Card A: Power 6, Damage 3, ability "+2 Power if you lost last round" (P≈0.35 → EV 0.7). Effective cost = price(Power 6) + price(Damage 3) + 0.7 points for the ability; compare it with the line fitted for the cost tier; if above +1.5σ, raise its cost or lower the condition's bonus rather than cutting Power.

## Output
`docs/game-design/balance-model.md` (cost table, targets, diversity metrics) and per-change notes in `docs/decisions/`.

## Related
`evaluating-gameplay-balance` (log-based balance evaluation), `battle-simulation-tester`, `card-combat-designer`.
