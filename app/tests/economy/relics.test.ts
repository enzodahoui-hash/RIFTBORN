import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, balance, fullInvariants } from '../../src/economy/ledger.ts';
import { registerPlayer, grantRelic, buyRelic, openRelic, craftEclipseRelic, craftUnitFromFragments, labGrant, discardUnit, setProtected, type Ctx } from '../../src/economy/inventory.ts';
import { ECON_CONFIG, oddsReport, validateConfig, regionAvailability } from '../../src/economy/tables.ts';
import { DEMO_CATALOG, makeCatalog, DEMO_CHARACTERS, scenario45 } from '../../src/economy/catalog.ts';
import { rollRecruitRelic, rollIVs, isPerfect, type Draw } from '../../src/economy/generate.ts';
import { hash32 } from '../../src/combat/rng.ts';
import { RELIC_TIERS, EconError } from '../../src/economy/types.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: DEMO_CATALOG };
export const fresh = (seed = 7, env: 'dev' | 'prod' = 'dev') => { const s = createState({ seed, env, configVersion: ECON_CONFIG.version }); registerPlayer(s, 'ana', 'Ana'); registerPlayer(s, 'beto', 'Beto'); return s; };
const drawFrom = (seed: number): Draw => { let n = 0; return (range) => { const lim = Math.floor(0x100000000 / range) * range; for (;;) { const x = hash32(seed, n++); if (x < lim) return x % range; } }; };
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as EconError).code; } return 'OK'; };

test('config is valid: totals, ≥1 character, tables sum to 100%, no craft/discard cycles', () => {
  assert.deepEqual(validateConfig(ECON_CONFIG), []);
  const totals = Object.fromEntries(RELIC_TIERS.map((t) => [t, ECON_CONFIG.relics[t].total]));
  assert.deepEqual(totals, { comum: 3, raro: 4, epico: 5, lendario: 7, eclipse: 10 });
});

test('every relic tier yields exactly its total, characters first, ≥1 full unit (2000 rolls per tier)', () => {
  for (const tier of RELIC_TIERS) for (let i = 0; i < 2000; i++) {
    const r = rollRecruitRelic(drawFrom(1000 + i), ECON_CONFIG, DEMO_CATALOG, tier);
    assert.equal(r.length, ECON_CONFIG.relics[tier].total);
    assert.equal(r.filter((x) => x.t === 'unit').length, ECON_CONFIG.relics[tier].characters);
    assert.equal(r[0].t, 'unit');
  }
});

test('odds report: per-character probabilities sum to 100% for every tier and region', () => {
  for (const tier of RELIC_TIERS) for (const region of [undefined, 'sindicato', 'ordem-do-eclipse']) {
    const o = oddsReport(ECON_CONFIG, DEMO_CATALOG, tier, region);
    const s = o.characters.reduce((a, c) => a + c.perSlot, 0);
    assert.ok(Math.abs(s - 1) < 1e-9, `${tier}/${region}: ${s}`);
    assert.ok(Math.abs(o.rarity.reduce((a, r) => a + r.effectivePct, 0) - 100) < 1e-9);
  }
});

test('unreleased / expansion characters are never drawn and never in odds', () => {
  const chars = [...DEMO_CHARACTERS, { id: 'futuro', name: 'Futuro', origin: 'sindicato', rarity: 'comum' as const, status: 'nao-lancado' as const, weight: 1, playable: true },
    { id: 'expansao', name: 'Expansão', origin: 'sindicato', rarity: 'mitico' as const, status: 'expansao' as const, weight: 1, playable: true }];
  const cat = makeCatalog(chars, 'test');
  for (const tier of RELIC_TIERS) assert.ok(!oddsReport(ECON_CONFIG, cat, tier).characters.some((c) => c.characterId === 'futuro' || c.characterId === 'expansao'));
  for (let i = 0; i < 3000; i++) for (const x of rollRecruitRelic(drawFrom(i), ECON_CONFIG, cat, 'eclipse')) if (x.t === 'unit' || x.t === 'charFragments') assert.ok(x.characterId !== 'futuro' && x.characterId !== 'expansao');
});

test('Zed and mythics are obtainable from recruitment relics with computable odds', () => {
  const o = oddsReport(ECON_CONFIG, DEMO_CATALOG, 'comum');
  const zed = o.characters.find((c) => c.characterId === 'zed')!;
  assert.ok(zed && zed.perSlot > 0);
  // V5 comum: mythic 0.0001%; Zed weight 0.5 vs 1+1 ⇒ 0.0001% × 0.5/2.5
  assert.ok(Math.abs(zed.perSlot - 0.000001 * 0.2) < 1e-15, String(zed.perSlot));
});

test('empirical rarity frequencies match the table (chi-square, n=60000, seed 42)', () => {
  const tier = 'raro', n = 60000;
  const counts: Record<string, number> = {};
  const d = drawFrom(42);
  for (let i = 0; i < n / 2; i++) for (const x of rollRecruitRelic(d, ECON_CONFIG, DEMO_CATALOG, tier)) if (x.t === 'unit') counts[x.rarity] = (counts[x.rarity] ?? 0) + 1;
  const tot = Object.values(counts).reduce((a, b) => a + b, 0);
  let chi = 0;
  for (const [r, p] of Object.entries(ECON_CONFIG.rarityWeights[tier])) { const e = (p / 100) * tot; chi += ((counts[r] ?? 0) - e) ** 2 / e; }
  assert.ok(chi < 20.52, `chi2=${chi.toFixed(2)} (df=5, p=0.001 crit 20.52)`);
});

test('IVs: independent uniform 0..15; perfect 1/4096 by construction; empirical check n=409600', () => {
  const d = drawFrom(99); let perfect = 0; const hist = new Array(16).fill(0);
  const n = 409600;
  for (let i = 0; i < n; i++) { const iv = rollIVs(d, 'x'); hist[iv.forca]++; if (isPerfect(iv)) perfect++; }
  // expected 100 perfect; 99.9% Poisson range ≈ [70,133]
  assert.ok(perfect >= 70 && perfect <= 133, `perfect=${perfect}`);
  let chi = 0; for (const h of hist) chi += (h - n / 16) ** 2 / (n / 16);
  assert.ok(chi < 37.7, `chi2=${chi}`); // df=15, p=0.001
});

test('grant → open: unique ids, ledger balanced, history and table version stamped', () => {
  const s = fresh();
  const r = grantRelic(s, ctx, 'g1', 'ana', 'recrutamento', 'lendario', 'chefao');
  const res = openRelic(s, ctx, 'o1', 'ana', r.id);
  assert.equal(res.rewards.length, 7);
  assert.equal(res.tableVersion, ECON_CONFIG.version);
  const ids = res.rewards.flatMap((x) => ('unitId' in x ? [x.unitId] : 'itemId' in x ? [x.itemId] : []));
  assert.equal(new Set(ids).size, ids.length);
  for (const x of res.rewards) if (x.t === 'unit') { const u = s.units[x.unitId]; assert.equal(u.owner, 'ana'); assert.equal(u.tableVersion, ECON_CONFIG.version); assert.equal(u.relicId, r.id); }
  assert.deepEqual(fullInvariants(s), []);
});

test('opening needs no key; reconnection does not re-consume or duplicate', () => {
  const s = fresh();
  const r = grantRelic(s, ctx, 'g1', 'ana', 'recrutamento', 'epico', 'missao');
  const a = openRelic(s, ctx, 'open-1', 'ana', r.id);
  const units = Object.keys(s.units).length;
  const b = openRelic(s, ctx, 'open-1', 'ana', r.id);            // same request retried
  const c = openRelic(s, ctx, 'open-2-after-reconnect', 'ana', r.id); // new request after reconnect
  assert.equal(Object.keys(s.units).length, units);
  assert.deepEqual(b.rewards, a.rewards); assert.deepEqual(c.rewards, a.rewards); assert.equal(c.replayed, true);
  assert.equal(code(() => openRelic(s, ctx, 'x', 'beto', r.id)), 'NOT_OWNER');
});

test('idempotency: same key returns same result; same key with different input is refused', () => {
  const s = fresh();
  labGrant(s, 'lg', 'ana', 'credits', 1000);
  const r1 = buyRelic(s, ctx, 'buy-1', 'ana', 'comum');
  const r2 = buyRelic(s, ctx, 'buy-1', 'ana', 'comum');
  assert.equal(r1.id, r2.id); assert.equal(balance(s, 'ana', 'credits'), 850);
  assert.equal(code(() => buyRelic(s, ctx, 'buy-1', 'ana', 'raro')), 'IDEMPOTENCY_CONFLICT');
});

test('purchase: credits only, no negative balance, Eclipse never sold, failed op changes nothing', () => {
  const s = fresh();
  labGrant(s, 'lg', 'ana', 'credits', 100);
  const before = JSON.stringify(s.balances);
  assert.equal(code(() => buyRelic(s, ctx, 'b', 'ana', 'comum')), 'INSUFFICIENT_FUNDS');
  assert.equal(JSON.stringify(s.balances), before);
  assert.equal(code(() => buyRelic(s, ctx, 'b2', 'ana', 'eclipse')), 'NOT_PURCHASABLE');
  assert.equal(code(() => grantRelic(s, ctx, 'b3', 'ana', 'recrutamento', 'comum', 'loja-premium')), 'NOT_PURCHASABLE');
});

test('Eclipse relic from fragments; regional relic refused for origin without released characters', () => {
  const s = fresh();
  labGrant(s, 'lg', 'ana', 'relicFrag:eclipse', 10);
  const r = craftEclipseRelic(s, ctx, 'c', 'ana');
  assert.equal(r.tier, 'eclipse'); assert.equal(balance(s, 'ana', 'relicFrag:eclipse'), 0);
  assert.equal(openRelic(s, ctx, 'o', 'ana', r.id).rewards.length, 10);
  assert.equal(regionAvailability(DEMO_CATALOG, 'vertice').ok, false);
  assert.equal(code(() => grantRelic(s, ctx, 'g', 'ana', 'recrutamento', 'raro', 'evento', 'vertice')), 'NO_ELIGIBLE');
});

test('regional relic boosts its origin but does not exclude others', () => {
  const g = oddsReport(ECON_CONFIG, DEMO_CATALOG, 'raro'), r = oddsReport(ECON_CONFIG, DEMO_CATALOG, 'raro', 'sindicato');
  const p = (o: typeof g, id: string) => o.characters.find((c) => c.characterId === id)!.perSlot;
  assert.ok(p(r, 'madame-rouge') > p(g, 'madame-rouge'));
  assert.ok(p(r, 'kenshi') > 0);
});

test('targeted acquisition by fragments: consumes cost, IV not guaranteed perfect', () => {
  const s = fresh();
  const cost = ECON_CONFIG.fragmentsToUnit[ctx.cat.characters.find((c) => c.id === 'kenshi')!.rarity];
  labGrant(s, 'lg', 'ana', 'charFrag:kenshi', cost + 50);
  craftUnitFromFragments(s, ctx, 'c1', 'ana', 'kenshi');
  assert.equal(balance(s, 'ana', 'charFrag:kenshi'), 50);
  assert.equal(code(() => craftUnitFromFragments(s, ctx, 'c2', 'ana', 'o-exilado')), 'MYTHIC_RESTRICTED', 'V3: mythics are never crafted');
});

test('discard: credits or fragments; protected/rare units need explicit protection removal or acknowledgement', () => {
  const s = fresh(3);
  const r = grantRelic(s, ctx, 'g', 'ana', 'recrutamento', 'eclipse', 'conquista');
  const res = openRelic(s, ctx, 'o', 'ana', r.id);
  const units = res.rewards.filter((x) => x.t === 'unit') as Extract<(typeof res.rewards)[number], { t: 'unit' }>[];
  const rare = units.find((u) => ['epico', 'lendario', 'mitico'].includes(u.rarity))!;
  assert.equal(code(() => discardUnit(s, ctx, 'd1', 'ana', rare.unitId, 'credits')), 'NEEDS_ACK');
  setProtected(s, 'p', 'ana', rare.unitId, true);
  assert.equal(code(() => discardUnit(s, ctx, 'd2', 'ana', rare.unitId, 'credits', rare.unitId)), 'PROTECTED');
  setProtected(s, 'p2', 'ana', rare.unitId, false);
  const v = discardUnit(s, ctx, 'd3', 'ana', rare.unitId, 'fragments', rare.unitId);
  assert.equal(balance(s, 'ana', `charFrag:${rare.characterId}`) >= v.value, true);
  assert.equal(s.units[rare.unitId].destroyed, true);
  assert.equal(code(() => discardUnit(s, ctx, 'd4', 'ana', rare.unitId, 'credits', rare.unitId)), 'NOT_FOUND');
  assert.deepEqual(fullInvariants(s), []);
});

test('labs cannot generate value in production', () => {
  const s = fresh(1, 'prod');
  assert.equal(code(() => labGrant(s, 'x', 'ana', 'credits', 10)), 'NOT_ALLOWED_IN_ENV');
});

test('craft/discard cycle cannot create value: expected discard value of a relic < its price (all tiers, demo + 45 scenario)', () => {
  for (const cat of [DEMO_CATALOG, makeCatalog(scenario45(), 's45')]) for (const tier of RELIC_TIERS) {
    const price = ECON_CONFIG.relics[tier].priceCredits; if (price == null) continue;
    const o = oddsReport(ECON_CONFIG, cat, tier);
    const evUnits = o.characters.reduce((a, c) => a + c.perSlot * ECON_CONFIG.discard.credits[c.rarity], 0) * ECON_CONFIG.relics[tier].characters;
    const it = ECON_CONFIG.items[tier]; const wt = Object.values(it.weights).reduce((a, b) => a + b, 0);
    const evCredits = ECON_CONFIG.relics[tier].items * (it.weights.credits / wt) * (it.credits[0] + it.credits[1]) / 2;
    assert.ok(evUnits + evCredits < price, `${cat.version}/${tier}: ${evUnits + evCredits} ≥ ${price}`);
  }
});

test('grant refuses prototype keys as tiers (audit B3)', () => {
  const s = fresh();
  for (const t of ['toString', '__proto__', 'constructor']) {
    assert.equal(code(() => grantRelic(s, ctx, `p-${t}`, 'ana', 'recrutamento', t as never, 'chefao')), 'BAD_INPUT');
    assert.equal(code(() => grantRelic(s, ctx, `pc-${t}`, 'ana', 'cosmetico', t as never, 'chefao')), 'BAD_INPUT');
  }
});
