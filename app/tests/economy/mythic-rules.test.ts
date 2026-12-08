import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, fullInvariants } from '../../src/economy/ledger.ts';
import { registerPlayer, createUnit, craftUnitFromFragments, labGrant, type Ctx } from '../../src/economy/inventory.ts';
import { createListing, createAuction, openTrade, setTradeOffer, MARKET_RULES } from '../../src/economy/market.ts';
import { ECON_CONFIG } from '../../src/economy/tables.ts';
import { RIFTBORN_CATALOG } from '../../src/economy/catalog.ts';
import { EconError } from '../../src/economy/types.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as EconError).code; } return 'OK'; };
const fresh = () => { const s = createState({ seed: 9, env: 'dev', configVersion: ECON_CONFIG.version }); registerPlayer(s, 'ana', 'Ana'); registerPlayer(s, 'beto', 'Beto'); return s; };
const unit = (s: ReturnType<typeof fresh>, id: string) => createUnit(s, ctx, 'ana', { t: 'unit', characterId: id, rarity: RIFTBORN_CATALOG.characters.find((c) => c.id === id)!.rarity, iv: { forca: 7, impacto: 7, tecnica: 7 }, finishId: 'original', patternSeed: 1 } as never, 'pve', {});

test('V3: mythics are never crafted from fragments (Zed)', () => {
  const s = fresh();
  labGrant(s, 'f', 'ana', 'charFrag:zed', 10_000);
  assert.equal(ECON_CONFIG.mythicCraftable, false);
  assert.equal(code(() => craftUnitFromFragments(s, ctx, 'k', 'ana', 'zed')), 'MYTHIC_RESTRICTED');
  assert.equal(code(() => craftUnitFromFragments(s, ctx, 'k2', 'ana', 'kaori')), 'INSUFFICIENT_FUNDS', 'non-mythic path unchanged');
});
test('V3: mythic units cannot be listed, auctioned or traded while the rule is off; others can', () => {
  const s = fresh();
  const z = unit(s, 'zed'), k = unit(s, 'kaori');
  assert.equal(z.rarity, 'mitico');
  assert.equal(MARKET_RULES.mythicTradable, false);
  assert.equal(code(() => createListing(s, ctx, 'l1', 'ana', { type: 'unit', id: z.id }, 100)), 'MYTHIC_RESTRICTED');
  assert.equal(code(() => createAuction(s, ctx, 'a1', 'ana', { type: 'unit', id: z.id }, 100, 5, s.now, s.now + 3_600_000)), 'MYTHIC_RESTRICTED');
  const t = openTrade(s, 't1', 'ana', 'beto');
  assert.equal(code(() => setTradeOffer(s, 't2', 'ana', t.id, { units: [z.id], cosmetics: [], credits: 0 } as never)), 'MYTHIC_RESTRICTED');
  assert.equal(code(() => createListing(s, ctx, 'l2', 'ana', { type: 'unit', id: k.id }, 100)), 'OK');
  assert.deepEqual(fullInvariants(s), []);
});
