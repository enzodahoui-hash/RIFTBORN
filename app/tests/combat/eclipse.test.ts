import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRound } from '../../src/combat/resolve.ts';
import { computeOrigins, validateDeck } from '../../src/combat/rules.ts';
import { createMatch, startRound, submitAction, resolvePending, ackRound, isOver } from '../../src/combat/match.ts';
import { RULESET, RULESET_R020, RULESETS, ECLIPSE_CHARACTERS, LEGACY_CHARACTERS, MAX_ABILITIES, validateRuleset } from '../../src/combat/content.ts';
import { npcEntry, playHeadless } from '../../src/combat/local.ts';
import { MODES } from '../../src/combat/modes.ts';
import { F, M, R, side, input, plain, fullCollection, mode } from './helpers.ts';
import type { MatchState, Side } from '../../src/combat/types.ts';

/** §4 table approved by the user — the ruleset must match it exactly. */
const TABLE: [string, number, number, number, string][] = [
  ['zed', 5, 9, 6, 'mitico'], ['kaori', 5, 8, 5, 'lendario'], ['renji', 5, 8, 6, 'lendario'], ['mestre-shigure', 5, 8, 4, 'lendario'],
  ['oniro', 4, 7, 7, 'epico'], ['kuro-hana', 4, 7, 4, 'epico'], ['rin', 3, 7, 3, 'raro'], ['jin', 3, 7, 3, 'raro'],
  ['karasu', 2, 6, 2, 'incomum'], ['taro', 2, 5, 3, 'comum'],
];

test('r0.3.0: the 10 Eclipse characters match the approved table (stars, power, damage, rarity) and are official', () => {
  assert.equal(R.id, 'r0.5.0-exp');
  for (const [id, stars, power, damage, rarity] of TABLE) {
    const c = R.characters[id];
    assert.ok(c, id);
    assert.deepEqual([c.stars, c.power, c.damage, c.rarity, c.origin, c.status], [stars, power, damage, rarity, 'ordem-do-eclipse', 'oficial'], id);
  }
  assert.equal(ECLIPSE_CHARACTERS.length, 10);
});

test('migration: legacy cast archived with the SAME ids and numbers; r0.2.0 kept intact; no id collisions', () => {
  assert.equal(LEGACY_CHARACTERS.length, 12);
  for (const c of LEGACY_CHARACTERS) {
    const old = RULESET_R020.characters[c.id];
    assert.ok(old, c.id);
    assert.equal(R.characters[c.id].status, 'legado');
    assert.deepEqual([c.stars, c.power, c.damage, c.rarity, c.origin, c.abilities], [old.stars, old.power, old.damage, old.rarity, old.origin, old.abilities]);
  }
  assert.equal(Object.keys(RULESET_R020.characters).length, 12);
  assert.equal(RULESET_R020.id, 'r0.2.0-exp');
  assert.equal(Object.keys(R.characters).length, 82);
  const eclipseIds = new Set(ECLIPSE_CHARACTERS.map(c => c.id));
  for (const id of Object.keys(RULESET_R020.characters)) assert.ok(!eclipseIds.has(id), `colisão ${id}`);
  for (const id of Object.keys(RULESET_R020.abilities)) assert.deepEqual(R.abilities[id], RULESET_R020.abilities[id], `habilidade legada alterada: ${id}`);
  assert.deepEqual(Object.keys(RULESETS).sort(), ['r0.2.0-exp', 'r0.3.0-exp', 'r0.4.0-exp', 'r0.5.0-exp']);
  assert.ok(Object.isFrozen(R.characters.zed) && Object.isFrozen(RULESET_R020.characters.kenshi));
});

test('ability limits per rarity respected; lint clean for both rulesets', () => {
  assert.deepEqual(validateRuleset(R), []);
  assert.deepEqual(validateRuleset(RULESET_R020), []);
  for (const c of ECLIPSE_CHARACTERS) assert.ok(c.abilities.length <= MAX_ABILITIES[c.rarity], c.id);
  // the lint catches an over-limit character
  const bad = { ...R, characters: { ...R.characters, taro: { ...R.characters.taro, abilities: ['sorte-de-principiante', 'cortavento'] } } };
  assert.ok(validateRuleset(bad).some(p => p.startsWith('taro:')));
});

/* --------------------------------------------------------------- abilities (one card each) */
const vs = (a: ReturnType<typeof F>, b: ReturnType<typeof F>, ea = 1, eb = 1, o: Parameters<typeof side>[2] = {}, p: Parameters<typeof side>[2] = {}, r: Parameters<typeof input>[2] = {}) =>
  resolveRound(input(side(a, ea, o), side(b, eb, p), r));
const dummy = (power = 5, damage = 3) => plain('mao-leve', power, damage); // ability-less legacy card

test('Zed: Nona Sombra +6 attack; Sentença +1 damage only if opponent life ≤ 7; Vontade blocks power reduction', () => {
  const z = F('zed');
  let o = vs(z, dummy(), 1, 1);
  assert.equal(o.calc.p1.attack, 9 * 2 + 6);
  assert.equal(o.calc.p1.damage, 6);
  o = vs(z, dummy(), 1, 1, {}, { life: 7 });
  assert.equal(o.calc.p1.damage, 7);
  o = vs(z, dummy(), 1, 1, {}, { life: 8 });
  assert.equal(o.calc.p1.damage, 6);
  o = vs(z, F('rin'), 1, 1);
  assert.equal(o.calc.p1.power, 9, 'Névoa Silenciosa anulada por Vontade Inquebrável');
});

test('Kaori: Lâmina Lunar +2 power; Corte Silencioso blocks the opposing abilities', () => {
  const o = vs(F('kaori'), F('zed'), 1, 1);
  assert.equal(o.calc.p1.power, 10);
  assert.equal(o.calc.p2.abilitiesBlocked, true);
  assert.equal(o.calc.p2.attack, 9 * 2, 'Nona Sombra bloqueada');
});

test('Renji: Juramento ignores damage-taken reductions; Contra-ataque +2 damage only after losing the previous round', () => {
  let o = vs(F('renji'), F('oniro'), 5, 1);
  assert.equal(o.winner, 'p1');
  assert.equal(o.damage, 6, 'Resistência Demoníaca não reduz o dano de Renji');
  o = vs(F('renji'), dummy(), 5, 1, { prevResult: 'lose' });
  assert.equal(o.damage, 8);
  o = vs(F('renji'), dummy(), 5, 1, { prevResult: 'win' });
  assert.equal(o.damage, 6);
});

test('Mestre Shigure: +1 energy on win (capped); Sabedoria protects the origin bonus from blocks', () => {
  const hand = [F('mestre-shigure'), F('karasu', { slot: 1 })];
  let o = vs(hand[0], dummy(), 3, 1, { hand, energyLeft: 9 });
  assert.equal(o.winner, 'p1');
  assert.equal(o.energyAfter.p1, 10);
  // MK-09 (legacy) Varredura Total tries to block the Eclipse bonus
  o = vs(hand[0], F('mk-09'), 1, 1, { hand });
  assert.equal(o.calc.p1.bonusBlocked, false);
  // without Sabedoria (Karasu) the same block works
  o = vs(hand[1], F('mk-09'), 1, 1, { hand });
  assert.equal(o.calc.p1.bonusBlocked, true);
});

test('Oniro: Fúria +2 damage dealt; Resistência −2 damage taken, minimum 1', () => {
  let o = vs(F('oniro'), dummy(), 3, 1);
  assert.equal(o.damage, 9);
  o = vs(F('oniro'), plain('kenshi', 9, 6), 1, 5);
  assert.equal(o.winner, 'p2');
  assert.equal(o.damage, 4);
  o = vs(F('oniro'), plain('kenshi', 9, 2), 1, 5);
  assert.equal(o.damage, 1);
});

test('Kuro Hana: poison 1 for every remaining round, never below 2, does NOT stack', () => {
  const k = F('kuro-hana');
  const r1 = vs(k, dummy(), 4, 1);
  assert.equal(r1.winner, 'p1');
  assert.equal(r1.statusesAfter.p2.length, 1);
  assert.equal(r1.statusesAfter.p2[0].remaining, null);
  // second win while poison is active: no second application
  const r2 = vs(k, dummy(), 4, 1, {}, { statuses: r1.statusesAfter.p2, life: 10 }, { round: 2 });
  assert.equal(r2.statusesAfter.p2.filter(s => s.kind === 'poison').length, 1);
  assert.ok(r2.modifiers.some(m => m.note === 'veneno já ativo: não acumula'));
  // ticks: from the round after application; floor at 2 life
  // p2 (poisoned) wins these rounds, so only the poison touches its life
  const r3 = vs(plain('kenshi', 1, 1), dummy(9, 0), 1, 5, {}, { statuses: r1.statusesAfter.p2, life: 4 }, { round: 3 });
  assert.equal(r3.winner, 'p2');
  assert.equal(r3.lifeAfter.p2, 3);
  const r4 = vs(plain('kenshi', 1, 1), dummy(9, 0), 1, 5, {}, { statuses: r1.statusesAfter.p2, life: 2 }, { round: 4 });
  assert.equal(r4.lifeAfter.p2, 2, 'veneno não leva abaixo de 2');
});

test('Rin −2 opposing power (min 3); Jin +5 attack; Karasu +1 energy on loss; Taro +3 attack (no chance roll)', () => {
  let o = vs(F('rin'), plain('kenshi', 6, 3), 1, 1);
  assert.equal(o.calc.p2.power, 4);
  o = vs(F('rin'), plain('kenshi', 4, 3), 1, 1);
  assert.equal(o.calc.p2.power, 3);
  o = vs(F('rin'), plain('kenshi', 2, 3), 1, 1);
  assert.equal(o.calc.p2.power, 2, 'mínimo não aumenta um poder já abaixo dele');
  o = vs(F('jin'), dummy(), 1, 1);
  assert.equal(o.calc.p1.attack, 7 * 2 + 5);
  o = vs(F('karasu'), plain('kenshi', 9, 3), 1, 3, { energyLeft: 5 });
  assert.equal(o.winner, 'p2');
  assert.equal(o.energyAfter.p1, 6);
  let rolled = 0;
  o = vs(F('taro'), dummy(), 1, 1, {}, {}, { roll: () => { rolled++; return false; } });
  assert.equal(o.calc.p1.attack, 5 * 2 + 3);
  assert.equal(rolled, 0);
});

/* --------------------------------------------------------------- Eclipse bonus */
test('Eclipse bonus (V5 −6): needs ≥2 DISTINCT Eclipse characters among the 4 drawn; −6 opposing attack, minimum 5; only on Eclipse cards', () => {
  const one = computeOrigins([F('jin'), F('kenshi', { slot: 1 }), F('brutus', { slot: 2 }), F('nyx', { slot: 3 })], R);
  assert.equal(one.find(o => o.origin === 'ordem-do-eclipse')!.active, false);
  const hand = [F('jin'), F('rin', { slot: 1 }), F('kenshi', { slot: 2 }), F('brutus', { slot: 3 })];
  const two = computeOrigins(hand, R);
  assert.equal(two.find(o => o.origin === 'ordem-do-eclipse')!.active, true);
  // Jin (Eclipse) fighting: opponent attack 5×2=10 → 10−6=4 < 5 → 5 (minimum)
  let o = vs(hand[0], plain('nyx', 5, 3, []), 1, 1, { hand });
  assert.equal(o.calc.p2.attack, 5);
  o = vs(hand[0], plain('nyx', 6, 3, []), 1, 3, { hand });
  assert.equal(o.calc.p2.attack, 24 - 6);
  // opponent already below 5 stays (minimum never raises)
  o = vs(hand[0], plain('nyx', 2, 3, []), 1, 1, { hand });
  assert.equal(o.calc.p2.attack, 4);
  // a LEGACY card of the same hand does not receive the Eclipse bonus
  o = vs(hand[2], plain('nyx', 6, 3, []), 1, 3, { hand });
  assert.equal(o.calc.p2.attack, 24);
});

test('Eclipse bonus stays active for the whole match after one of its cards is used', () => {
  const coll = (p: string) => fullCollection(p);
  const deck = (p: string, ids: string[]) => ids.map(id => `${p}-${id}`);
  // 4-card deck/hand so the drawn hand is deterministic
  const m4 = mode({ deckSize: 4, handSize: 4, starLimit: 40 });
  let s = startRound(createMatch({ matchId: 'ecl', seed: 3, mode: m4, ruleset: R,
    p1: { id: 'a', name: 'a', kind: 'human', deck: deck('a', ['jin', 'rin', 'kenshi', 'brutus']), collection: coll('a') },
    p2: { id: 'b', name: 'b', kind: 'human', deck: deck('b', ['mao-leve', 'mk-09', 'frangolino', 'madame-rouge']), collection: coll('b') }, now: 0 }), 0);
  const ecl = (st: MatchState) => st.players.p1.origins.find(o => o.origin === 'ordem-do-eclipse')!;
  assert.equal(ecl(s).active, true);
  for (let r = 1; r <= 4 && !isOver(s); r++) {
    const slot = (side: Side) => s.players[side].hand.findIndex(f => !f.used);
    for (const side of ['p1', 'p2'] as Side[]) s = submitAction(s, { matchId: 'ecl', round: s.round, side, actionId: `${side}${r}`, slot: s.players[side].hand[slot(side)].slot, energy: 1, rulesetId: s.rulesetId }, 0).state;
    s = resolvePending(s, 0);
    assert.equal(ecl(s).active, true, `rodada ${r}`);
    if (!isOver(s)) s = startRound(ackRound(s), 0);
  }
});

/* --------------------------------------------------------------- decks */
test('mixed 25★ decks: Eclipse + legacy filler valid; mono-origin not required; allowLegacy:false rejects legacy', () => {
  const coll = fullCollection('p');
  const mixed = ['zed', 'karasu', 'taro', 'jin', 'mao-leve', 'mk-09', 'brutus', 'frangolino'].map(id => `p-${id}`); // 5+2+2+3+2+2+2+2 = 20
  const rep = validateDeck(mixed, coll, MODES.imperial, R);
  assert.equal(rep.ok, true, JSON.stringify(rep.issues));
  assert.equal(rep.stars, 20);
  // the cheapest 8 Eclipse cost 28★ > 25 — the arena must keep accepting mixed decks during the transition
  const cheapest8 = ECLIPSE_CHARACTERS.map(c => c.stars).sort((a, b) => a - b).slice(0, 8).reduce((t, x) => t + x, 0);
  assert.equal(cheapest8, 28);
  const strict = validateDeck(mixed, coll, mode({ allowLegacy: false }), R);
  assert.equal(strict.issues.filter(i => i.code === 'LEGACY').length, 4);
});

test('headless matches with the new ruleset: NPC decks valid, deterministic replay, invariants', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const a = npcEntry(R, M, seed * 7, 'A')!, b = npcEntry(R, M, seed * 7 + 1, 'B')!;
    assert.ok(a && b);
    const run = () => playHeadless({ matchId: `h${seed}`, seed, mode: M, ruleset: R, p1: a, p2: b, npc: { p1: { difficulty: 'dificil', personality: 'equilibrada', seed }, p2: { difficulty: 'normal', personality: 'agressiva', seed: seed + 1 } } });
    const s1 = run(), s2 = run();
    assert.deepEqual(s1.rounds.map(r => [r.winner, r.damage]), s2.rounds.map(r => [r.winner, r.damage]));
    assert.ok(s1.rounds.length <= 4);
    for (const r of s1.rounds) for (const sd of ['p1', 'p2'] as Side[]) { assert.ok(r.lifeAfter[sd] >= 0); assert.ok(r.energyAfter[sd] >= 0); }
    assert.equal(s1.rulesetId, 'r0.5.0-exp');
  }
});

test('V5: r0.4.0 keeps Eclipse −8 for replays; IV/level curve only in r0.5.0 and bounded (+3% IV, +1% level)', async () => {
  const { ivModsFor } = await import('../../src/combat/rules.ts');
  const old = RULESETS['r0.4.0-exp'];
  assert.equal((old.origins['ordem-do-eclipse']!.ability.effects[0] as { amount: number }).amount, -8);
  assert.equal(ivModsFor(old, { forca: 15, impacto: 15, tecnica: 15 }, 5).attackPct, 0);
  assert.equal(ivModsFor(R, { forca: 15, impacto: 15, tecnica: 15 }, 5).attackPct, 4);
  assert.equal(ivModsFor(R, { forca: 0, impacto: 0, tecnica: 0 }, 1).attackPct, 0);
  assert.equal(ivModsFor(R, { forca: 15, impacto: 0, tecnica: 0 }, 1).attackPct, 1.5);
  assert.equal(ivModsFor(R, { forca: 99, impacto: -3, tecnica: 15 }, 99).attackPct, 1.5 + 0.75 + 1);
});
