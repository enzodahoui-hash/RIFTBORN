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

test('baú inicial: 8 personagens distintos, só comum/incomum/raro (máx. 1 raro), uma única vez, deck legal de 25★', () => {
  const s = fresh();
  const r1 = grantStarterPack(s, ctx, 'a'); const r2 = grantStarterPack(s, ctx, 'a');
  assert.equal(r1.length, 8); assert.deepEqual(r2, r1);
  const units = Object.values(s.units).filter((u) => u.owner === 'a');
  assert.equal(units.length, 8);
  assert.equal(new Set(units.map((u) => u.characterId)).size, 8, 'personagens distintos');
  assert.ok(units.every((u) => ['comum', 'incomum', 'raro'].includes(u.rarity) && u.source === 'inicial'));
  assert.ok(units.filter((u) => u.rarity === 'raro').length <= 1);
  const coll = units.map((u) => ({ unitId: u.id, characterId: u.characterId }));
  assert.equal(validateDeck(coll.map((u) => u.unitId), coll, MODES.imperial, RULESET).ok, true);
  assert.deepEqual(fullInvariants(s), []);
});

test('baú inicial: distribuição de raridade bate com as odds publicadas (2000 baús, sementes 1..2000)', () => {
  let n = 0; const count = { comum: 0, incomum: 0, raro: 0 } as Record<string, number>; let withRare = 0;
  for (let seed = 1; seed <= 2000; seed++) {
    const s = createState({ seed, env: 'dev', configVersion: ECON_CONFIG.version }); registerPlayer(s, 'a', 'A');
    const r = grantStarterPack(s, ctx, 'a') as { rarity: string }[];
    for (const x of r) { count[x.rarity]++; n++; }
    if (r.some((x) => x.rarity === 'raro')) withRare++;
  }
  // per slot: comum 65%, incomum 30%, raro 5% (capped at 1 per chest ⇒ P(baú com raro) = 1 − 0,95^8 ≈ 33,7%)
  const pc = count.comum / n, pr = withRare / 2000;
  assert.ok(Math.abs(pc - 0.65) < 0.02, `comum ${pc}`);
  assert.ok(Math.abs(pr - 0.337) < 0.035, `baús com raro ${pr}`);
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
