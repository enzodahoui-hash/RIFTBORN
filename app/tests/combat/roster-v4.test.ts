import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULESET, RULESETS, MAX_ABILITIES, validateRuleset, ECLIPSE_CHARACTERS } from '../../src/combat/content.ts';
import { V4_CHARACTERS, STAR_BUDGET, budgetFor } from '../../src/combat/content-v4.ts';
import { RIFT_CANDIDATES } from '../../src/assets/riftborn.generated.ts';
import { OFFICIAL_ORIGIN_IDS } from '../../src/domain/types.ts';

const RAR: Record<string, string> = { 'Comum': 'comum', 'Incomum': 'incomum', 'Rara': 'raro', 'Épica': 'epico', 'Lendária': 'lendario', 'Mítica': 'mitico' };

test('V4: exatamente 70 oficiais, 10 por origem, 1 mítico por origem', () => {
  const off = Object.values(RULESET.characters).filter((c) => c.status === 'oficial');
  assert.equal(off.length, 70);
  for (const o of OFFICIAL_ORIGIN_IDS) {
    const of = off.filter((c) => c.origin === o);
    assert.equal(of.length, 10, o);
    assert.equal(of.filter((c) => c.rarity === 'mitico').length, 1, o);
  }
});

test('V4: ids, origens e raridades coincidem com o catálogo do pacote; Dom Marfim', () => {
  for (const c of V4_CHARACTERS) {
    const k = RIFT_CANDIDATES.find((x) => x.id === c.id);
    assert.ok(k, `${c.id} fora do catálogo`);
    assert.equal(c.origin, k!.origin, c.id);
    assert.equal(c.rarity, RAR[k!.rarity], c.id);
    if (k!.stars != null) assert.equal(c.stars, k!.stars, `${c.id}: estrelas do pacote preservadas`);
  }
  assert.equal(RULESET.characters['don-marfim'].name, 'Dom Marfim');
});

test('V4: Eclipse aprovado preservado; 60 propostas marcadas como provisórias', () => {
  for (const e of ECLIPSE_CHARACTERS) { assert.deepEqual(RULESET.characters[e.id], e); assert.ok(!e.provisional); }
  assert.equal(V4_CHARACTERS.length, 60);
  assert.ok(V4_CHARACTERS.every((c) => c.provisional && c.abilities.every((a) => RULESET.abilities[a]?.provisional)));
  for (const o of OFFICIAL_ORIGIN_IDS) assert.ok(RULESET.origins[o], `bônus de ${o}`);
});

test('V4: limites de habilidades por raridade e ruleset válido', () => {
  for (const c of Object.values(RULESET.characters)) assert.ok(c.abilities.length >= 1 && c.abilities.length <= MAX_ABILITIES[c.rarity], c.id);
  assert.deepEqual(validateRuleset(RULESET), []);
  assert.ok(RULESETS['r0.3.0-exp'], 'r0.3.0 arquivado para replays');
});

test('V4: números vêm do orçamento declarado (sem valores espalhados)', () => {
  for (const c of V4_CHARACTERS) {
    const b = STAR_BUDGET[`${c.rarity}:${c.stars}`]; assert.ok(b, c.id);
    assert.equal(c.power + c.damage, b.power + b.damage, `${c.id}: inclinação preserva o total`);
  }
  assert.throws(() => budgetFor('mitico', 2, 'even'));
});
