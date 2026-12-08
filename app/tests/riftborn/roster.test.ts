import test from 'node:test';
import assert from 'node:assert/strict';
import { RIFT_CANDIDATES } from '../../src/assets/riftborn.generated.ts';
import { RULESET } from '../../src/combat/content.ts';

const RAR: Record<string, string> = { 'Comum': 'comum', 'Incomum': 'incomum', 'Rara': 'raro', 'Épica': 'epico', 'Lendária': 'lendario', 'Mítica': 'mitico' };

test('V4: official ruleset cast = the 70 launch characters of the package (same ids, names, rarity; package stars kept)', () => {
  const official = Object.values(RULESET.characters).filter(c => c.status === 'oficial');
  assert.equal(official.length, 70);
  assert.deepEqual(official.map(c => c.id).sort(), RIFT_CANDIDATES.map(c => c.id).sort());
  for (const c of RIFT_CANDIDATES) {
    const d = RULESET.characters[c.id];
    assert.equal(d.name, c.name, c.id);
    assert.equal(d.rarity, RAR[c.rarity], c.id);
    if (c.stars != null) assert.equal(d.stars, c.stars, c.id);
    assert.equal(d.origin, c.origin, c.id);
  }
});

test('V4: only the 10 Eclipse characters are approved; the other 60 are flagged provisional', () => {
  for (const c of RIFT_CANDIDATES) assert.equal(!!RULESET.characters[c.id].provisional, c.release !== 'aprovado', c.id);
});

test('playable Full Art only where the art was served after verification (40); the rest keep the placeholder', () => {
  const served = RIFT_CANDIDATES.filter(c => RULESET.characters[c.id]?.status === 'oficial' && c.art?.served);
  assert.equal(served.length, 40);
  assert.ok(served.every(c => ['individual_aprovada', 'validar_correspondencia_e_versao'].includes(c.art!.status)));
  assert.ok(!served.some(c => c.id === 'taro'), 'Taro (staging) mantém o placeholder');
});
