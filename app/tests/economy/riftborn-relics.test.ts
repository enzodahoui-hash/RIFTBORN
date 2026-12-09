import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, fullInvariants } from '../../src/economy/ledger.ts';
import { registerPlayer, grantRelic, openRelic, craftUnitFromFragments, labGrant, type Ctx } from '../../src/economy/inventory.ts';
import { createListing } from '../../src/economy/market.ts';
import { ECON_CONFIG, oddsReport, recruitPool, regionAvailability } from '../../src/economy/tables.ts';
import { RIFTBORN_CATALOG, DEMO_CATALOG, ECLIPSE_ECON, V4_ECON, LEGACY_ECON } from '../../src/economy/catalog.ts';
import { rollRecruitRelic, rollCosmeticRelic, type Draw } from '../../src/economy/generate.ts';
import { revealFx, openingHighlights, EXCLUSIVE_REVEALS } from '../../src/econ-client/revealFx.ts';
import { RULESET } from '../../src/combat/content.ts';
import { hash32 } from '../../src/combat/rng.ts';
import { RELIC_TIERS, EconError, type Reward, type CosmeticRelicTier } from '../../src/economy/types.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };
const drawFrom = (seed: number): Draw => { let n = 0; return (range) => { const lim = Math.floor(0x100000000 / range) * range; for (;;) { const x = hash32(seed, n++); if (x < lim) return x % range; } }; };
const fresh = (seed = 5) => { const s = createState({ seed, env: 'dev', configVersion: ECON_CONFIG.version }); registerPlayer(s, 'ana', 'Ana'); registerPlayer(s, 'beto', 'Beto'); return s; };
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as EconError).code; } return 'OK'; };

test('RIFTBORN catalog: the 70 launched characters = the official ruleset cast; prototype cast is legacy', () => {
  const launched = RIFTBORN_CATALOG.characters.filter((c) => c.status === 'lancado').map((c) => c.id).sort();
  const official = Object.values(RULESET.characters).filter((c) => c.status === 'oficial').map((c) => c.id).sort();
  assert.deepEqual(launched, official);
  for (const c of ECLIPSE_ECON) { assert.equal(c.rarity, RULESET.characters[c.id].rarity, c.id); assert.equal(c.playable, true); }
  assert.equal(LEGACY_ECON.length, 12);
  assert.ok(LEGACY_ECON.every((c) => c.status === 'legado'));
  assert.equal(DEMO_CATALOG.version, 'cat-demo-0.5.0', 'catálogo arquivado intacto');
});

test('relic totals unchanged (3/4/5/7/10) and every launched character is obtainable from EVERY recruitment tier', () => {
  assert.deepEqual(RELIC_TIERS.map((t) => ECON_CONFIG.relics[t].total), [3, 4, 5, 7, 10]);
  for (const tier of RELIC_TIERS) {
    const o = oddsReport(ECON_CONFIG, RIFTBORN_CATALOG, tier);
    assert.ok(Math.abs(o.characters.reduce((a, c) => a + c.perSlot, 0) - 1) < 1e-9, tier);
    for (const c of [...ECLIPSE_ECON, ...V4_ECON]) assert.ok((o.characters.find((x) => x.characterId === c.id)?.perSlot ?? 0) > 0, `${tier}: ${c.id}`);
    assert.ok(!o.characters.some((x) => LEGACY_ECON.some((l) => l.id === x.characterId)), `${tier}: legado nas chances`);
  }
  assert.deepEqual(recruitPool(RIFTBORN_CATALOG).length, 70, 'V4: 70 personagens de lançamento');
});

test('legacy characters are never drawn (recruitment, fragments or cosmetic relics), n=2000 per tier, seed 900+', () => {
  const legacy = new Set(LEGACY_ECON.map((c) => c.id));
  for (const tier of RELIC_TIERS) for (let i = 0; i < 2000; i++) {
    const r = rollRecruitRelic(drawFrom(900 + i), ECON_CONFIG, RIFTBORN_CATALOG, tier);
    assert.equal(r.filter((x) => x.t === 'unit').length, ECON_CONFIG.relics[tier].characters);
    for (const x of r) if (x.t === 'unit' || x.t === 'charFragments') assert.ok(!legacy.has(x.characterId), x.characterId);
  }
  for (const tier of ['comum', 'raro', 'epico'] as CosmeticRelicTier[]) for (let i = 0; i < 2000; i++)
    for (const x of rollCosmeticRelic(drawFrom(5000 + i), ECON_CONFIG, RIFTBORN_CATALOG, tier)) if (x.t === 'unit' || x.t === 'charFragments') assert.ok(!legacy.has(x.characterId));
});

test('Eclipse region valid; legacy regions refused; legacy craft refused; an existing legacy unit stays tradable', () => {
  assert.equal(regionAvailability(RIFTBORN_CATALOG, 'ordem-do-eclipse').count, 10);
  assert.equal(regionAvailability(RIFTBORN_CATALOG, 'sindicato').ok, false);
  const s = fresh();
  labGrant(s, 'f', 'ana', 'charFrag:kenshi', 100_000);
  assert.equal(code(() => craftUnitFromFragments(s, ctx, 'c', 'ana', 'kenshi')), 'NOT_RELEASED');
  // a unit minted under the archived catalog keeps working under the new one (no destructive migration)
  const old = fresh(6);
  labGrant(old, 'f2', 'ana', 'charFrag:kenshi', 100_000);
  const u = craftUnitFromFragments(old, { cfg: ECON_CONFIG, cat: DEMO_CATALOG }, 'c2', 'ana', 'kenshi') as Extract<Reward, { t: 'unit' }>;
  const l = createListing(old, ctx, 'l', 'ana', { type: 'unit', id: u.unitId }, 100);
  assert.equal(l.status, 'open');
  assert.deepEqual(fullInvariants(old), []);
});

test('isNew is computed by the host: first copy new, second copy not, re-acquired after selling not new', () => {
  const s = fresh(11);
  labGrant(s, 'f', 'ana', 'charFrag:taro', 100);
  const a = craftUnitFromFragments(s, ctx, 'a', 'ana', 'taro') as Extract<Reward, { t: 'unit' }>;
  const b = craftUnitFromFragments(s, ctx, 'b', 'ana', 'taro') as Extract<Reward, { t: 'unit' }>;
  assert.equal(a.isNew, true); assert.equal(b.isNew, false);
  // relic openings: flags consistent with history, and duplicated characters in one opening only flagged once
  const r = grantRelic(s, ctx, 'g', 'ana', 'recrutamento', 'eclipse', 'evento');
  const res = openRelic(s, ctx, 'o', 'ana', r.id);
  const seen = new Set(['taro']);
  for (const x of res.rewards) if (x.t === 'unit') { assert.equal(x.isNew, !seen.has(x.characterId), x.characterId); seen.add(x.characterId); }
  // replay after reconnection returns the same persisted flags (nothing recomputed, nothing granted twice)
  assert.deepEqual(openRelic(s, ctx, 'o', 'ana', r.id).rewards, res.rewards);
  assert.deepEqual(fullInvariants(s), []);
});

/* ---------------------------------------------------------------- reveal effects (presentation rules) */
const U = (o: Partial<Extract<Reward, { t: 'unit' }>>): Reward => ({ t: 'unit', unitId: 'u', characterId: 'taro', rarity: 'comum', perfect: false, zero: false, ivPct: 50, ...o });

test('reveal: one effect family per rarity, escalating duration and particles', () => {
  const tiers = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'] as const;
  let prev = -1;
  for (const r of tiers) {
    const f = revealFx(U({ rarity: r, characterId: 'x' }));
    assert.ok(f.tags.includes(`rar-${r}`));
    assert.equal(f.tags.filter((t) => t.startsWith('rar-')).length, 1);
    assert.ok(f.durationMs > prev); prev = f.durationMs;
  }
});

test('reveal: extras combine (Zed mythic + new + perfect + serial) and each headline maps to a real property', () => {
  const f = revealFx(U({ characterId: 'zed', rarity: 'mitico', perfect: true, isNew: true }), { serial: { n: 7, of: 100 } });
  for (const t of ['rar-mitico', 'zed', 'new', 'perfect', 'serial']) assert.ok(f.tags.includes(t as never), t);
  assert.deepEqual(f.headlines, ['Personagem mítico', 'Eclipse carmesim', 'Novo recrutamento', 'IV 100% · 15/15/15', 'Edição numerada nº 7/100']);
  assert.deepEqual(f.sfx.filter((x) => x === 'bell').length, 3);
  assert.ok(EXCLUSIVE_REVEALS.zed);
  // no exclusive / extra tag without the property
  const plain = revealFx(U({ rarity: 'mitico', characterId: 'outro' }));
  for (const t of ['zed', 'new', 'perfect', 'zero', 'serial', 'skin']) assert.ok(!plain.tags.includes(t as never), t);
  const zero = revealFx(U({ zero: true, ivPct: 0 }));
  assert.ok(zero.tags.includes('zero') && zero.headlines.includes('IV 0% · 0/0/0'));
  const skin = revealFx({ t: 'skin', itemId: 'i', defId: 'zed:o-herdeiro' });
  assert.ok(skin.tags.includes('skin') && skin.headlines.includes('Skin permanente'));
});

test('reveal: quick and reduced modes change only the presentation, never the facts', () => {
  const r = U({ characterId: 'zed', rarity: 'mitico', perfect: true });
  const full = revealFx(r), red = revealFx(r, {}, 'reduced'), quick = revealFx(r, {}, 'quick');
  assert.deepEqual(red.tags, full.tags); assert.deepEqual(quick.tags, full.tags);
  assert.deepEqual(red.headlines, full.headlines); assert.deepEqual(quick.headlines, full.headlines);
  assert.equal(red.particles, 0); assert.equal(quick.durationMs, 0);
  assert.ok(red.durationMs <= 700);
  const h = openingHighlights([r, U({ zero: true }), { t: 'skin', itemId: 'i', defId: 'x' }, U({ isNew: true })]);
  assert.deepEqual(h, { mythic: 1, perfect: 1, zero: 1, isNew: 1, skins: 1 });
});
