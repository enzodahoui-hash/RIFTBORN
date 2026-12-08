---
name: virtual-game-economy
description: Designs and monitors a virtual economy for a collectible card game - currencies, faucets and sinks, double-entry ledger, price anchors, inflation control, premium vs soft currency, pack/crafting pricing and economy health metrics. Use when defining currencies, rewards, pack costs, fees, sinks, crafting/dust values, or when prices drift, currency piles up or players exploit loops. Not for the trading venue mechanics (marketplace-architect) or rarity odds (collectible-rarity-system).
---

# Virtual Game Economy

An economy is a loop of **creation** (faucets) and **destruction** (sinks) of currencies and items, plus **transfers** between players. Inflation is simply faucets > sinks over time; stagnation is the opposite. Everything tradable is money.

## Inputs
Currencies and items list, acquisition sources, expected play hours/day, monetisation stance (from `docs/game-design/`), tradability rules, target session count, regulation constraints.

## Method
1. **Inventory currencies.** For each: name, purpose, how created, how destroyed, cap, tradable?, reset behaviour. Default set: *soft* (earned, tradable via market, sunk by fees/crafting), *premium* (bought, non-withdrawable, never convertible back to cash), *crafting resource* (dust-like, from disenchanting), and *items* (card instances, which are also stores of value).
2. **Map faucets and sinks** in a table with expected units/player/day. Include invisible ones: market fees, failed trades, expiry, rerolls (`individual-values-system`), pack opening, upgrade costs, cosmetic purchases.
3. **Set the equilibrium target**: for an average active player, `faucet_per_day ≈ sink_opportunity_per_day × 0.9–1.0`, with sinks *optional but attractive* (cosmetics, crafting, reforge, tournament entry). A mild structural surplus of sinks keeps value stable; veterans must have meaningful sinks too.
4. **Anchor prices.** Fix a reference basket (e.g. one standard pack = X soft currency = Y premium). Derive every other price from the basket and expected value of contents, not intuition. Crafting cost of a card should exceed its disenchant value (margin ≥ 3–4×) to prevent arbitrage.
5. **Market fee as sink.** A percentage fee (commonly 5–15%) on every sale plus an optional listing deposit. Fees must be burned (destroyed), not redistributed. Model the effect on liquidity (`marketplace-architect`).
6. **Ledger discipline.** Every balance change is an immutable entry in a **double-entry ledger** (`debit`, `credit`, `reason`, `idempotency_key`, `ref_id`); balances are derived and reconciled nightly. Money supply `M = Σ balances` must equal `Σ faucets − Σ sinks` always; any drift is a Sev-1 bug (`game-security-auditor`).
7. **Control levers** (documented in advance): adjust faucet rates, introduce time-limited sinks, change fees, rotate pack contents, cap daily earnings, disable a faucet. Define the metric thresholds that trigger each lever.
8. **Premium currency rules**: bundled in non-round amounts only if disclosed clearly; show real price; prevent accidental spend (confirmations); avoid dark patterns; follow platform and local consumer law (check with counsel). Keep real-money cash-out out of scope unless legally reviewed.
9. **Simulate** before launch: agent-based cohorts (casual, grinder, whale, trader, bot-farmer) over 90 days; output money supply, median/mean wealth, Gini, price index of a fixed basket, sink share. Use the Monte Carlo approach in `battle-simulation-tester`. Run sensitivity ±30% on every faucet.
10. **Live monitoring dashboard** (define events with the backend; analytics skill not installed): money supply per currency, faucet/sink by source, velocity (`transactions value / supply`), price index, wealth distribution (median vs mean, Gini), RMT/bot indicators, pack-opening EV vs market price.

## Validation criteria
- Every currency has ≥1 faucet and ≥2 sinks; every faucet has a cap or diminishing return.
- Simulated 90-day money supply growth ≤ target (default <5%/month once steady-state) for each cohort mix.
- No closed loop with positive net value (craft→disenchant, trade-up, buy→sell, pack EV vs market).
- Pack expected value (market value of contents) ≤ pack price after fees, unless deliberately promotional.
- Ledger reconciliation test passes; replaying the ledger reproduces all balances.

## Anti-patterns
Too many currencies; unbounded offline accrual; fixed prices with unbounded money; hidden lever changes; sinks that punish only new players; selling power with premium currency in ranked modes.

## Output
`docs/game-design/economy.md` (currency table, faucet/sink map, anchors, levers, KPIs) and ADRs for contested choices.

## Related
`gamedev-monetization-designer`, `gamedev-meta-progression-designer`, `marketplace-architect`, `collectible-rarity-system`, `gamedev-backend-engineer` (ledger implementation).
