---
name: gdd-author
description: Creates and maintains the Game Design Document for this card game - pillars, one-page vision, per-system design sheets, glossary, open questions and traceability to decisions. Use when starting or extending the GDD, writing a system design (combat, economy, rarity, market, progression, UI), or reviewing design docs for completeness and consistency. Not for implementation plans or technical architecture (modular-game-architecture).
---

# GDD Author

A GDD is a **living set of short documents**, not a monolith. Each one answers: what is it, why, how exactly, how do we know it works.

## Structure in `docs/game-design/`
`00-vision.md` (one page) · `01-pillars.md` · `02-core-loop.md` · `combat.md` · `cards-and-ivs.md` · `rarity-and-editions.md` · `economy.md` · `market.md` · `progression.md` · `multiplayer-competitive.md` · `ui-flows.md` · `art-direction.md` · `glossary.md` · `open-questions.md` · `architecture/` · `ui/` · `art/`.

## Process
1. **Vision page** (≤1 page): fantasy, target players, platforms, session length, 3 pillars, 3 anti-pillars (what the game will *not* be), inspirations and how this game differs (Urban Rivals → combat/bluff, Pokémon GO → IVs, Counter-Strike → aesthetic rarity & economy), monetisation stance, success metrics.
2. **Core loop diagram**: minute (a round) → session (matches) → meta (collection, market, rank). Each loop states motivation, reward, risk.
3. **System sheet template** (copy per system): Purpose · Player experience · Rules (precise, numbered) · Parameters table (name, default, range, owner) · States & edge cases · Dependencies · Metrics & targets · Risks · Test plan · Open questions · Linked ADRs.
4. **Cross-system consistency pass**: every term in glossary; each parameter defined once; economy ↔ rarity ↔ IV ↔ market ties checked; list contradictions.
5. **Questions first**: use `AskUserQuestion`-style short questions for decisions the user owns (legal region, monetisation, platform); never invent facts; record unknowns in `open-questions.md`.
6. **Review gates**: pillar check (does the system serve ≥1 pillar?), scope check, `card-balance-specialist` and `battle-simulation-tester` feasibility, `game-security-auditor` pre-review for value-bearing systems.
7. **Change control**: edits that alter a rule update the sheet, glossary and add an ADR when contested.

## Validation criteria
- Vision fits one page; each pillar is falsifiable ("a player can win a round by bluffing with a weak card").
- Every system sheet has all template sections (or explicit N/A).
- Parameters have a single source of truth; glossary covers every capitalised term.
- Open questions have owner and deadline.

## Related
`card-combat-designer`, `virtual-game-economy`, `collectible-rarity-system`, `modular-game-architecture`.
