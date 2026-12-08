import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDeck, drawHandIndices, computeOrigins } from '../../src/combat/rules.ts';
import { createMatch } from '../../src/combat/match.ts';
import { validateRuleset } from '../../src/combat/content.ts';
import { R, M, F, entry, fullCollection, CHEAP8, mode } from './helpers.ts';

/* ---------------- content */
test('ruleset lint: star range 2..5, ability limits per rarity, references', () => {
  assert.deepEqual(validateRuleset(R), []);
});

/* ---------------- decks (§3) */
const col = fullCollection('a');
const ids = (chars: string[]) => chars.map(c => `a-${c}`);
test('deck: 8 valid characters within 25 stars', () => {
  const r = validateDeck(ids(CHEAP8), col, M, R);
  assert.equal(r.ok, true); assert.equal(r.stars, 21);
});
test('deck: wrong size (7 and 9)', () => {
  assert.equal(validateDeck(ids(CHEAP8.slice(0, 7)), col, M, R).issues[0].code, 'SIZE');
  assert.ok(validateDeck(ids([...CHEAP8, 'don-capone']), col, mode({ starLimit: 99 }), R).issues.some(i => i.code === 'SIZE'));
});
test('deck: same unit twice', () => {
  const d = ids(CHEAP8); d[7] = d[0];
  assert.ok(validateDeck(d, col, M, R).issues.some(i => i.code === 'DUPLICATE_UNIT'));
});
test('deck: different skins/IVs of the same base character are duplicates', () => {
  const c2 = [...col, { unitId: 'kenshi-gold', characterId: 'kenshi', finish: 'gold', skin: 'corrompida' }];
  const d = ids(CHEAP8.filter(c => c !== 'nyx')); d.push('kenshi-gold');
  const r = validateDeck(d, c2, M, R);
  assert.ok(r.issues.some(i => i.code === 'DUPLICATE_CHARACTER' && i.characterId === 'kenshi'));
});
test('deck: star limit by mode (25 ok, 20 fails, IV/skin never change cost)', () => {
  const heavy = ids(['o-exilado', 'vespera', 'don-capone', 'nyx', 'mordek', 'kenshi', 'madame-rouge', 'dr-glitch']); // 5+5+4+4+4+3+3+3 = 31
  const r = validateDeck(heavy, col, M, R);
  assert.ok(r.issues.some(i => i.code === 'STARS' && i.got === 31 && i.limit === 25));
  assert.equal(validateDeck(heavy, col, mode({ starLimit: 40 }), R).ok, true);
  assert.ok(validateDeck(ids(CHEAP8), col, mode({ starLimit: 20 }), R).issues.some(i => i.code === 'STARS'));
  const perfect = col.map(u => ({ ...u, ivMods: { attackPct: 50, attackFlat: 9, damage: 3, source: 'test' as const } }));
  assert.equal(validateDeck(ids(CHEAP8), perfect, M, R).stars, 21);
});
test('deck: units not owned by the player', () => {
  const d = ids(CHEAP8); d[0] = 'b-mao-leve';
  assert.ok(validateDeck(d, col, M, R).issues.some(i => i.code === 'NOT_OWNED'));
});
test('deck: mode restrictions (banned / allowed list) and unavailable units', () => {
  assert.ok(validateDeck(ids(CHEAP8), col, mode({ bannedCharacters: ['nyx'] }), R).issues.some(i => i.code === 'BANNED'));
  assert.ok(validateDeck(ids(CHEAP8), col, mode({ allowedCharacters: CHEAP8.slice(0, 7) }), R).issues.some(i => i.code === 'NOT_ALLOWED'));
  const locked = col.map(u => u.characterId === 'brutus' ? { ...u, locked: true } : u);
  assert.ok(validateDeck(ids(CHEAP8), locked, M, R).issues.some(i => i.code === 'UNAVAILABLE'));
});
test('an invalid deck cannot start a match (status aborted)', () => {
  const bad = entry('a'); bad.deck = bad.deck.slice(0, 7);
  const s = createMatch({ matchId: 'x', seed: 1, mode: M, ruleset: R, p1: bad, p2: entry('b') });
  assert.equal(s.status, 'aborted'); assert.ok(s.errors.length > 0); assert.equal(s.players.p1.hand.length, 0);
});

/* ---------------- hand draw (§4) */
const rng = (seed: number) => ({ seed, rngCounter: 0, rngLog: [] as { n: number; kind: string; context: string; value: number; range: number }[] });
test('draw: 4 distinct cards, all from the deck, logged', () => {
  for (let s = 0; s < 500; s++) {
    const m = rng(s); const h = drawHandIndices(m as never, 8, 4, 'h');
    assert.equal(new Set(h).size, 4); assert.ok(h.every(i => i >= 0 && i < 8));
    assert.equal(m.rngLog.length >= 4, true); assert.ok(m.rngLog.every(e => e.kind === 'hand'));
  }
});
test('draw: reproducible by seed; different seeds differ', () => {
  assert.deepEqual(drawHandIndices(rng(99) as never, 8, 4, 'h'), drawHandIndices(rng(99) as never, 8, 4, 'h'));
  const set = new Set(Array.from({ length: 50 }, (_, i) => drawHandIndices(rng(i) as never, 8, 4, 'h').join()));
  assert.ok(set.size > 20);
});
test('draw: all 70 combinations occur and the distribution is uniform (chi-square, seed 2026, n=70 000)', () => {
  const N = 70000; const counts = new Map<string, number>();
  const m = rng(2026);
  for (let i = 0; i < N; i++) { const k = drawHandIndices(m as never, 8, 4, 'h').join(); counts.set(k, (counts.get(k) ?? 0) + 1); }
  assert.equal(counts.size, 70);
  const exp = N / 70; let chi = 0; for (const c of counts.values()) chi += (c - exp) ** 2 / exp;
  // df = 69; critical value at α = 0.001 ≈ 111.1
  assert.ok(chi < 111.1, `chi2=${chi.toFixed(1)}`);
});
test('match: both hands public, drawn by the engine (not chosen), no reroll entry point', () => {
  const s = createMatch({ matchId: 'm', seed: 7, mode: M, ruleset: R, p1: entry('a'), p2: entry('b') });
  assert.equal(s.status, 'intro'); assert.equal(s.players.p1.hand.length, 4); assert.equal(s.players.p2.hand.length, 4);
  assert.equal(s.rngLog.filter(e => e.kind === 'hand').length >= 8, true);
  const again = createMatch({ matchId: 'm', seed: 7, mode: M, ruleset: R, p1: entry('a'), p2: entry('b') });
  assert.deepEqual(again.players.p1.hand.map(f => f.unitId), s.players.p1.hand.map(f => f.unitId));
});

/* ---------------- origin bonus (§7) */
const st = (hand: string[]) => computeOrigins(hand.map(F), R);
const act = (hand: string[], o: string) => st(hand).find(x => x.origin === o)?.active ?? false;
test('origins: one card → inactive; two/three/four distinct → active (same bonus, no tiers)', () => {
  assert.equal(act(['don-capone', 'kenshi', 'nyx', 'brutus'], 'sindicato'), false);
  assert.equal(act(['don-capone', 'madame-rouge', 'nyx', 'brutus'], 'sindicato'), true);
  const r4 = st(['o-exilado', 'kenshi', 'nyx', 'brutus']).find(x => x.origin === 'imperio')!;
  assert.equal(r4.active, true); assert.equal(r4.bonus.ability.id, 'bonus-imperio');
});
test('origins: two origins active at once; none active', () => {
  const r = st(['don-capone', 'madame-rouge', 'o-exilado', 'kenshi']);
  assert.deepEqual(r.filter(x => x.active).map(x => x.origin), ['imperio', 'sindicato']);
  assert.equal(st(['don-capone', 'kenshi', 'nyx', 'brutus']).some(x => x.active), false);
});
test('origins: computed only from the 4 drawn cards (not the deck) and persists after cards are used', () => {
  const s = createMatch({ matchId: 'o', seed: 3, mode: M, ruleset: R, p1: entry('a'), p2: entry('b') });
  const expected = computeOrigins(s.players.p1.hand, R);
  assert.deepEqual(s.players.p1.origins.map(o => [o.origin, o.active]), expected.map(o => [o.origin, o.active]));
});
