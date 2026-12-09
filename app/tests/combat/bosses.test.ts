import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveRound } from '../../src/combat/resolve.ts';
import { BOSS_MUTATORS as B } from '../../src/combat/bosses.ts';
import { createMatch } from '../../src/combat/match.ts';
import { input, side, plain, ab, entry, M } from './helpers.ts';

// p2 is always the boss. Base duel: p1 power 5 / dmg 4, p2 power 5 / dmg 3, 1 energy each ⇒ 10 vs 10.
const boss = (id: string) => ({ p2: B[id] });

test('chefes: os 7 da tabela V5 existem, com regra pública e sem bloqueio', () => {
  assert.equal(Object.keys(B).length, 7);
  for (const m of Object.values(B)) { assert.ok(m.text.length > 10); assert.equal(m.ability.blockable, false); }
});

test('Devorador de Ecos: +3 de ataque só depois de perder a rodada anterior', () => {
  const after = resolveRound(input(side(plain('kenshi', 5, 4), 1), side(plain('brutus', 5, 3), 1, { prevResult: 'lose' }), { round: 2, mutators: boss('ordem-do-eclipse') }));
  assert.equal(after.calc.p2.attack, 13); assert.equal(after.winner, 'p2');
  const won = resolveRound(input(side(plain('kenshi', 5, 4), 1), side(plain('brutus', 5, 3), 1, { prevResult: 'win' }), { round: 2, mutators: boss('ordem-do-eclipse') }));
  assert.equal(won.calc.p2.attack, 10);
});

test('Síndico da Ruína: ao vencer drena 1 de energia, respeitando a reserva', () => {
  const o = resolveRound(input(side(plain('kenshi', 1, 4), 1, { energyLeft: 9 }), side(plain('brutus', 5, 3), 1), { round: 1, mutators: boss('vertice') }));
  assert.equal(o.winner, 'p2'); assert.equal(o.energyAfter.p1, 8);
  // round 3 of 4 with 1 energy left: reserve (1 for the last round) must stay
  const r = resolveRound(input(side(plain('kenshi', 1, 4), 1, { energyLeft: 1 }), side(plain('brutus', 5, 3), 1), { round: 3, mutators: boss('vertice') }));
  assert.equal(r.energyAfter.p1, 1, 'nunca abaixo da reserva mínima');
  const lost = resolveRound(input(side(plain('kenshi', 9, 4), 1, { energyLeft: 9 }), side(plain('brutus', 5, 3), 1), { mutators: boss('vertice') }));
  assert.equal(lost.energyAfter.p1, 9, 'perdendo, não drena');
});

test('Protocolo Abismo: na 1ª rodada o poder do chefe não pode ser reduzido', () => {
  const minus = ab({ id: 'menos', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -3, target: 'opp', min: 1 }] });
  const r1 = resolveRound(input(side(plain('kenshi', 5, 4, [minus]), 1), side(plain('brutus', 5, 3), 1), { round: 1, mutators: boss('ferrum') }));
  assert.equal(r1.calc.p2.power, 5);
  const r2 = resolveRound(input(side(plain('kenshi', 5, 4, [minus]), 1), side(plain('brutus', 5, 3), 1), { round: 2, mutators: boss('ferrum') }));
  assert.equal(r2.calc.p2.power, 2);
});

test('Regente de Sal: +1 de dano só na última rodada', () => {
  const last = resolveRound(input(side(plain('kenshi', 1, 4), 1), side(plain('brutus', 5, 3), 1), { round: M.rounds, mutators: boss('coroa-partida') }));
  assert.equal(last.damage, 4);
  const first = resolveRound(input(side(plain('kenshi', 1, 4), 1), side(plain('brutus', 5, 3), 1), { round: 1, mutators: boss('coroa-partida') }));
  assert.equal(first.damage, 3);
});

test('Colosso da Seiva: cura 1 ao perder, no máximo 2 vezes por partida', () => {
  const o = resolveRound(input(side(plain('kenshi', 9, 4), 1), side(plain('brutus', 5, 3), 1, { life: 12 }), { mutators: boss('instinto') }));
  assert.equal(o.winner, 'p1'); assert.equal(o.lifeAfter.p2, 12 - 4 + 1);
  const capped = resolveRound(input(side(plain('kenshi', 9, 4), 1), side(plain('brutus', 5, 3), 1, { life: 12 }), { mutators: boss('instinto'), perMatchUses: { 'p2:boss-colosso': 2 } }));
  assert.equal(capped.lifeAfter.p2, 8, 'terceira vez não cura');
});

test('A Boca do Vazio: +4 de ataque com vida ≤ 6 no início da rodada', () => {
  const low = resolveRound(input(side(plain('kenshi', 5, 4), 1), side(plain('brutus', 5, 3), 1, { life: 6 }), { mutators: boss('veu') }));
  assert.equal(low.calc.p2.attack, 14);
  const high = resolveRound(input(side(plain('kenshi', 5, 4), 1), side(plain('brutus', 5, 3), 1, { life: 7 }), { mutators: boss('veu') }));
  assert.equal(high.calc.p2.attack, 10);
});

test('Maestro dos Trilhos: +3 de ataque nas rodadas pares', () => {
  for (const [round, atk] of [[1, 10], [2, 13], [3, 10], [4, 13]] as const)
    assert.equal(resolveRound(input(side(plain('kenshi', 5, 4), 1), side(plain('brutus', 5, 3), 1), { round, mutators: boss('desvio') })).calc.p2.attack, atk);
});

test('mutador só afeta o lado do chefe e não aparece em partidas sem chefe', () => {
  const o = resolveRound(input(side(plain('kenshi', 5, 4), 1), side(plain('brutus', 5, 3), 1), { round: 2, mutators: boss('desvio') }));
  assert.equal(o.calc.p1.attack, 10);
  const plainMatch = createMatch({ matchId: 'x', seed: 1, mode: M, ruleset: input(side(plain('kenshi', 1, 1), 1), side(plain('kenshi', 1, 1), 1)).ruleset, p1: entry('a'), p2: entry('b', undefined, 'npc') });
  assert.equal(plainMatch.mutators, undefined);
  const bossMatch = createMatch({ matchId: 'y', seed: 1, mode: M, ruleset: plainMatch.ruleset, p1: entry('a'), p2: entry('b', undefined, 'npc'), mutators: boss('veu') });
  assert.equal(bossMatch.mutators?.p2?.id, 'boca');
});
