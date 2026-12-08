---
name: collectible-rarity-system
description: Designs aesthetic rarity and scarcity for collectible cards (Counter-Strike-style) - rarity tiers, drop odds, wear/float, pattern seeds, finishes, editions, serial numbers, supply caps, pity timers, probability tables and loot-box compliance. Use when defining tiers, odds, pack/crate contents, variant attributes, limited editions or scarcity rules. Not for combat power (card-balance-specialist), per-copy stat rolls (individual-values-system) or prices (virtual-game-economy).
---

# Collectible Rarity System

Principle: **rarity is cosmetic and economic, not power** (default). Power differences come from base stats and IVs, bounded by the balance model. Keeping the axes separate lets collectors chase beauty and scarcity while competitors stay on a fair field.

## The axes (independent attributes of each card instance)
| Axis | Meaning | Typical design |
|---|---|---|
| **Tier** | Visual/collection rarity of the *design* | 5–6 tiers (Common → Mythic); odds fall ~3–5× per tier |
| **Finish/foil** | Surface treatment | none / foil / holo / prismatic; independent roll |
| **Wear (float)** | Continuous 0–1 value mapped to named bands | CS reference: 0–0.07 / 0.07–0.15 / 0.15–0.38 / 0.38–0.45 / 0.45–1; design your own bands |
| **Pattern seed** | Integer seed that deterministically positions art elements | Some seeds become famous; cap seed space or accept uneven fame deliberately |
| **Edition/Set** | Release identity, with print window | Closed sets create permanent scarcity |
| **Serial** | `#n / N` for numbered limited prints | N is public; never reissue |
| **Special flags** | Event, first-owner, tournament, signed | Provenance-based, cannot be crafted |

## Method
1. **Declare supply policy per tier**: open (unbounded drops), time-boxed (drop window then closed), capped (global N). Capped supply is a promise: record the cap in `docs/decisions/` and enforce it in the database, atomically.
2. **Write the odds table** (per source): tier probabilities sum to 1, finish and wear rolled independently. Wear distributions should be **skewed to worse wear** (e.g. Beta-like) so pristine copies are scarce; show the resulting percentile table.
3. **Compute expectations** with `E[pulls] = 1/p` and `P(≥1 in N) = 1−(1−p)^N`. Publish the table internally and in-game where required.
4. **Pity/protection**: soft pity (probability ramps after X misses) or hard pity (guaranteed at Y). Pity state is per player per source and stored server-side. Calibrate so that p99 pulls-to-top-tier is bounded.
5. **Pattern governance**: decide whether seeds are uniform, tiered (rare "special" patterns, e.g. 1% of seeds) or curated. Special seeds are deliberate rarity — list them in the data pipeline, never leave them accidental.
6. **Crafting/upgrade ("trade-up") rules**: inputs must be net-sinks; expected output value ≤ input value minus fee, verified by simulation (`battle-simulation-tester` pattern, `virtual-game-economy` ledger).
7. **Regulatory/ethics gate** *(verify with legal counsel; rules vary by country and platform)*: disclose odds, avoid selling randomised paid items to minors where prohibited, avoid real-money cash-out features without a legal review, honour platform store policies. Provide non-random acquisition paths for any item that matters to progression.
8. **Naming & presentation**: tier colours must be distinguishable for colour-blind users (shape/icon + colour) — coordinate with `game-art-director`, `card-game-ui-designer`.

## Validation criteria
- Each source has a probability table that sums to 1.000; empirical drop test (chi-square, ≥1M simulated draws) matches within sampling error.
- Capped editions: concurrency test cannot mint N+1 (see `game-security-auditor`).
- Pity guarantees hold across restarts and multi-device play.
- Rarity tier has **no** hidden power effect, or the power effect is explicitly specified and balanced.
- Value ladder: higher tier → lower supply → higher expected market price (check ordering in simulation).

## Example (illustrative, not final)
Pack of 5 cards: slot 1–3 Common/Uncommon; slot 4 Rare 80%/Epic 20%; slot 5 Epic 82% / Legendary 17% / Mythic 1%; finish roll: foil 8% independent; wear Beta(α=1.5, β=3) over 0–1; hard pity: Mythic by pack 90.

## Related
`individual-values-system`, `virtual-game-economy`, `marketplace-architect`, `game-art-director`.
