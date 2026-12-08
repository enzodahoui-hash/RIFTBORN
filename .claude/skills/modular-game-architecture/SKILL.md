---
name: modular-game-architecture
description: Stack-neutral modular architecture for a menu-driven multiplayer card game - module map, dependency rules, pure domain core, ports and adapters, data-driven content, versioned rules, extension points, ADR workflow, scalability and when to split services. Use when structuring the codebase or documentation, evaluating how a new feature fits, or before choosing the technology stack. Not for implementing features or picking libraries (that happens after the stack ADR).
---

# Modular Game Architecture

Goal: the game grows by **adding modules and content**, not by editing a tangle. Technology is deliberately undecided; architecture is expressed in boundaries and contracts that survive any stack.

## Reference module map
| Module | Responsibility | Depends on |
|---|---|---|
| `domain-core` | Pure rules: card/IV model, combat engine, ruleset versions. No I/O, no clock, explicit RNG | nothing |
| `content` | Card definitions, sets, rarities as versioned data + schema | domain-core |
| `inventory` | Card instances, ownership, IV storage, provenance | domain-core |
| `economy` | Currencies, ledger, pricing, rewards, sinks | inventory |
| `market` | Listings, auctions, trades, fees, holds | economy, inventory |
| `matchmaking` | Queues, rating, pairing | domain-core |
| `match-runtime` | Match lifecycle, commit–reveal, timers, event log | domain-core, matchmaking |
| `progression` | Levels, quests, seasons, achievements | economy, match-runtime events |
| `identity` | Accounts, sessions, devices, permissions | — |
| `client-ui` | Screens, components, view models | public APIs only |
| `platform` | Persistence, messaging, config, telemetry, feature flags | adapters |
| `tools` | Content pipeline, simulators, admin | via public APIs |

## Rules
1. **Dependency direction**: UI/infra → application → domain. Domain imports nothing from outer layers. Enforce with an automated import/dependency check once code exists (fitness function).
2. **Ports & adapters**: persistence, clock, RNG, transport, payments, analytics are interfaces owned by the core; implementations are swappable adapters. This keeps the stack decision reversible.
3. **Content as data**: cards, abilities (declarative effect lists), drop tables, quest definitions live in versioned data with JSON-schema-like validation; engine interprets (see `card-game` effect interpreter). New card ≠ new code unless it introduces a new *keyword*.
4. **Versioning**: `ruleset_version` and `content_version` stamped on matches, listings and instances; migrations are forward-only, tested on production-shaped data.
5. **Events over calls across modules**: modules publish domain events (`MatchFinished`, `CardMinted`, `TradeSettled`); consumers are idempotent. Synchronous calls only through narrow public interfaces.
6. **Single owner of data**: each table/aggregate is written by exactly one module; others read via API/events. Money and item movements only via `economy`/`inventory` services.
7. **Feature flags and config** for risky systems (market, packs, new keywords); remote kill switches.
8. **Start as a modular monolith.** Split into services only on evidence (independent scaling, deploy cadence, team boundaries). Candidates later: `match-runtime`, `market`.
9. **Extensibility points**: new factions, keywords, game modes, currencies, season types, store items — each documented with the file/contract to extend and a checklist.
10. **Decision hygiene**: every significant choice → ADR in `docs/decisions/NNNN-title.md` (Context, Options, Decision, Consequences, Status). Stack choice is blocked until the GDD lists core requirements (latency, concurrency, platforms, team skills, budget).

## Stack decision criteria (when the time comes)
Platforms (web/desktop/mobile), team skills, engine need (menus-only → UI frameworks may beat game engines), real-time needs (turn-based → low), concurrency target, hosting cost, security tooling, hiring, licence terms. Score options in an ADR; prototype the riskiest slice before committing.

## Validation criteria
- Every feature maps to one owning module; no cyclic dependencies (check with a dependency graph).
- Domain core can be executed headlessly by a test with no network/disk.
- Adding a new card via data only passes schema validation and simulation, without code changes.
- Each module has a README with purpose, public API, events, owner.

## Output
`docs/game-design/architecture/modules.md` and an ADR index; update when boundaries change.

## Related
`multiplayer-game-architect`, `gamedev-platform-server-architect`, `gamedev-optimization-compatibility`.
