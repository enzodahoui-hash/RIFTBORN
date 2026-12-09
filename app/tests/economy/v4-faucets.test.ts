import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, balance, fullInvariants } from '../../src/economy/ledger.ts';
import { ECON_CONFIG } from '../../src/economy/tables.ts';
import { RIFTBORN_CATALOG } from '../../src/economy/catalog.ts';
import { registerPlayer, grantStarterPack, grantMatchReward, type Ctx } from '../../src/economy/inventory.ts';
import { RULESET } from '../../src/combat/content.ts';
import { MODES } from '../../src/combat/modes.ts';
import { validateDeck } from '../../src/combat/rules.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };
const fresh = () => { const s = createState({ seed: 7, env: 'dev', configVersion: ECON_CONFIG.version }); registerPlayer(s, 'a', 'A'); return s; };

test('pacote inicial: 10 personagens, nenhum mítico, uma única vez, forma deck legal de 25★', () => {
  const s = fresh();
  const r1 = grantStarterPack(s, ctx, 'a'); const r2 = grantStarterPack(s, ctx, 'a');
  assert.equal(r1.length, 10); assert.deepEqual(r2, r1);
  const units = Object.values(s.units).filter((u) => u.owner === 'a');
  assert.equal(units.length, 10);
  assert.ok(units.every((u) => u.rarity !== 'mitico' && u.source === 'inicial'));
  const coll = units.map((u) => ({ unitId: u.id, characterId: u.characterId }));
  const cheap = [...coll].sort((x, y) => RULESET.characters[x.characterId].stars - RULESET.characters[y.characterId].stars).slice(0, 8).map((u) => u.unitId);
  assert.equal(validateDeck(cheap, coll, MODES.imperial, RULESET).ok, true);
  assert.deepEqual(fullInvariants(s), []);
});

test('recompensa de partida: uma vez por (partida, jogador); derrota nunca custa; XP sobe nível até 5 e maestria depois', () => {
  const s = fresh(); grantStarterPack(s, ctx, 'a');
  const ids = Object.values(s.units).filter((u) => u.owner === 'a').slice(0, 4).map((u) => u.id);
  const r = grantMatchReward(s, ctx, 'a', 'm1', 'ranqueada', 'loss', ids);
  assert.equal(r.credits, ECON_CONFIG.matchRewards.ranqueada.loss); assert.ok(r.credits >= 0);
  grantMatchReward(s, ctx, 'a', 'm1', 'ranqueada', 'loss', ids);
  assert.equal(balance(s, 'a', 'credits'), ECON_CONFIG.starterCredits + r.credits, 'sem pagamento duplicado');
  assert.throws(() => grantMatchReward(s, ctx, 'a', 'm1', 'ranqueada', 'win', ids), /IDEMPOTENCY_CONFLICT|reutilizada/);
  for (let i = 2; i < 80; i++) grantMatchReward(s, ctx, 'a', `m${i}`, 'npc', 'win', ids);
  const u = s.units[ids[0]];
  assert.equal(u.level, 5); assert.ok(u.mastery > 0);
  assert.throws(() => grantMatchReward(s, ctx, 'a', 'mx', 'npc', 'win', ['nao-existe']), /NOT_OWNER|nao-existe/);
  assert.deepEqual(fullInvariants(s), []);
});
