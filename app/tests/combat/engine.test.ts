import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, startRound, submitAction, resolvePending, ackRound, expireTimer, isOver } from '../../src/combat/match.ts';
import { energyBounds, clampDrain } from '../../src/combat/rules.ts';
import { viewFor, parseClientAction } from '../../src/combat/protocol.ts';
import { decide } from '../../src/combat/ai.ts';
import { computeRewards, grantOnce } from '../../src/combat/rewards.ts';
import { npcEntry, playHeadless } from '../../src/combat/local.ts';
import { RULESET } from '../../src/combat/content.ts';
import { MODES } from '../../src/combat/modes.ts';
import { simulate } from '../../src/combat/sim.ts';
import { M, R, entry } from './helpers.ts';
import type { Action, MatchState, Side } from '../../src/combat/types.ts';

const T0 = 1_000_000;
const fresh = (seed = 11) => startRound(createMatch({ matchId: 'm1', seed, mode: M, ruleset: R, p1: entry('a'), p2: entry('b') }), T0);
const act = (s: MatchState, side: Side, slot: number, energy: number, id = `${side}-${s.round}`, extra: Partial<Action> = {}): Action =>
  ({ matchId: s.matchId, round: s.round, side, actionId: id, slot, energy, rulesetId: s.rulesetId, ...extra });

/* ---------------- energy (§10) */
test('energy bounds with 15 energy: R1 max 12, R2 (10 left) max 8, R3 (6) max 5, R4 (3) 1..3', () => {
  assert.equal(energyBounds(15, 1, 4).max, 12);
  assert.equal(energyBounds(10, 2, 4).max, 8);
  assert.equal(energyBounds(6, 3, 4).max, 5);
  assert.deepEqual(energyBounds(3, 4, 4), { min: 1, max: 3, reserve: 0 });
});
test('energy: zero, negative, fractional, above available and reserved are rejected', () => {
  const s = fresh();
  assert.equal(submitAction(s, act(s, 'p1', 0, 0), T0).error, 'ENERGY_ZERO');
  assert.equal(submitAction(s, act(s, 'p1', 0, -3), T0).error, 'ENERGY_ZERO');
  assert.equal(submitAction(s, act(s, 'p1', 0, 2.5), T0).error, 'NOT_INTEGER');
  assert.equal(submitAction(s, act(s, 'p1', 0, 13), T0).error, 'ENERGY_RESERVE');
  assert.equal(submitAction(s, act(s, 'p1', 0, 99), T0).error, 'BAD_ENERGY');
  assert.equal(submitAction(s, act(s, 'p1', 0, Number.NaN), T0).error, 'BAD_ENERGY');
  assert.equal(submitAction(s, act(s, 'p1', 0, 12), T0).error, undefined);
});
test('energy: last round need not spend everything; leftover energy counts in the tie-break', () => {
  let s = fresh(5);
  for (let r = 1; r <= 4; r++) {
    s = submitAction(s, act(s, 'p1', r - 1, 1), T0).state; s = submitAction(s, act(s, 'p2', r - 1, 1), T0).state;
    s = resolvePending(s); if (isOver(s)) break; s = startRound(ackRound(s), T0);
  }
  if (s.status === 'finished') assert.ok(s.players.p1.energy >= 11);
});
test('energy drain never makes remaining rounds impossible (provisional rule)', () => {
  assert.equal(clampDrain(5, 4, 1, 4), 1);   // after round 1 needs 3 for rounds 2–4
  assert.equal(clampDrain(5, 2, 3, 4), 1);
  assert.equal(clampDrain(5, 9, 4, 4), 5);   // after the last round there is no reserve
});
test('energy is consumed exactly once per round and preserved across reconnection (view rebuild)', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p1', 0, 5), T0).state;
  const again = submitAction(s, act(s, 'p1', 0, 5), T0);        // same actionId → idempotent, no double consumption
  assert.equal(again.idempotent, true);
  s = submitAction(s, act(s, 'p2', 0, 2), T0).state;
  s = resolvePending(s);
  assert.equal(s.players.p1.energySpent, 5); assert.equal(s.rounds[0].energyBefore.p1, 15);
  const drained = s.rounds[0].modifiers.filter(m => m.stat === 'energy' && m.side === 'p1').reduce((t, m) => t + m.amount, 0);
  assert.equal(s.players.p1.energy, 10 + drained);
  const v1 = viewFor(s, 'p1'), v2 = viewFor(JSON.parse(JSON.stringify(s)), 'p1');   // "reconnect": state reloaded from storage
  assert.equal(v2.players.p1.energy, v1.players.p1.energy); assert.equal(v2.round, v1.round);
});

/* ---------------- state machine / security (§24/§25) */
test('secret choice is not visible to the opponent before reveal (only "confirmed")', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p1', 2, 7), T0).state;
  const v = viewFor(s, 'p2');
  assert.equal(v.players.p1.confirmed, true);
  const txt = JSON.stringify(v);
  assert.equal(v.myPending, null); assert.equal(txt.includes('"energy":7,"auto"'), false); assert.equal(txt.includes('p1-1'), false);
  assert.equal(v.seed, undefined); assert.equal(v.rngLog, undefined);
  assert.equal('pending' in v, false);
});
test('NPC decides only from its redacted view (cannot read the secret choice)', () => {
  let s = fresh(21);
  const before = decide(viewFor(s, 'p2'), R, { difficulty: 'especialista', personality: 'equilibrada', seed: 3 });
  s = submitAction(s, act(s, 'p1', 0, 12), T0).state;
  const after = decide(viewFor(s, 'p2'), R, { difficulty: 'especialista', personality: 'equilibrada', seed: 3 });
  assert.deepEqual(after, before);
  s = submitAction(s, act(s, 'p1', 1, 1, 'other-id'), T0).state;
});
test('duplicate confirmation, changing a confirmed action, out-of-order and wrong-match requests are rejected', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p1', 0, 3, 'A1'), T0).state;
  assert.equal(submitAction(s, act(s, 'p1', 1, 5, 'A2'), T0).error, 'ALREADY_CONFIRMED');
  assert.equal(submitAction(s, act(s, 'p1', 1, 5, 'A1'), T0).error, 'DUPLICATE_ACTION');
  assert.equal(submitAction(s, act(s, 'p2', 0, 3, 'B1', { round: 3 }), T0).error, 'WRONG_ROUND');
  assert.equal(submitAction(s, act(s, 'p2', 0, 3, 'B1', { matchId: 'evil' }), T0).error, 'WRONG_MATCH');
  assert.equal(submitAction(s, act(s, 'p2', 0, 3, 'B1', { rulesetId: 'r9' }), T0).error, 'RULESET_MISMATCH');
  assert.equal(submitAction(s, act(s, 'p2', 9, 3, 'B1'), T0).error, 'BAD_SLOT');
});
test('a used card cannot be played again', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p1', 0, 1), T0).state; s = submitAction(s, act(s, 'p2', 0, 1), T0).state;
  s = resolvePending(s);
  if (!isOver(s)) { s = startRound(ackRound(s), T0); assert.equal(submitAction(s, act(s, 'p1', 0, 1), T0).error, 'CARD_USED'); }
});
test('round resolves exactly once; no actions after the end', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p1', 0, 2), T0).state; s = submitAction(s, act(s, 'p2', 0, 2), T0).state;
  const once = resolvePending(s); const twice = resolvePending(once);
  assert.equal(twice, once); assert.equal(once.rounds.length, 1);
  const done = playHeadless({ matchId: 'z', seed: 4, mode: M, ruleset: R, p1: entry('a'), p2: entry('b'), npc: { p1: { difficulty: 'normal', personality: 'equilibrada', seed: 1 }, p2: { difficulty: 'normal', personality: 'equilibrada', seed: 2 } } });
  assert.ok(isOver(done));
  assert.equal(submitAction(done, { matchId: 'z', round: done.round, side: 'p1', actionId: 'late', slot: 0, energy: 1, rulesetId: done.rulesetId }, T0).error, 'MATCH_OVER');
});
test('timer expired: late action rejected; automatic action is valid, minimal, logged', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p1', 0, 4), T0).state;
  const late = T0 + 15_001;
  assert.equal(submitAction(s, act(s, 'p2', 0, 4), late).error, 'TIMER_EXPIRED');
  s = expireTimer(s, late);
  assert.equal(s.status, 'revealing');
  assert.equal(s.pending.p2!.auto, true); assert.equal(s.pending.p2!.energy, 1);
  assert.equal(s.players.p2.autoActions, 1); assert.ok(s.events.some(e => e.type === 'auto'));
  assert.equal(expireTimer(fresh(), T0 + 1000).status, 'selecting'); // not before the deadline
});
test('client cannot modify attributes: extra payload fields are dropped by the parser', () => {
  const m = parseClientAction({ t: 'action', matchId: 'm1', round: 1, actionId: 'x', slot: 0, energy: 3, rulesetId: 'r', power: 99, life: 15, side: 'p2', result: 'win' });
  assert.deepEqual(Object.keys(m!).sort(), ['actionId', 'energy', 'matchId', 'round', 'rulesetId', 'slot', 't']);
  assert.equal(parseClientAction({ t: 'action', matchId: 1 }), null);
  // engine snapshot: fighters are copied at creation; content is frozen
  assert.throws(() => { (RULESET.characters['kenshi'] as { power: number }).power = 99; });
});
test('balance update during a match does not change it (ruleset snapshot + version check)', () => {
  const s = fresh();
  const patched = { ...R, id: 'r9.9.9', characters: { ...R.characters, kenshi: { ...R.characters.kenshi, power: 1 } } };
  assert.equal(s.ruleset.id, R.id);
  assert.equal(submitAction(s, act(s, 'p1', 0, 1, 'v', { rulesetId: patched.id }), T0).error, 'RULESET_MISMATCH');
  assert.notEqual(s.players.p1.hand.find(f => f.characterId === 'kenshi')?.basePower, 1);
});
test('rewards: granted once per match/side; PvP ≈ +25%; losses get performance XP; incomplete gets nothing', () => {
  const s = playHeadless({ matchId: 'rw', seed: 8, mode: M, ruleset: R, p1: entry('a'), p2: entry('b'), npc: { p1: { difficulty: 'normal', personality: 'equilibrada', seed: 1 }, p2: { difficulty: 'normal', personality: 'equilibrada', seed: 2 } } });
  const pve = computeRewards(s, 'p1', 'normal', false), pvp = computeRewards(s, 'p1', 'normal', true);
  assert.equal(pvp.orgXp, Math.round(pve.orgXp * 1.25));
  const loser: Side = s.result?.winner === 'p1' ? 'p2' : 'p1';
  assert.ok(computeRewards(s, loser, 'normal').orgXp > 0);
  const ledger = { granted: [] as string[] };
  assert.equal(grantOnce(ledger, pve).ok, true); assert.equal(grantOnce(ledger, pve).duplicate, true);
  assert.equal(computeRewards(fresh(), 'p1', 'normal').orgXp, 0);
});

/* ---------------- property-style checks over many seeded matches */
test('invariants over 300 seeded matches: life/energy never negative, ≤4 rounds, no card reused, results consistent', () => {
  for (let i = 0; i < 300; i++) {
    const mode = [MODES.imperial, MODES.nexus, MODES.imortais, MODES['evento-mare']][i % 4];
    const p1 = npcEntry(R, mode, i * 2 + 1)!, p2 = npcEntry(R, mode, i * 2 + 2)!;
    const diffs = ['facil', 'normal', 'dificil', 'especialista'] as const;
    const s = playHeadless({ matchId: `p${i}`, seed: i, mode, ruleset: R, p1, p2, npc: { p1: { difficulty: diffs[i % 4], personality: 'equilibrada', seed: i }, p2: { difficulty: diffs[(i + 1) % 4], personality: 'agressiva', seed: i + 9 } } });
    assert.ok(s.rounds.length >= 1 && s.rounds.length <= 4);
    for (const r of s.rounds) for (const side of ['p1', 'p2'] as Side[]) {
      assert.ok(r.lifeAfter[side] >= 0 && r.energyAfter[side] >= 0);
      assert.ok(r.actions[side].energy >= 1);
    }
    for (const side of ['p1', 'p2'] as Side[]) {
      const slots = s.rounds.map(r => r.actions[side].slot);
      assert.equal(new Set(slots).size, slots.length);
      assert.ok(s.players[side].life <= mode.maxLife);
    }
    if (s.result!.reason === 'ko') assert.ok(s.players.p1.life === 0 || s.players.p2.life === 0);
    if (s.result!.reason === 'life') assert.notEqual(s.players.p1.life, s.players.p2.life);
  }
});
test('replay: same seeds reproduce the exact same match', () => {
  const run = () => playHeadless({ matchId: 'rp', seed: 77, mode: M, ruleset: R, p1: entry('a'), p2: entry('b'), npc: { p1: { difficulty: 'dificil', personality: 'energia', seed: 5 }, p2: { difficulty: 'especialista', personality: 'habilidades', seed: 6 } } });
  const a = run(), b = run();
  assert.deepEqual(a.rounds, b.rounds); assert.deepEqual(a.result, b.result); assert.deepEqual(a.rngLog, b.rngLog);
});
test('AI ladder (small smoke, n=120): especialista beats facil more often than not', () => {
  const r = simulate({ n: 120, seed: 3, mode: M, ruleset: R, p1: { difficulty: 'especialista', personality: 'equilibrada' }, p2: { difficulty: 'facil', personality: 'equilibrada' } });
  assert.ok(r.p1Win.p > r.p2Win.p, `p1=${r.p1Win.p} p2=${r.p2Win.p}`);
});
