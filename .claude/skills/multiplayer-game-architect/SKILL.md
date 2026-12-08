---
name: multiplayer-game-architect
description: Architecture for a server-authoritative, turn-based multiplayer card game with hidden information - match lifecycle, commit-reveal protocol, deterministic rules engine, reconnection, timers, matchmaking boundaries, scaling and persistence, kept stack-neutral. Use when designing how matches run, how clients and server exchange commands/events, how to hide opponent data, handle disconnects or scale concurrent matches. Not for rating math (gamedev-pvp-designer), cheat analysis (game-security-auditor) or choosing the final tech stack (ADR later).
---

# Multiplayer Game Architect

Turn-based hidden-information games do **not** need rollback netcode. They need correctness, secrecy, fairness and resilience.

## Non-negotiables
1. **Server-authoritative**: clients send *intents* (commit card X with bid Y); the server validates, resolves, and sends *events*. The client never computes outcomes that matter.
2. **Hidden information stays on the server** until the rules reveal it. Never ship the opponent's hand, commit or RNG state to the client, even encrypted "just in case".
3. **Deterministic rules engine**: `state' = apply(state, command, rng_seed)` as a pure function (`verifying-turn-based-games` contract). Enables replay, tests, simulation, dispute review.
4. **Event-sourced match log**: append-only events with sequence numbers; state = fold(events). Replays and audits are free.
5. **Idempotent commands**: each carries `(match_id, player_id, seq, command_id)`; duplicates are acknowledged, not re-applied.
6. **Server time only** for timers; clients display countdowns derived from server deadlines.

## Match lifecycle
`Queued → Matched → Loading → InProgress(round n: Commit→Lock→Reveal→Resolve) → Finished → Settled(rewards, rating, ledger) → Archived`.
Settlement is a separate, idempotent step that calls the economy/progression modules; the match engine never writes balances directly.

## Method
1. **Boundaries**: gateway/session ↔ matchmaking ↔ match-runner ↔ persistence ↔ economy/rewards. Define each as a module/interface (see `modular-game-architecture`).
2. **Protocol sketch**: message types (`Join`, `Commit`, `Ack`, `RoundResult`, `StateSnapshot`, `Disconnect`, `Resync`), versioning field, error codes. Transport is a pluggable adapter; decide (WebSocket, long-poll, etc.) in an ADR after the stack decision.
3. **Commit–reveal**: server stores each commit separately; reveals both only after both are locked or the timer expires. Auto-commit rule for timeouts defined in the combat spec.
4. **Reconnection**: client sends last seen `seq`; server replies with missed events or a snapshot. Define grace period, abandon rules (loss/forfeit), anti-"rage-quit to avoid loss" policy.
5. **Concurrency model**: one match = one single-writer unit (actor/lock); matches shard by `match_id`; no shared mutable state across matches.
6. **Scaling plan**: stateless gateways; match-runners horizontally scalable; match state in memory with periodic snapshot + event log in durable storage for crash recovery; capacity model `concurrent_matches × (CPU ms/round)`; load-test target e.g. 10× expected peak.
7. **Matchmaking handoff**: matchmaker produces `(player ids, deck snapshots, ruleset version)`; match-runner locks deck snapshots so mid-match edits cannot alter play.
8. **Ruleset versioning**: matches record `ruleset_version`; clients and server negotiate; old matches finish on their version.
9. **Observability**: structured logs per `match_id`, metrics for latency, forfeits, desyncs, queue time; trace commit → resolve.
10. **Degradation**: maintenance mode, drain-and-finish, regional fallback.

## Validation criteria
- Threat test: packet capture of one client never contains opponent hidden data before reveal.
- Replaying the event log reproduces final state bit-for-bit.
- Chaos tests: kill a match-runner mid-round → match resumes from log with no lost/duplicated command.
- Duplicate command delivery produces identical state.
- Load test meets capacity target with p95 command latency < 200 ms (tunable).
- Settlement is exactly-once (idempotency key) under retries.

## Output
`docs/game-design/architecture/multiplayer.md` (lifecycle, protocol, failure matrix) and ADRs for transport/persistence choices.

## Related
`gamedev-platform-server-architect`, `gamedev-backend-engineer`, `gamedev-pvp-designer`, `game-security-auditor`, `modular-game-architecture`.
