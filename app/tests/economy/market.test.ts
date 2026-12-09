import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, balance, fullInvariants } from '../../src/economy/ledger.ts';
import { registerPlayer, labGrant, craftUnitFromFragments, setProtected, discardUnit, type Ctx } from '../../src/economy/inventory.ts';
import { createListing, cancelListing, buyNow, createAuction, placeBid, cancelAuction, settleAuction, placeOrder, cancelOrder, fillOrder, bestOrderFor, openTrade, setTradeOffer, confirmTrade, cancelTrade, referencePrice, bucketOf, feeOf } from '../../src/economy/market.ts';
import { ECON_CONFIG } from '../../src/economy/tables.ts';
import { DEMO_CATALOG } from '../../src/economy/catalog.ts';
import type { EconError, EconState } from '../../src/economy/types.ts';

const ctx: Ctx = { cfg: ECON_CONFIG, cat: DEMO_CATALOG };
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as EconError).code; } return 'OK'; };
const H = 3600_000;
function fresh() {
  const s = createState({ seed: 5, env: 'dev', configVersion: ECON_CONFIG.version, now: 1_000_000 });
  registerPlayer(s, 'ana', 'Ana'); registerPlayer(s, 'beto', 'Beto'); registerPlayer(s, 'caio', 'Caio');
  registerPlayer(s, 'alt1', 'Alt 1', 'human', 'grupo-x'); registerPlayer(s, 'alt2', 'Alt 2', 'human', 'grupo-x');
  for (const p of ['ana', 'beto', 'caio', 'alt1', 'alt2']) labGrant(s, `cr-${p}`, p, 'credits', 5000);
  return s;
}
let k = 0;
const unit = (s: EconState, who: string, ch = 'kenshi') => { labGrant(s, `f${++k}`, who, `charFrag:${ch}`, ECON_CONFIG.fragmentsToUnit[ctx.cat.characters.find((c) => c.id === ch)!.rarity]); return (craftUnitFromFragments(s, ctx, `cu${k}`, who, ch) as { unitId: string }).unitId; };
const total = (s: EconState) => Object.values(s.balances).reduce((a, b) => a + (b.credits ?? 0), 0);

test('buy now: credits move with fee burned; item transfers; history recorded; no self-buy', () => {
  const s = fresh(); const u = unit(s, 'ana');
  const l = createListing(s, ctx, 'l', 'ana', { type: 'unit', id: u }, 1000);
  assert.ok(s.units[u].locks.includes('listing'));
  assert.equal(code(() => buyNow(s, ctx, 'self', 'ana', l.id, 1000)), 'SELF_TRADE');
  assert.equal(code(() => buyNow(s, ctx, 'swap', 'beto', l.id, 900)), 'VERSION_MISMATCH');
  const sale = buyNow(s, ctx, 'b', 'beto', l.id, 1000);
  const fee = feeOf(ctx, 'listing', 1000);
  assert.equal(sale.fee, fee); assert.equal(balance(s, 'ana', 'credits'), 5000 + 1000 - fee); assert.equal(balance(s, 'beto', 'credits'), 4000);
  assert.equal(s.units[u].owner, 'beto'); assert.equal(s.units[u].locks.length, 0);
  assert.equal(code(() => buyNow(s, ctx, 'b2', 'caio', l.id, 1000)), 'NOT_FOUND');
  assert.equal(total(s), 0); assert.deepEqual(fullInvariants(s), []);
});

test('listing: locked, protected or already-listed units cannot be listed, discarded or traded; cancel unlocks', () => {
  const s = fresh(); const u = unit(s, 'ana');
  setProtected(s, 'p', 'ana', u, true);
  assert.equal(code(() => createListing(s, ctx, 'l0', 'ana', { type: 'unit', id: u }, 10)), 'PROTECTED');
  setProtected(s, 'p2', 'ana', u, false);
  const l = createListing(s, ctx, 'l', 'ana', { type: 'unit', id: u }, 10);
  assert.equal(code(() => createListing(s, ctx, 'l2', 'ana', { type: 'unit', id: u }, 10)), 'LOCKED');
  assert.equal(code(() => discardUnit(s, ctx, 'd', 'ana', u, 'credits')), 'LOCKED');
  s.units[u].locks.push('match');
  assert.equal(code(() => cancelListing(s, 'c-other', 'beto', l.id)), 'NOT_OWNER');
  cancelListing(s, 'c', 'ana', l.id);
  assert.deepEqual(s.units[u].locks, ['match']);
  assert.equal(code(() => createListing(s, ctx, 'l3', 'ana', { type: 'unit', id: u }, 10)), 'LOCKED');
});

test('auction: reservation, min increment, outbid release, no bids above balance, anti-shill, settlement', () => {
  const s = fresh(); const u = unit(s, 'ana');
  const a = createAuction(s, ctx, 'a', 'ana', { type: 'unit', id: u }, 100, 10, s.now, s.now + 24 * H);
  assert.equal(code(() => placeBid(s, ctx, 'b0', 'ana', a.id, 200)), 'SELF_TRADE');
  assert.equal(code(() => placeBid(s, ctx, 'b1', 'beto', a.id, 99)), 'BID_TOO_LOW');
  placeBid(s, ctx, 'b2', 'beto', a.id, 100);
  assert.equal(balance(s, 'beto', 'credits'), 4900);
  assert.equal(code(() => placeBid(s, ctx, 'b3', 'caio', a.id, 105)), 'BID_TOO_LOW');
  assert.equal(code(() => placeBid(s, ctx, 'b4', 'caio', a.id, 6000)), 'INSUFFICIENT_FUNDS');
  placeBid(s, ctx, 'b5', 'caio', a.id, 200);
  assert.equal(balance(s, 'beto', 'credits'), 5000); assert.equal(balance(s, 'caio', 'credits'), 4800);
  assert.equal(code(() => cancelAuction(s, 'c', 'ana', a.id)), 'HAS_BIDS');
  assert.equal(code(() => settleAuction(s, ctx, 's0', a.id)), 'AUCTION_OPEN');
  s.now = a.endsAt - 1000; placeBid(s, ctx, 'b6', 'beto', a.id, 300);           // late bid extends end (anti-sniping)
  assert.ok(s.auctions[a.id].endsAt > a.endsAt);
  s.now = s.auctions[a.id].endsAt + 1;
  assert.equal(code(() => placeBid(s, ctx, 'b7', 'caio', a.id, 400)), 'AUCTION_CLOSED');
  const r = settleAuction(s, ctx, 's1', a.id) as { sale: { price: number; fee: number } };
  assert.equal(s.units[u].owner, 'beto'); assert.equal(r.sale.price, 300);
  assert.equal(balance(s, 'ana', 'credits'), 5000 + 300 - r.sale.fee);
  assert.deepEqual(settleAuction(s, ctx, 's1', a.id), r);                       // idempotent
  assert.equal(total(s), 0); assert.deepEqual(fullInvariants(s), []);
});

test('auction: anti-snipe extends 2 min per late bid, capped at scheduled end + 10 min (V5 §3)', () => {
  const s = fresh(); const u = unit(s, 'ana');
  const a = createAuction(s, ctx, 'a', 'ana', { type: 'unit', id: u }, 10, 1, s.now, s.now + H);
  const end0 = a.endsAt; let price = 10; let k = 0;
  for (let i = 0; i < 20; i++) {
    s.now = s.auctions[a.id].endsAt - 1000;
    if (s.now >= s.auctions[a.id].endsAt) break;
    price = Math.ceil(price * 1.06) + 1;
    placeBid(s, ctx, `x${k++}`, i % 2 ? 'beto' : 'caio', a.id, price);
  }
  assert.equal(s.auctions[a.id].endsAt, end0 + 10 * 60_000);
  s.now = end0 + 10 * 60_000 - 1; placeBid(s, ctx, 'last', 'beto', a.id, price * 2);
  assert.equal(s.auctions[a.id].endsAt, end0 + 10 * 60_000, 'teto mantido');
});

test('auction: related accounts cannot bid on each other (shill bidding)', () => {
  const s = fresh(); const u = unit(s, 'alt1');
  const a = createAuction(s, ctx, 'a', 'alt1', { type: 'unit', id: u }, 100, 10, s.now, s.now + H);
  assert.equal(code(() => placeBid(s, ctx, 'b', 'alt2', a.id, 100)), 'RELATED_ACCOUNT');
});

test('auction without bids: unsold, unlocked; seller cancel before bids', () => {
  const s = fresh(); const u = unit(s, 'ana'), u2 = unit(s, 'ana');
  const a = createAuction(s, ctx, 'a', 'ana', { type: 'unit', id: u }, 100, 10, s.now, s.now + H);
  s.now += 2 * H; assert.deepEqual(settleAuction(s, ctx, 's', a.id), { status: 'unsold' }); assert.equal(s.units[u].locks.length, 0);
  const b = createAuction(s, ctx, 'b', 'ana', { type: 'unit', id: u2 }, 100, 10, s.now, s.now + H);
  cancelAuction(s, 'c', 'ana', b.id); assert.equal(s.units[u2].locks.length, 0);
});

test('buy orders: credits reserved; deterministic priority; criteria enforced; cancel releases', () => {
  const s = fresh();
  const o1 = placeOrder(s, 'o1', 'beto', { characterId: 'kenshi' }, 300);
  s.now += 1;
  const o2 = placeOrder(s, 'o2', 'caio', { characterId: 'kenshi' }, 300);           // same price, later
  const o3 = placeOrder(s, 'o3', 'caio', { characterId: 'kenshi', minIvPct: 100 }, 900); // only a perfect unit matches
  assert.equal(balance(s, 'beto', 'credits'), 4700);
  const u = unit(s, 'ana');
  assert.equal(bestOrderFor(s, ctx, s.units[u], 'ana')!.id, o1.id);
  assert.equal(code(() => fillOrder(s, ctx, 'fx', 'ana', u, o3.id)), 'ORDER_MISMATCH');
  const sale = fillOrder(s, ctx, 'f', 'ana', u);
  assert.equal(s.units[u].owner, 'beto'); assert.equal(sale.price, 300);
  assert.equal(balance(s, 'ana', 'credits'), 5000 + 300 - sale.fee);
  cancelOrder(s, 'c', 'caio', o2.id); cancelOrder(s, 'c3', 'caio', o3.id);
  assert.equal(balance(s, 'caio', 'credits'), 5000);
  assert.equal(code(() => cancelOrder(s, 'c2', 'beto', o1.id)), 'NOT_FOUND');
  assert.equal(code(() => placeOrder(s, 'o4', 'beto', { characterId: 'kenshi' }, 99999)), 'INSUFFICIENT_FUNDS');
  assert.equal(total(s), 0); assert.deepEqual(fullInvariants(s), []);
});

test('direct trade: no credits, both confirm same version, modification resets, last-second swap refused, atomic', () => {
  const s = fresh(); const ua = unit(s, 'ana'), ub = unit(s, 'beto', 'brutus'), ub2 = unit(s, 'beto', 'mao-leve');
  const t = openTrade(s, 't', 'ana', 'beto');
  let v = setTradeOffer(s, 'oa', 'ana', t.id, { units: [ua], cosmetics: [] }).version;
  v = setTradeOffer(s, 'ob', 'beto', t.id, { units: [ub], cosmetics: [] }).version;
  confirmTrade(s, 'ca', 'ana', t.id, v);
  assert.ok(s.units[ua].locks.includes('trade'));
  const v2 = setTradeOffer(s, 'ob2', 'beto', t.id, { units: [ub2], cosmetics: [] }).version;   // swap after A confirmed
  assert.deepEqual(s.trades[t.id].confirmed, { a: null, b: null });
  assert.equal(s.units[ua].locks.length, 0);
  assert.equal(code(() => confirmTrade(s, 'cb-old', 'beto', t.id, v)), 'VERSION_MISMATCH');
  confirmTrade(s, 'cb', 'beto', t.id, v2);
  assert.equal(s.units[ub2].owner, 'beto');                                              // still pending A
  const credits = JSON.stringify([balance(s, 'ana', 'credits'), balance(s, 'beto', 'credits')]);
  confirmTrade(s, 'ca2', 'ana', t.id, v2);
  assert.equal(s.units[ua].owner, 'beto'); assert.equal(s.units[ub2].owner, 'ana'); assert.equal(s.units[ub].owner, 'beto');
  assert.equal(JSON.stringify([balance(s, 'ana', 'credits'), balance(s, 'beto', 'credits')]), credits);
  assert.deepEqual(fullInvariants(s), []);
});

test('trade: items listed elsewhere cannot be offered; cancel releases locks', () => {
  const s = fresh(); const ua = unit(s, 'ana');
  createListing(s, ctx, 'l', 'ana', { type: 'unit', id: ua }, 10);
  const t = openTrade(s, 't', 'ana', 'beto');
  assert.equal(code(() => setTradeOffer(s, 'o', 'ana', t.id, { units: [ua], cosmetics: [] })), 'LOCKED');
  const ub = unit(s, 'beto');
  const v = setTradeOffer(s, 'o2', 'beto', t.id, { units: [ub], cosmetics: [] }).version;
  confirmTrade(s, 'c', 'beto', t.id, v); assert.ok(s.units[ub].locks.includes('trade'));
  cancelTrade(s, 'x', 'ana', t.id); assert.equal(s.units[ub].locks.length, 0);
});

test('concurrency: two buyers racing for one listing ⇒ exactly one succeeds; double-spend across channels impossible', () => {
  const s = fresh(); const u = unit(s, 'ana');
  const l = createListing(s, ctx, 'l', 'ana', { type: 'unit', id: u }, 100);
  const r = [code(() => buyNow(s, ctx, 'b1', 'beto', l.id, 100)), code(() => buyNow(s, ctx, 'b2', 'caio', l.id, 100))];
  assert.deepEqual(r, ['OK', 'NOT_FOUND']);
  // credits reserved in an order cannot also pay a bid
  const s2 = fresh(); placeOrder(s2, 'o', 'beto', { characterId: 'kenshi' }, 5000);
  const u2 = unit(s2, 'ana'); const a = createAuction(s2, ctx, 'a', 'ana', { type: 'unit', id: u2 }, 10, 1, s2.now, s2.now + H);
  assert.equal(code(() => placeBid(s2, ctx, 'b', 'beto', a.id, 10)), 'INSUFFICIENT_FUNDS');
});

test('reference price: "sem dados confiáveis" under minimum sample; buckets separate IV bands; anomalies excluded', () => {
  const s = fresh();
  const units = Array.from({ length: 8 }, () => unit(s, 'ana'));
  for (const id of units) { s.units[id].iv = { forca: 5, impacto: 5, tecnica: 5 }; s.units[id].finishId = 'original'; }
  s.units[units[7]].iv = { forca: 15, impacto: 15, tecnica: 15 };
  const prices = [100, 110, 95, 105, 102, 98, 2500];
  const bucket = bucketOf(s, ctx, { type: 'unit', id: units[0] });
  for (let i = 0; i < 7; i++) {
    const l = createListing(s, ctx, `l${i}`, 'ana', { type: 'unit', id: units[i] }, prices[i]);
    if (i === 3) assert.equal(referencePrice(s, ctx, bucket).reliable, false);
    buyNow(s, ctx, `b${i}`, i % 2 ? 'beto' : 'caio', l.id, prices[i]);
  }
  const ref = referencePrice(s, ctx, bucket);
  assert.equal(ref.reliable, true); assert.ok(ref.median! < 120, `median ${ref.median}`); assert.ok(ref.excluded >= 1);
  assert.notEqual(bucketOf(s, ctx, { type: 'unit', id: units[7] }), bucket);
  assert.equal(referencePrice(s, ctx, bucketOf(s, ctx, { type: 'unit', id: units[7] })).reliable, false);
});

test('wash trading between two accounts is flagged and excluded', () => {
  const s = fresh(); const u = unit(s, 'ana');
  let l = createListing(s, ctx, 'l1', 'ana', { type: 'unit', id: u }, 100); buyNow(s, ctx, 'b1', 'beto', l.id, 100);
  l = createListing(s, ctx, 'l2', 'beto', { type: 'unit', id: u }, 900); const sale = buyNow(s, ctx, 'b2', 'ana', l.id, 900);
  assert.ok(sale.suspicious);
});

test('buy orders: malformed criteria are refused instead of matching anything (audit B4)', () => {
  const s = fresh();
  for (const c of [{ characterId: 'kenshi', minIvPct: 101 }, { characterId: 'kenshi', minForca: 16 }, { characterId: 'kenshi', minTecnica: -1 }, { rarity: 'lendaria' }, { characterId: 'kenshi', minLevel: 1.5 }, { characterId: 'kenshi', minImpacto: Number.NaN }])
    assert.equal(code(() => placeOrder(s, `bad-${JSON.stringify(c)}`, 'beto', c as never, 100)), 'BAD_INPUT');
  assert.equal(balance(s, 'beto', 'credits'), 5000);
  assert.equal(code(() => createListing(s, ctx, 'huge', 'ana', { type: 'unit', id: unit(s, 'ana') }, 2 ** 60)), 'BAD_AMOUNT');
});
