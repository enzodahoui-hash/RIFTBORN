import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, balance, fullInvariants } from '../../src/economy/ledger.ts';
import { registerPlayer, grantRelic, openRelic, labGrant, activateSkin, transformFragments, disenchantFragment, equipSkin, grantBoundEdition, labPremiumCosmetic, craftUnitFromFragments, type Ctx } from '../../src/economy/inventory.ts';
import { createListing, buyNow, openTrade, setTradeOffer, confirmTrade } from '../../src/economy/market.ts';
import { ECON_CONFIG, transformOdds, drawableSkins } from '../../src/economy/tables.ts';
import { DEMO_CATALOG } from '../../src/economy/catalog.ts';
import { rollCosmeticRelic, type Draw } from '../../src/economy/generate.ts';
import { hash32 } from '../../src/combat/rng.ts';
import type { EconState, EconError } from '../../src/economy/types.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: DEMO_CATALOG };
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as EconError).code; } return 'OK'; };
const drawFrom = (seed: number): Draw => { let n = 0; return (range) => { const lim = Math.floor(0x100000000 / range) * range; for (;;) { const x = hash32(seed, n++); if (x < lim) return x % range; } }; };
function fresh() { const s = createState({ seed: 11, env: 'dev', configVersion: ECON_CONFIG.version }); registerPlayer(s, 'ana', 'Ana'); registerPlayer(s, 'beto', 'Beto'); return s; }
/** Directly create fragments through real cosmetic relic openings until we have n. */
function fragments(s: EconState, who: string, n: number): string[] {
  let i = 0;
  while (Object.values(s.cosmetics).filter((c) => c.owner === who && c.kind === 'skinFragment' && !c.destroyed).length < n) {
    const r = grantRelic(s, ctx, `cg-${who}-${i}`, who, 'cosmetico', 'epico', 'missao'); openRelic(s, ctx, `co-${who}-${i++}`, who, r.id);
  }
  return Object.values(s.cosmetics).filter((c) => c.owner === who && c.kind === 'skinFragment' && !c.destroyed).slice(0, n).map((c) => c.id);
}

test('cosmetic relic: totals, permanent skins much rarer than fragments, skins of unowned characters possible', () => {
  let frag = 0, skin = 0;
  for (let i = 0; i < 4000; i++) for (const x of rollCosmeticRelic(drawFrom(i), ECON_CONFIG, DEMO_CATALOG, 'raro')) { if (x.t === 'skinFragment') frag++; if (x.t === 'skin') skin++; }
  assert.ok(frag > skin * 10, `frag ${frag} skin ${skin}`);
  // a player with zero units can hold skin fragments/skins of any character
  const s = fresh(); const r = grantRelic(s, ctx, 'g', 'beto', 'cosmetico', 'epico', 'conquista'); openRelic(s, ctx, 'o', 'beto', r.id);
  for (const u of Object.values(s.units)) if (u.owner === 'beto') s.units[u.id].destroyed = true; // fixture: no characters owned
  assert.ok(Object.values(s.cosmetics).every((c) => c.owner === 'beto'));
});

test('activation: fragment + essence → the same permanent skin; insufficient essence changes nothing', () => {
  const s = fresh(); const [f] = fragments(s, 'ana', 1);
  const defId = s.cosmetics[f].defId;
  const ess = balance(s, 'ana', 'essence');
  const cost = ECON_CONFIG.workshop.activationEssence[DEMO_CATALOG.skins.find((x) => x.id === defId)!.tier]!;
  if (ess < cost) assert.equal(code(() => activateSkin(s, ctx, 'a0', 'ana', f)), 'INSUFFICIENT_FUNDS');
  assert.equal(s.cosmetics[f].destroyed, undefined);
  labGrant(s, 'ess', 'ana', 'essence', 500);
  const before = balance(s, 'ana', 'essence');
  const skin = activateSkin(s, ctx, 'a1', 'ana', f);
  assert.equal(skin.defId, defId); assert.equal(skin.kind, 'skin');
  assert.equal(balance(s, 'ana', 'essence'), before - cost);
  assert.equal(s.cosmetics[f].destroyed, true);
  assert.equal(code(() => activateSkin(s, ctx, 'a2', 'ana', f)), 'NOT_FOUND');
});

test('3-any-fragment transform: no essence cost, consumes exactly 3, produces one permanent skin (never a fragment)', () => {
  const s = fresh(); const ids = fragments(s, 'ana', 3);
  const ess = balance(s, 'ana', 'essence'), essP = balance(s, 'ana', 'essence-premium');
  const out = transformFragments(s, ctx, 't1', 'ana', ids);
  assert.equal(out.kind, 'skin');
  assert.ok(drawableSkins(DEMO_CATALOG).some((d) => d.id === out.defId));
  for (const id of ids) assert.equal(s.cosmetics[id].destroyed, true);
  assert.equal(balance(s, 'ana', 'essence'), ess); assert.equal(balance(s, 'ana', 'essence-premium'), essP);
  assert.equal(code(() => transformFragments(s, ctx, 't2', 'ana', ids)), 'NOT_FOUND');
  const two = fragments(s, 'ana', 2);
  assert.equal(code(() => transformFragments(s, ctx, 't3', 'ana', [two[0], two[0], two[1]])), 'BAD_INPUT');
  assert.equal(code(() => transformFragments(s, ctx, 't4', 'ana', two)), 'BAD_INPUT');
  assert.deepEqual(fullInvariants(s), []);
});

test('transform odds are published and sum to 100%; there is NO "3 identical = same skin" recipe', () => {
  const o = transformOdds(ECON_CONFIG, DEMO_CATALOG);
  assert.ok(Math.abs(o.reduce((a, b) => a + b.p, 0) - 1) < 1e-9);
  // with 3 fragments of the same skin, result still follows the published odds (not guaranteed)
  let same = 0, n = 0;
  for (let k = 0; k < 40; k++) {
    const s = createState({ seed: 500 + k, env: 'dev', configVersion: 'x' }); registerPlayer(s, 'ana', 'Ana');
    const ids = fragments(s, 'ana', 3);
    const def = s.cosmetics[ids[0]].defId; for (const id of ids) s.cosmetics[id].defId = def; // force identical (test fixture)
    if (transformFragments(s, ctx, 'tt', 'ana', ids).defId === def) same++; n++;
  }
  assert.ok(same < n / 2, `${same}/${n} returned the same skin`);
});

test('disenchant: fragment → essence below activation cost (no loop)', () => {
  const s = fresh(); const [f] = fragments(s, 'ana', 1);
  const e0 = balance(s, 'ana', 'essence');
  const v = disenchantFragment(s, ctx, 'd', 'ana', f);
  assert.equal(balance(s, 'ana', 'essence'), e0 + v);
  const tier = DEMO_CATALOG.skins.find((x) => x.id === s.cosmetics[f].defId)!.tier;
  assert.ok(v < ECON_CONFIG.workshop.activationEssence[tier]!);
});

test('skins can be kept without the character; equip only on compatible owned unit; one skin ⇒ one unit', () => {
  const s = fresh();
  const skin = labPremiumCosmetic(s, ctx, 'p', 'ana', 'kenshi:sobrevivente'); // premium path just to obtain a known skin
  assert.equal(Object.values(s.units).filter((u) => u.owner === 'ana').length, 0);
  labGrant(s, 'f', 'ana', 'charFrag:kenshi', 100_000);
  const u1 = craftUnitFromFragments(s, ctx, 'c1', 'ana', 'kenshi') as { unitId: string };
  const u2 = craftUnitFromFragments(s, ctx, 'c2', 'ana', 'kenshi') as { unitId: string };
  equipSkin(s, ctx, 'e1', 'ana', u1.unitId, skin.id);
  equipSkin(s, ctx, 'e2', 'ana', u2.unitId, skin.id); // moves, never duplicates
  assert.equal(s.units[u1.unitId].equippedSkin, undefined); assert.equal(s.units[u2.unitId].equippedSkin, skin.id);
  labGrant(s, 'f2', 'ana', 'charFrag:mao-leve', 100_000);
  const u3 = craftUnitFromFragments(s, ctx, 'c3', 'ana', 'mao-leve') as { unitId: string };
  assert.equal(code(() => equipSkin(s, ctx, 'e3', 'ana', u3.unitId, skin.id)), 'BAD_INPUT');
  assert.deepEqual(fullInvariants(s), []);
});

test('selling a unit does not carry its equipped normal skin; bound editions travel with the unit', () => {
  const s = fresh();
  labGrant(s, 'f', 'ana', 'charFrag:kenshi', 100_000); labGrant(s, 'cr', 'beto', 'credits', 10000);
  const u = craftUnitFromFragments(s, ctx, 'c1', 'ana', 'kenshi') as { unitId: string };
  const u2 = craftUnitFromFragments(s, ctx, 'c2', 'ana', 'kenshi') as { unitId: string };
  const [f1, f2, f3] = fragments(s, 'ana', 3); const sk = transformFragments(s, ctx, 'tr', 'ana', [f1, f2, f3]);
  // fixture: make it compatible with kenshi for the equip test
  s.cosmetics[sk.id].defId = 'kenshi:corrompida';
  equipSkin(s, ctx, 'eq', 'ana', u.unitId, sk.id);
  const l = createListing(s, ctx, 'l', 'ana', { type: 'unit', id: u.unitId }, 500);
  buyNow(s, ctx, 'b', 'beto', l.id, 500);
  assert.equal(s.units[u.unitId].owner, 'beto'); assert.equal(s.units[u.unitId].equippedSkin, undefined);
  assert.equal(s.cosmetics[sk.id].owner, 'ana'); assert.equal(s.cosmetics[sk.id].equippedOn, undefined);
  grantBoundEdition(s, ctx, 'ed', 'ana', u2.unitId, 'kenshi:fundador');
  const t = openTrade(s, 'to', 'ana', 'beto');
  const v = setTradeOffer(s, 'so', 'ana', t.id, { units: [u2.unitId], cosmetics: [] }).version;
  confirmTrade(s, 'ca', 'ana', t.id, v); confirmTrade(s, 'cb', 'beto', t.id, v);
  assert.equal(s.units[u2.unitId].owner, 'beto'); assert.equal(s.units[u2.unitId].bound?.serial, 1);
  assert.deepEqual(fullInvariants(s), []);
});

test('numbered edition: cap is never exceeded; serials unique', () => {
  const s = fresh();
  labGrant(s, 'f', 'ana', 'charFrag:mao-leve', 1000 * 102);
  const cap = DEMO_CATALOG.editions.find((e) => e.id === 'fundadores')!.cap!;
  const serials = new Set<number>(); let refused = 0;
  for (let i = 0; i < cap + 2; i++) {
    const u = craftUnitFromFragments(s, ctx, `c${i}`, 'ana', 'mao-leve') as { unitId: string };
    try { serials.add(grantBoundEdition(s, ctx, `e${i}`, 'ana', u.unitId, 'mao-leve:fundador').serial!); } catch (e) { assert.equal((e as EconError).code, 'EDITION_SOLD_OUT'); refused++; }
  }
  assert.equal(serials.size, cap); assert.equal(refused, 2); assert.equal(s.editions.fundadores, cap);
  assert.deepEqual(fullInvariants(s), []);
});

test('pattern seed and IVs are preserved across transfers', () => {
  const s = fresh(); labGrant(s, 'f', 'ana', 'charFrag:brutus', 100_000); labGrant(s, 'cr', 'beto', 'credits', 999);
  const u = craftUnitFromFragments(s, ctx, 'c', 'ana', 'brutus') as { unitId: string };
  const snap = { p: s.units[u.unitId].patternSeed, iv: { ...s.units[u.unitId].iv }, serial: s.units[u.unitId].serial };
  const l = createListing(s, ctx, 'l', 'ana', { type: 'unit', id: u.unitId }, 100); buyNow(s, ctx, 'b', 'beto', l.id, 100);
  const x = s.units[u.unitId];
  assert.deepEqual({ p: x.patternSeed, iv: x.iv, serial: x.serial }, snap);
  assert.equal(x.owners.length, 2);
});

test('premium taint: premium cosmetics are not tradable; workshop output from premium inputs is tainted', () => {
  const s = fresh();
  const p = labPremiumCosmetic(s, ctx, 'p', 'ana', 'nyx:ascendida');
  assert.equal(code(() => createListing(s, ctx, 'l', 'ana', { type: 'cosmetic', id: p.id }, 10)), 'PREMIUM_TAINT');
  const [f1, f2, f3] = fragments(s, 'ana', 3); s.cosmetics[f1].provenance = 'premium'; // fixture: one premium-derived input
  const out = transformFragments(s, ctx, 't', 'ana', [f1, f2, f3]);
  assert.equal(out.provenance, 'premium');
  assert.equal(code(() => createListing(s, ctx, 'l2', 'ana', { type: 'cosmetic', id: out.id }, 10)), 'PREMIUM_TAINT');
  const t = openTrade(s, 'to', 'ana', 'beto');
  assert.equal(code(() => setTradeOffer(s, 'so', 'ana', t.id, { units: [], cosmetics: [out.id] })), 'PREMIUM_TAINT');
});
