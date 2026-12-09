import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, startRound, submitAction, resolvePending } from '../../src/combat/match.ts';
import { viewFor } from '../../src/combat/protocol.ts';
import { resolveRound } from '../../src/combat/resolve.ts';
import { MODES } from '../../src/combat/modes.ts';
import { M, R, entry, input, plain, side, mode } from './helpers.ts';
import type { Action, MatchState, Side } from '../../src/combat/types.ts';

const T0 = 1_000_000;
const fresh = (m = M, seed = 7) => startRound(createMatch({ matchId: 'mf', seed, mode: m, ruleset: R, p1: entry('a'), p2: entry('b') }), T0);
const act = (s: MatchState, sd: Side, slot: number, energy: number, fury?: boolean): Action =>
  ({ matchId: s.matchId, round: s.round, side: sd, actionId: `${sd}-${s.round}-${fury ? 'f' : 'n'}`, slot, energy, rulesetId: s.rulesetId, ...(fury ? { fury: true } : {}) });

test('UR-2: Fury is enabled in every mode with cost 3 / damage +2', () => {
  for (const m of Object.values(MODES)) assert.deepEqual(m.fury, { cost: 3, damage: 2 }, m.id);
});

test('UR-2: Fury adds +2 damage to the winner and does not change attack', () => {
  const base = resolveRound(input(side(plain('mao-leve', 6, 3), 4), side(plain('brutus', 2, 5), 1)));
  const fur = resolveRound(input(side(plain('mao-leve', 6, 3), 4, { fury: true, energyLeft: 8 }), side(plain('brutus', 2, 5), 1)));
  assert.equal(base.winner, 'p1'); assert.equal(fur.winner, 'p1');
  assert.equal(fur.calc.p1.attack, base.calc.p1.attack, 'Fury must not change attack');
  assert.equal(fur.damage, base.damage + 2);
  assert.ok(fur.modifiers.some((x) => x.sourceId === 'fury' && x.amount === 2));
});

test('UR-2: Fury on the losing card deals nothing', () => {
  const o = resolveRound(input(side(plain('mao-leve', 1, 3), 1, { fury: true, energyLeft: 11 }), side(plain('brutus', 8, 2), 5)));
  assert.equal(o.winner, 'p2'); assert.equal(o.damage, 2);
});

test('UR-2: Fury costs 3 extra energy, counted against the reserve', () => {
  let s = fresh();
  // round 1: 15 energy, reserve 3 ⇒ max 12 in total. 10 + 3 = 13 is refused, 9 + 3 = 12 is accepted.
  assert.equal(submitAction(s, act(s, 'p1', 0, 10, true), T0).error, 'ENERGY_RESERVE');
  const r = submitAction(s, act(s, 'p1', 0, 9, true), T0); assert.equal(r.error, undefined);
  s = submitAction(r.state, act(r.state, 'p2', 0, 2), T0).state;
  s = resolvePending(s, T0);
  assert.equal(s.players.p1.energy, 15 - 9 - 3);
  assert.equal(s.players.p1.energySpent, 12);
  assert.equal(s.rounds[0].actions.p1.fury, true);
  assert.equal(s.rounds[0].calc.p1.energy, 9, 'attack uses only the bet, not the Fury cost');
});

test('UR-2: Fury refused when the mode disables it, and non-boolean fury refused', () => {
  const off = mode({ fury: undefined });
  const s = fresh(off);
  assert.equal(submitAction(s, act(s, 'p1', 0, 2, true), T0).error, 'NO_FURY');
  const t = fresh();
  assert.equal(submitAction(t, { ...act(t, 'p1', 0, 2), fury: 'yes' as unknown as boolean }, T0).error, 'BAD_FURY');
});

test('UR-2: opponent Fury stays hidden until the reveal', () => {
  let s = fresh();
  s = submitAction(s, act(s, 'p2', 1, 3, true), T0).state;
  const v = viewFor(s, 'p1');
  assert.equal(JSON.stringify(v).includes('"fury":true'), false, 'p1 must not see that p2 chose Fury');
  assert.equal(viewFor(s, 'p2').myPending?.fury, true);
});

test('UR-2: replaying the same action id with a different Fury flag is refused', () => {
  let s = fresh();
  s = submitAction(s, { ...act(s, 'p1', 0, 2), actionId: 'x' }, T0).state;
  assert.equal(submitAction(s, { ...act(s, 'p1', 0, 2, true), actionId: 'x' }, T0).error, 'DUPLICATE_ACTION');
});
