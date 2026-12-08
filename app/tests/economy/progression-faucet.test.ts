import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, fullInvariants, balance } from '../../src/economy/ledger.ts';
import { registerPlayer, grantLevelReward, grantPassCredits, type Ctx } from '../../src/economy/inventory.ts';
import { ECON_CONFIG } from '../../src/economy/tables.ts';
import { RIFTBORN_CATALOG } from '../../src/economy/catalog.ts';
import { rewardForLevel, pendingLevelRewards } from '../../src/meta/progression.ts';
import { passTiers } from '../../src/meta/pass.ts';
import { EconError } from '../../src/economy/types.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };
const fresh = () => { const s = createState({ seed: 3, env: 'dev', configVersion: ECON_CONFIG.version }); registerPlayer(s, 'ana', 'Ana'); return s; };
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as EconError).code; } return 'OK'; };

test('level reward: amounts come from the table (not the caller); once per (player, level); balanced', () => {
  const s = fresh();
  const a = grantLevelReward(s, ctx, 'ana', 10), b = grantLevelReward(s, ctx, 'ana', 10);
  assert.deepEqual(a, b);
  assert.equal(balance(s, 'ana', 'credits'), rewardForLevel(10).credits);
  const relics = Object.values(s.relics).filter((r) => r.owner === 'ana');
  assert.equal(relics.length, rewardForLevel(10).relics.length);
  assert.ok(relics.every((r) => r.source === 'progressao' && r.provenance === 'free'));
  // a hostile caller passing an object/extra amount cannot inflate anything (signature only takes the level)
  assert.equal(code(() => grantLevelReward(s, ctx, 'ana', { level: 11, credits: 99999 } as never)), 'BAD_INPUT');
  assert.deepEqual(fullInvariants(s), []);
});
test('level reward: bad input rejected', () => {
  const s = fresh();
  for (const l of [1, 0, -3, 2.5, NaN, 1e9]) assert.equal(code(() => grantLevelReward(s, ctx, 'ana', l)), 'BAD_INPUT', String(l));
  assert.equal(code(() => grantLevelReward(s, ctx, 'ghost', 3)), 'UNKNOWN_PLAYER');
  assert.equal(balance(s, 'ana', 'credits'), 0);
});
test('level reward: claiming every pending level 2..30 twice sums exactly the table', () => {
  const s = fresh();
  const pend = pendingLevelRewards(30, []);
  for (let k = 0; k < 2; k++) for (const r of pend) grantLevelReward(s, ctx, 'ana', r.level);
  assert.equal(balance(s, 'ana', 'credits'), pend.reduce((a, r) => a + r.credits, 0));
  assert.equal(Object.values(s.relics).length, pend.reduce((a, r) => a + r.relics.length, 0));
  assert.deepEqual(fullInvariants(s), []);
});
test('pass credits: amount from the pass table, once per (player, season, tier); tiers without credits rejected', () => {
  const s = fresh();
  const amt = passTiers(1)[0].free!.amount!;
  grantPassCredits(s, 'ana', 1, 1); grantPassCredits(s, 'ana', 1, 1);
  assert.equal(balance(s, 'ana', 'credits'), amt);
  assert.equal(code(() => grantPassCredits(s, 'ana', 1, 2)), 'BAD_INPUT', 'tier 2 free track has no credits');
  assert.equal(code(() => grantPassCredits(s, 'ana', 1, 31)), 'BAD_INPUT');
  assert.equal(code(() => grantPassCredits(s, 'ana', 0, 1)), 'BAD_INPUT');
  assert.deepEqual(fullInvariants(s), []);
});
