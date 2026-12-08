---
name: game-security-auditor
description: Defensive security review for a multiplayer collectible card game with a real economy - threat modelling, item/currency duplication, race conditions, replay and double-spend, RNG tampering, client trust, hidden-information leaks, account takeover, bots, market manipulation and API abuse. Use when reviewing a design, API, schema or code change that touches inventory, currency, trading, packs, matches or authentication, and before any release. Defensive only; not for writing exploits. Complements gamedev-anti-cheat-security (detection/enforcement).
---

# Game Security Auditor

In this game **items and currency are value**. Any bug that creates, duplicates or steals them is a security incident. Review designs *before* code exists; the cheapest fix is a rule on paper.

## Method
1. **Assets & actors.** List assets (currency balances, card instances, packs, accounts, match integrity, personal data, admin tools) and actors (honest player, cheater, bot farmer, trader/scammer, insider, compromised client).
2. **Trust boundaries.** Mark every place data crosses from client to server. Rule: *the client is hostile*; every input is validated for type, range, ownership, state and rate.
3. **Walk the checklist** (below) against each feature spec or diff; record findings with severity (Critical = mints/duplicates value or leaks hidden state; High = account/ledger integrity; Medium; Low).
4. **Produce an Audit Report**: scope, assets, findings table (ID, description, impact, likelihood, fix, owner), residual risks, tests to add.
5. **Convert findings to tests**: each Critical/High gets an automated regression test (see `battle-simulation-tester`, `gamedev-qa-verifier`).

## Checklist
**Inventory & currency**
- All balance/ownership changes occur in a DB transaction with a ledger entry and idempotency key; no read-modify-write outside a lock/version check.
- Concurrency: two simultaneous sells/trades/pack-opens of the same item or balance cannot both succeed (test with parallel requests).
- Pack opening and rerolls: result decided and persisted server-side before it is shown; retry returns the *same* result; cost debited in the same transaction.
- Capped editions/serials: atomic counters; no gaps exploitable, no reuse.
- Negative, zero, overflow and fractional amounts rejected; integer money only.
- Admin/support tools: role-based, audited, two-person rule for grants.

**Randomness & IVs**
- CSPRNG on the server; seeds never sent to the client; no predictable seed (timestamp, counter).
- Client cannot choose, retry or "peek" outcomes; failed/aborted requests do not allow free re-rolls.

**Matches**
- Server-authoritative; opponent hidden info never transmitted; commit/reveal order enforced; command replay and out-of-order sequence rejected; timers server-side.
- Results/rewards settled once (idempotent); collusion/win-trading signals logged (`gamedev-anti-cheat-security`).

**Market**
- Price/fee computed server-side; listing state machine enforced; escrowed funds; trade holds; wash-trading and linked-account detection; rate limits (`marketplace-architect`).

**Accounts & API**
- Strong auth (OAuth/passkey/MFA option), session rotation, device list, recovery flow resistant to takeover; rate limiting and lockouts; authorisation checked per object (no IDOR: `GET /cards/{id}` must verify owner); mass-assignment protection; input schemas.
- Secrets in a vault, never in the client or repository; dependency and supply-chain scanning; logging without secrets/PII.
- Privacy: minimise personal data, retention limits, region-specific consent (verify legally).

**Operations**
- Anomaly alerts: sudden supply growth, impossible win streaks, trade graph cycles, pack-open outliers; kill switches for market, packs, logins; backups and restore drills; incident runbook.

## Severity rubric
Critical: unbounded creation/duplication of value, hidden info leak enabling win, auth bypass. High: bounded exploit repeatable by bots, ledger drift. Medium: info disclosure of non-hidden data, weak rate limiting. Low: hardening.

## Validation criteria
- Every feature touching value has a completed checklist in its design doc.
- All Critical/High findings closed or formally risk-accepted in `docs/decisions/`.
- Parallel-request and replay tests exist for each value-changing endpoint.

## Boundaries
Defensive review and remediation design only; do not build working exploits against third-party systems.

## Related
`gamedev-anti-cheat-security`, `marketplace-architect`, `virtual-game-economy`, `multiplayer-game-architect`.
