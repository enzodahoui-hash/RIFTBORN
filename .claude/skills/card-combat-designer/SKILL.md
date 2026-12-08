---
name: card-combat-designer
description: Designs turn-based card combat with hidden simultaneous commitment, energy/resource bidding, bluffing, abilities and clan/faction synergies (Urban Rivals-style, original rules only). Use when defining the round structure, resolution order, damage and win conditions, energy economy within a match, ability timing windows, tie-breaks or comeback mechanics of the card battle. Not for numeric tuning of individual cards (card-balance-specialist), for network flow (multiplayer-game-architect) or for building the combat engine.
---

# Card Combat Designer

Combat is a *decision machine*: each round the player must face a meaningful choice with hidden information and a cost. If the best move is obvious or irrelevant, no amount of card variety rescues it. Design the decision first, the cards second.

## Reference frame (study, do not clone)
Urban Rivals-style duels: each player brings a small hand of cards, each round both **secretly commit** one card plus a variable amount of a **limited energy** pool, then reveal; higher attack wins the round and deals damage; abilities and faction bonuses modify the result. The strategic core is **resource commitment under hidden information** (bluff, bait, sacrifice a round). Create original rules, names and art; do not copy proprietary text or assets.

## Inputs to gather
- Match shape: players (default 1v1), cards per hand/deck, rounds per match, win condition (life, points, rounds won).
- Target match length (default 3–6 min mobile/desktop) and decision time limit per commit.
- Information model: what is public (hand size, energy spent, history) vs hidden (card chosen, energy bid).
- How much deck-building depth vs in-match skill is desired (default: in-match skill dominates; collection sets *options*, not outcomes).

## Method
1. **Write the round as a state machine**: `Commit → Lock → Reveal → Modifiers → Resolve → Cleanup → CheckEnd`. One state per row, with who may act and what is visible. Every ability attaches to exactly one *named timing window* (e.g. `OnReveal`, `OnResolve`, `OnWin`, `OnLose`, `EndOfRound`).
2. **Define the attack equation** in one line (e.g. `final = base × (1 + energy_committed) ± modifiers`) and the damage equation separately from the win test. Keep both integer-valued; avoid floats in rules.
3. **Define the energy economy inside a match**: starting pool, regeneration (none/fixed/catch-up), carry-over, floor. Energy must create *tension*: a full commitment now means starvation later. Check that max-commit every round is dominated.
4. **Create the bluff space**: at least three viable lines per round (cheap decoy, full commit, sacrifice). Verify with a payoff matrix that no row dominates (`rock/paper/scissors` property: each option beats one and loses to one at a typical state).
5. **Resolve ties explicitly** (priority stat, defender/first-player advantage, or draw round). Never leave ties to implementation order.
6. **Specify ability grammar**: trigger, condition, target, effect, duration, stacking rule, order of simultaneous triggers (active player → timestamp → card id). Fewer than ~12 keywords at launch; each keyword has exactly one rules sentence.
7. **Add comeback and anti-stall rules**: bounded catch-up (e.g. +1 regen when behind by ≥2 rounds), turn timer with auto-commit, max-round cap with a defined tiebreaker.
8. **Fix first-player/position asymmetry** (alternating reveal priority, compensation). Target first-mover win rate within 48–52% (validate with `battle-simulation-tester`).
9. **Write 5 worked examples** of full rounds (including a bluff win, a tie, a comeback) in `docs/game-design/` so engineers and QA share one truth.

## Validation criteria (all must hold)
- Every ability maps to a single timing window and ordering is deterministic.
- No dominant strategy: no option is best in ≥60% of simulated states; no option is never chosen by a competent bot.
- Average match length within ±20% of target; no matches that cannot end.
- A new player can state the round loop in ≤3 sentences.
- Hidden information is *really* hidden in the rules text (nothing public leaks the choice before Reveal).
- Collection power effect is bounded (see `individual-values-system`, `card-balance-specialist`).

## Example (rule fragment)
> **Round**: both players secretly choose 1 card from their hand and an energy bid 0–E. Reveal. `Attack = Power × (1 + Bid)`. Higher Attack wins; winner deals `Damage` of their card to the loser's life. Equal Attack: the card with lower Power wins (rewards efficiency); if still equal, the round is void and bids are lost. Energy regenerates +2 at EndOfRound (cap 12).

## Output
A combat spec in `docs/game-design/combat.md` (state machine, equations, keyword glossary, tie-break table, examples) plus an open-questions list handed to `card-balance-specialist` and `battle-simulation-tester`. Record contested choices in `docs/decisions/`.

## Related
`card-game` (zones/effect interpreter), `verifying-turn-based-games` (engine contract and bot ladders), `gamedev-combat-designer` (generic TTK/DPS math), `gamedev-pvp-designer`.
