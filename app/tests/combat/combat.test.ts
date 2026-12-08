import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRound } from '../../src/combat/resolve.ts';
import { finalResult } from '../../src/combat/match.ts';
import { computeOrigins } from '../../src/combat/rules.ts';
import { F, plain, side, input, ab, mode, R } from './helpers.ts';
import type { MatchState } from '../../src/combat/types.ts';

test('attack formula: Power × (Energy + 1) → 8 × (5 + 1) = 48', () => {
  const o = resolveRound(input(side(plain('o-exilado', 8, 7), 5), side(plain('kenshi', 6, 5), 1)));
  assert.equal(o.calc.p1.baseAttack, 48); assert.equal(o.calc.p1.attack, 48); assert.equal(o.calc.p2.attack, 12);
  assert.equal(o.winner, 'p1'); assert.equal(o.damage, 7); assert.equal(o.lifeAfter.p2, 8);
});
test('higher attack always wins (no hidden chance)', () => {
  for (let e = 1; e <= 12; e++) {
    const o = resolveRound(input(side(plain('kenshi', 6, 5), e), side(plain('brutus', 6, 3), e === 12 ? 11 : e + 1)));
    assert.equal(o.winner, o.calc.p1.attack > o.calc.p2.attack ? 'p1' : o.calc.p1.attack < o.calc.p2.attack ? 'p2' : o.winner);
  }
});
test('power modifiers apply before multiplication; min bound respected', () => {
  const minus = ab({ id: 'm', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -5, target: 'opp', min: 1 }] });
  const o = resolveRound(input(side(plain('madame-rouge', 5, 5, [minus]), 1), side(plain('kenshi', 4, 5), 3)));
  assert.equal(o.calc.p2.power, 1); assert.equal(o.calc.p2.attack, 4);
  const plus = ab({ id: 'p', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 2, target: 'self' }] });
  assert.equal(resolveRound(input(side(plain('kenshi', 6, 5, [plus]), 2), side(plain('brutus', 1, 1), 1))).calc.p1.attack, 24);
});
test('attack modifiers (flat, %, floor rounding, never below zero)', () => {
  const flat = ab({ id: 'f', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 7, target: 'self' }] });
  const pct = ab({ id: 'pc', trigger: 'reveal', conditions: [], effects: [{ e: 'attackPct', pct: 15, target: 'self' }] });
  const o = resolveRound(input(side(plain('kenshi', 5, 5, [flat, pct]), 2), side(plain('brutus', 1, 1), 1)));
  assert.equal(o.calc.p1.attack, Math.floor((15 + 7) * 1.15)); // 25.3 → 25
  const huge = ab({ id: 'h', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -999, target: 'opp' }] });
  assert.equal(resolveRound(input(side(plain('kenshi', 5, 5, [huge]), 1), side(plain('brutus', 9, 1), 5))).calc.p2.attack, 0);
});
test('damage modifiers: dealt +/-, taken -, min bound, life never negative', () => {
  const dmg = ab({ id: 'd', trigger: 'reveal', conditions: [], effects: [{ e: 'damage', amount: 3, target: 'self' }] });
  const o = resolveRound(input(side(plain('kenshi', 9, 5, [dmg]), 3), side(plain('brutus', 1, 1), 1), {}));
  assert.equal(o.damage, 8);
  const wall = ab({ id: 'w', trigger: 'reveal', conditions: [], effects: [{ e: 'damageTaken', amount: -9, min: 1 }] });
  assert.equal(resolveRound(input(side(plain('kenshi', 9, 5), 3), side(plain('brutus', 1, 1, [wall]), 1))).damage, 1);
  const big = resolveRound(input(side(plain('kenshi', 9, 50), 3), side(plain('brutus', 1, 1), 1)));
  assert.equal(big.lifeAfter.p2, 0); assert.equal(big.koAfterDamage, true);
});
test('loser deals no conventional damage', () => {
  const o = resolveRound(input(side(plain('kenshi', 9, 5), 3), side(plain('brutus', 1, 9), 1)));
  assert.equal(o.lifeAfter.p1, 15);
});
test('tie on attack → higher BASE power wins (before temporary modifiers)', () => {
  // p1: base 4, +2 temp ⇒ 6×2=12 ; p2: base 6 ⇒ 6×2=12 ⇒ p2 wins by base power
  const plus = ab({ id: 'p', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 2, target: 'self' }] });
  const o = resolveRound(input(side(plain('kenshi', 4, 5, [plus]), 1), side(plain('brutus', 6, 3), 1), { initiative: 'p1' }));
  assert.equal(o.calc.p1.attack, o.calc.p2.attack); assert.equal(o.winner, 'p2'); assert.equal(o.tieBreak, 'basePower');
});
test('tie on attack and base power → initiative decides', () => {
  for (const ini of ['p1', 'p2'] as const) {
    const o = resolveRound(input(side(plain('kenshi', 5, 5), 2), side(plain('brutus', 5, 3), 2), { initiative: ini }));
    assert.equal(o.winner, ini); assert.equal(o.tieBreak, 'initiative');
  }
});
test('KO when life reaches zero stops post-damage effects', () => {
  const heal = ab({ id: 'hl', trigger: 'lose', conditions: [], effects: [{ e: 'heal', amount: 5 }] });
  const o = resolveRound(input(side(plain('kenshi', 9, 5), 3), side(plain('brutus', 1, 1, [heal]), 1, { life: 4 })));
  assert.equal(o.lifeAfter.p2, 0); assert.equal(o.koAfterDamage, true);
});
test('simultaneous KO by effects → both zero (match draw, provisional)', () => {
  const tick = (id: string) => ({ id, kind: 'poison' as const, amount: 3, min: 0, remaining: null, fromRound: 1, source: 'teste' });
  const o = resolveRound(input(side(plain('kenshi', 9, 0), 3, { life: 3, statuses: [tick('a')] }), side(plain('brutus', 1, 1), 1, { life: 3, statuses: [tick('b')] }), { round: 2 }));
  assert.equal(o.koAfterDamage, false);
  assert.equal(o.lifeAfter.p1, 0); assert.equal(o.lifeAfter.p2, 0); assert.equal(o.bothKo, true);
});
test('end of 4 rounds: more life wins; equal life → more energy; all equal → official draw', () => {
  const st = (l1: number, l2: number, e1: number, e2: number) => ({ players: { p1: { life: l1, energy: e1 }, p2: { life: l2, energy: e2 } } }) as unknown as MatchState;
  assert.deepEqual(finalResult(st(5, 3, 0, 9)), { outcome: 'win', winner: 'p1', reason: 'life' });
  assert.deepEqual(finalResult(st(4, 4, 1, 2)), { outcome: 'win', winner: 'p2', reason: 'energy' });
  assert.deepEqual(finalResult(st(4, 4, 2, 2)), { outcome: 'draw', reason: 'draw' });
});
test('ability block: cancels opposing abilities; mutual blocks cancel each other; protection makes immune', () => {
  const block = ab({ id: 'blk', trigger: 'reveal', conditions: [], effects: [{ e: 'blockAbility' }], priority: 5 });
  const buff = ab({ id: 'buf', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 50, target: 'self' }] });
  let o = resolveRound(input(side(plain('nyx', 5, 5, [block]), 2), side(plain('kenshi', 5, 5, [buff]), 2)));
  assert.equal(o.calc.p2.attack, 15); assert.equal(o.calc.p2.abilitiesBlocked, true);
  o = resolveRound(input(side(plain('nyx', 5, 5, [block, buff]), 2), side(plain('kenshi', 5, 5, [block, buff]), 2)));
  assert.equal(o.calc.p1.attack, 15); assert.equal(o.calc.p2.attack, 15);
  const shield = ab({ id: 'sh', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'ability' }], blockable: false, priority: 1 });
  o = resolveRound(input(side(plain('nyx', 5, 5, [block]), 2), side(plain('kenshi', 5, 5, [buff, shield]), 2)));
  assert.equal(o.calc.p2.attack, 65); assert.equal(o.calc.p2.abilitiesBlocked, false);
});
test('bonus block: composition stays active, but the bonus does not apply this round', () => {
  const hand = [F('o-exilado'), F('kenshi', { slot: 1 })];
  const origins = computeOrigins(hand, R);
  const blocker = ab({ id: 'bb', trigger: 'reveal', conditions: [], effects: [{ e: 'blockBonus' }] });
  const k = plain('o-exilado', 5, 5);
  const base = resolveRound(input(side(plain('mk-09', 1, 1), 1), side(k, 1, { hand, origins })));
  assert.equal(base.calc.p2.power, 6);                      // Império: Poder +1
  const o = resolveRound(input(side(plain('mk-09', 1, 1, [blocker]), 1), side(k, 1, { hand, origins })));
  assert.equal(o.calc.p2.power, 5); assert.equal(o.calc.p2.bonusBlocked, true);
  assert.equal(origins.find(x => x.origin === 'imperio')!.active, true);
});
test('protections: power and attack reductions from the opponent are ignored', () => {
  const minusP = ab({ id: 'mp', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -3, target: 'opp' }] });
  const minusA = ab({ id: 'ma', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -10, target: 'opp' }] });
  const pp = ab({ id: 'pp', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'power' }, { e: 'protect', what: 'attack' }] });
  const o = resolveRound(input(side(plain('madame-rouge', 1, 1, [minusP, minusA]), 1), side(plain('o-exilado', 8, 7, [pp]), 1)));
  assert.equal(o.calc.p2.power, 8); assert.equal(o.calc.p2.attack, 16);
});
test('persistent effects: poison ticks from the NEXT round, never below its minimum; regen capped by max life', () => {
  const pois = ab({ id: 'po', trigger: 'win', conditions: [], effects: [{ e: 'poison', amount: 2, min: 3 }] });
  const o1 = resolveRound(input(side(plain('mordek', 9, 1, [pois]), 3), side(plain('brutus', 1, 1), 1, { life: 6 })));
  assert.equal(o1.lifeAfter.p2, 5); assert.equal(o1.statusesAfter.p2.length, 1);      // no tick on the round it was applied
  const o2 = resolveRound(input(side(plain('mordek', 1, 1), 1), side(plain('brutus', 9, 0), 3, { life: 5, statuses: o1.statusesAfter.p2 }), { round: 2 }));
  assert.equal(o2.lifeAfter.p2, 3);                                                     // 5 - 2 = 3 (min 3)
  const o3 = resolveRound(input(side(plain('mordek', 1, 1), 1), side(plain('brutus', 9, 0), 3, { life: 3, statuses: o2.statusesAfter.p2 }), { round: 3 }));
  assert.equal(o3.lifeAfter.p2, 3);
  const reg = { id: 'rg', kind: 'regen' as const, amount: 4, remaining: 2, fromRound: 1, source: 't' };
  const o4 = resolveRound(input(side(plain('kenshi', 1, 1), 1, { life: 14, statuses: [reg] }), side(plain('brutus', 9, 0), 3), { round: 2 }));
  assert.equal(o4.lifeAfter.p1, 15); assert.equal(o4.statusesAfter.p1[0].remaining, 1);
});
test('probabilistic effects use the injected authoritative roll and are logged', () => {
  const ch = ab({ id: 'ch', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 15, target: 'self' }], chance: 0.5 });
  const yes = resolveRound(input(side(plain('dr-glitch', 4, 6, [ch]), 1), side(plain('brutus', 1, 1), 1), { roll: () => true }));
  const no = resolveRound(input(side(plain('dr-glitch', 4, 6, [ch]), 1), side(plain('brutus', 1, 1), 1), { roll: () => false }));
  assert.equal(yes.calc.p1.attack, 23); assert.equal(no.calc.p1.attack, 8);
  assert.ok(yes.modifiers.some(m => m.note?.includes('50%')));
});
test('conditions: first/last round, previous result, life comparison, energy invested, ally present', () => {
  const c = (cond: object, round = 1, extra = {}) => resolveRound(input(side(plain('kenshi', 5, 5, [ab({ id: 'c', trigger: 'reveal', conditions: [cond as never], effects: [{ e: 'attack', amount: 100, target: 'self' }] })]), 2, extra), side(plain('brutus', 1, 1), 1), { round })).calc.p1.attack > 100;
  assert.equal(c({ k: 'firstRound' }), true); assert.equal(c({ k: 'firstRound' }, 2), false);
  assert.equal(c({ k: 'lastRound' }, 4), true); assert.equal(c({ k: 'lastRound' }, 3), false);
  assert.equal(c({ k: 'prevRound', result: 'lose' }, 2, { prevResult: 'lose' }), true);
  assert.equal(c({ k: 'lifeCmp', op: 'lt' }, 1, { life: 3 }), true);
  assert.equal(c({ k: 'investedGte', n: 3 }), false);
  assert.equal(c({ k: 'allyInHand', characterId: 'nyx' }, 1, { hand: [plain('kenshi', 5, 5), F('nyx')] }), true);
});
test('simultaneous post effects: both sides gain/drain in the same step; drain respects the reserve', () => {
  const gain = ab({ id: 'g', trigger: 'after', conditions: [], effects: [{ e: 'gainEnergy', amount: 2 }] });
  const drain = ab({ id: 'd', trigger: 'after', conditions: [], effects: [{ e: 'drainEnergy', amount: 10 }] });
  const o = resolveRound(input(side(plain('kenshi', 5, 5, [drain]), 1, { energyLeft: 10 }), side(plain('brutus', 1, 1, [gain]), 1, { energyLeft: 4 }), { round: 1 }));
  // p2: 4 + 2 = 6, drain limited to keep 3 (reserve after round 1) → 3
  assert.equal(o.energyAfter.p2, 3); assert.equal(o.energyAfter.p1, 10);
});
test('energy recovery and life recovery respect configurable caps', () => {
  const gain = ab({ id: 'g', trigger: 'win', conditions: [], effects: [{ e: 'gainEnergy', amount: 9 }, { e: 'heal', amount: 9 }] });
  const o = resolveRound(input(side(plain('kenshi', 9, 1, [gain]), 1, { energyLeft: 12, life: 10 }), side(plain('brutus', 1, 1), 1), { mode: mode({ maxEnergy: 15, maxLife: 15 }) }));
  assert.equal(o.energyAfter.p1, 15); assert.equal(o.lifeAfter.p1, 15);
});
test('origin bonus is applied only to cards of that origin', () => {
  const hand = [F('don-capone'), F('madame-rouge', { slot: 1 }), F('kenshi', { slot: 2 })];
  const origins = computeOrigins(hand, R);
  const sind = resolveRound(input(side(plain('madame-rouge', 9, 5), 2, { hand, origins }), side(plain('brutus', 1, 1), 1)));
  assert.equal(sind.damage, 6);                              // Sindicato: Dano +1
  const imp = resolveRound(input(side(plain('kenshi', 9, 5), 2, { hand, origins }), side(plain('brutus', 1, 1), 1)));
  assert.equal(imp.damage, 5);
});
test('synergy (hand scope) applies to the right character; "used" scope requires the partner used earlier', () => {
  const hand = [F('don-capone'), F('madame-rouge', { slot: 1 })];
  const o = resolveRound(input(side(F('don-capone'), 1, { hand, synergies: [{ id: 'velhos-socios', active: true }] }), side(plain('brutus', 1, 1), 1)));
  assert.ok(o.modifiers.some(m => m.sourceId === 'syn-velhos-socios'));
  const h2 = [F('dr-glitch'), F('mk-09', { slot: 1 })];
  const no = resolveRound(input(side(F('mk-09', { slot: 1 }), 1, { hand: h2 }), side(plain('brutus', 1, 1), 1)));
  assert.equal(no.modifiers.some(m => m.sourceId === 'syn-criador-e-criacao'), false);
  const yes = resolveRound(input(side(F('mk-09', { slot: 1 }), 1, { hand: h2, usedChars: ['dr-glitch'] }), side(plain('brutus', 1, 1), 1)));
  assert.equal(yes.modifiers.some(m => m.sourceId === 'syn-criador-e-criacao'), true);
});
test('determinism: same input → identical outcome; result independent of ability list order', () => {
  const a = ab({ id: 'a', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -3, target: 'opp', min: 2 }], priority: 30 });
  const b = ab({ id: 'b', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 2, target: 'self' }], priority: 30 });
  const x = resolveRound(input(side(plain('kenshi', 5, 5, [a]), 2), side(plain('brutus', 3, 3, [b]), 2)));
  const y = resolveRound(input(side(plain('kenshi', 5, 5, [a]), 2), side(plain('brutus', 3, 3, [b]), 2)));
  assert.deepEqual(x, y);
  const z = resolveRound(input(side(plain('kenshi', 5, 5, [a, b]), 2), side(plain('brutus', 3, 3), 2)));
  const w = resolveRound(input(side(plain('kenshi', 5, 5, [b, a]), 2), side(plain('brutus', 3, 3), 2)));
  assert.deepEqual(z.calc, w.calc);
});
test('IV contract: neutral by default; test values are applied and labelled', () => {
  const f = { ...plain('kenshi', 5, 5), ivMods: { attackPct: 10, attackFlat: 1, damage: 1, source: 'test' as const } };
  const o = resolveRound(input(side(f, 1), side(plain('brutus', 1, 1), 1)));
  assert.equal(o.calc.p1.attack, Math.floor(11 * 1.1)); assert.equal(o.damage, 6);
  assert.equal(F('kenshi').ivMods.source, 'neutral');
});
