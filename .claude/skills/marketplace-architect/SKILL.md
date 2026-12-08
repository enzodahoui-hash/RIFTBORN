---
name: marketplace-architect
description: Designs the player marketplace for unique card instances - fixed-price listings, order books for fungible items, auctions, direct trades, escrow, atomic settlement, fees, trade holds, anti-manipulation and anti-fraud rules. Use when specifying how players buy, sell, auction or swap cards, how trades settle safely, or how to prevent wash trading, sniping, scams and duplication. Not for the macro economy (virtual-game-economy) or generic backend (gamedev-backend-engineer).
---

# Marketplace Architect

A card with its own IVs, pattern and serial is **non-fungible** within a design; a stack of identical consumables is **fungible**. The venue must match the item class.

## Venue selection
| Item class | Recommended venue | Why |
|---|---|---|
| Unique instances (IV/pattern/float differ) | Fixed-price listings with rich filters; English auction for top items | Price depends on attributes; order books fragment |
| Fungible (packs, dust, tokens, identical cards ignoring IV) | Order book with bid/ask, price-time priority | Deep liquidity, price discovery |
| Gifts/swaps between friends | Direct trade window with two-step confirm | Social use, low volume |

## Method
1. **Item states**: `in_inventory → listed (locked) → in_escrow (sale) → transferred`. Only one state at a time; transitions are atomic and recorded as events.
2. **Atomic settlement**: single transaction that (a) verifies listing still active, (b) debits buyer, (c) credits seller minus fee, (d) burns fee, (e) moves item ownership, (f) writes ledger + event rows. Use idempotency keys and row-level locks/optimistic versioning so a double click or retry cannot double-spend or duplicate (see `game-security-auditor`).
3. **Fees and deposits**: percentage fee burned as a sink (`virtual-game-economy`); optional listing deposit refunded on sale to deter spam; minimum and maximum price bounds per item class.
4. **Auction rules**: reserve price, minimum increment, **anti-sniping** (late bid extends the end by N minutes, capped), proxy bidding, bid funds reserved (escrow) not merely checked. Server time only.
5. **Trade protection**: new accounts, newly acquired items, and items from risky sources have a hold (e.g. 24–168 h, tunable) before they can be traded — reduces account-takeover laundering and bot-farm cashout. Publish the rules in-game.
6. **Manipulation defences**: rate limits per account and per device; self-trade and linked-account detection; price-band alerts; wash-trading graph checks (cyclic flows between a small set of accounts); max active listings; cooldown after price edits.
7. **Dispute and reversal**: every transfer is reversible by an audited compensating transaction only (never by editing rows). Define support tooling and evidence retention.
8. **Discovery**: filters by tier, IV perfection, wear, pattern, edition, serial; sort by price/ending soon; saved searches; price history chart for fungible items and a "recent sales" panel for unique items (data from `docs/game-design/` analytics).
9. **Market telemetry**: spread, listing depth, time-to-sale, fee revenue (burned), share of volume by tier, suspicious-account rate.
10. **Conceptual data model (stack-neutral, not final)**: `listing(id, item_instance_id, seller_id, price, currency, state, version, expires_at)`, `trade(id, listing_id, buyer_id, price, fee, settled_at, idempotency_key)`, `ledger_entry(...)`, `item_event(item_id, type, from, to, at)`. Final schema is an ADR after the stack decision.

## Validation criteria
- Concurrency test: N parallel buyers on one listing → exactly one succeeds, balances correct, item has single owner.
- Crash/retry test: killing the process mid-settlement leaves either the full trade or none (no half state).
- Money conservation: `Σ buyer debits = Σ seller credits + fees burned` for every trade.
- A suspended account cannot list or receive items; held items cannot be listed.
- Price/fee changes are versioned and take effect only for new listings.

## Example (fee math)
Sale 1,000 soft, fee 10% → seller +900, 100 burned. Listing deposit 2% (20) refunded on sale, burned on expiry.

## Related
`virtual-game-economy`, `individual-values-system`, `gamedev-backend-engineer`, `gamedev-anti-cheat-security`.
