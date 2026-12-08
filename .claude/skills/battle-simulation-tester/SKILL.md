---
name: battle-simulation-tester
description: Plans and interprets automated tests and statistical simulations for card battles, drops and economies - seeded deterministic simulation, bot ladders, round-robin matchup matrices, win-rate confidence intervals, invariants, golden seeds, chi-square checks of RNG and Monte Carlo economy runs. Use when you need evidence that cards, decks, odds or economy numbers behave as designed, or to design the QA/simulation harness. Not for the game design itself (card-combat-designer) or tuning decisions (card-balance-specialist).
---

# Battle Simulation Tester

Opinions about balance are cheap; seeded, repeatable evidence is not. This skill defines *what to simulate, how many runs, and how to report*. (Harness code is written later, after the stack decision.)

## Prerequisite: engine contract
Rules engine must be a pure function of `(state, command, seed)` with explicit RNG (see `verifying-turn-based-games`). Without it, no simulation is reproducible.

## Test layers
1. **Unit/property tests** of rules. Invariants checked after *every* action in randomised play (≥10,000 random legal games):
   - every card instance exists in exactly one zone; total count conserved;
   - life/energy never below floor or above cap; no negative resources;
   - game terminates within round cap; legal-move set never empty unless game ended;
   - same seed + same commands → identical final state hash.
2. **Golden-seed regression**: 20–50 fixed seeds with recorded outcomes; any diff must be explained in the PR.
3. **Bot ladder**: `Random < Greedy (max immediate value) < Heuristic (energy-aware, bluff mix) < Search (MCTS/expectimax with determinisation)`. Each tier should beat the previous ≥55% — if not, the game lacks skill depth or the bots are poor.
4. **Round-robin matrix**: all archetype pairs, both seats, ≥N games each (use `card-balance-specialist` sample sizes; ±3% needs ≈1,070 games/cell). Report matrix, row averages, HHI of meta share.
5. **Dominance & degeneracy scan**: strategies never chosen, always chosen, infinite loops, stall states, first-player advantage, game-length histogram (mean, p95), comeback rate (win after trailing ≥2 rounds).
6. **Drop & IV generators**: chi-square goodness-of-fit (merge bins with expected <5; fail at p<0.01), empirical pity bounds, serial/cap concurrency checks.
7. **Economy Monte Carlo**: agent cohorts (casual, grinder, spender, trader, bot-farmer) × 90 days × ≥200 seeds; report distributions (not only means): money supply, price index, Gini, time-to-first-epic. Run ±30% sensitivity per parameter.
8. **Property of trades/crafting**: no cycle of operations has positive expected value in currency terms.
9. **Concurrency & chaos** (integration): parallel market purchases, duplicated commands, mid-settlement crash (`marketplace-architect`, `multiplayer-game-architect`).
10. **Mutation check**: deliberately break a rule (e.g. tie-break order) and confirm at least one test fails.

## Reporting standard
Every report: seed policy, N per cell, metric, **95% interval** (Wilson for proportions: `p ± z·√(p(1−p)/n)` is acceptable for n≥200 and p∈[0.1,0.9], else Wilson), verdict vs target band (PASS / INCONCLUSIVE / FAIL), and the next experiment. INCONCLUSIVE means "run more or change the design," never "assume fine."

## Thresholds (defaults, override in the balance model)
Card-in-deck win rate 45–55%; archetype 47–53%; first-mover 48–52%; mean match length ±20% of target; invariant violations 0; chi-square p>0.01; economy supply growth <5%/month at steady state.

## Validation criteria
- Pipeline can be run from one command and is deterministic given a seed.
- CI executes invariants + golden seeds + short matrix on each change; full matrix nightly.
- Failing run prints the seed and a replay file sufficient to reproduce.

## Output
`docs/game-design/test-plan.md` and per-run reports in `docs/references/sim-reports/`.

## Related
`evaluating-gameplay-balance`, `verifying-turn-based-games`, `gamedev-qa-verifier`, `card-balance-specialist`.
