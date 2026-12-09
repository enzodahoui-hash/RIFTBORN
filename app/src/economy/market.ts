/**
 * AUTHORITATIVE MARKET: buy-now listings, auctions, buy orders, direct trades, sales history and reference prices.
 * Prices are set by players. Reference prices are computed from REAL recorded sales only (never fabricated) and are
 * informative, never imposed. All commands are idempotent + atomic (see ledger.op).
 */
import type { Auction, BuyOrder, CompRarity, CosmeticItem, EconState, ItemRef, Listing, OrderCriteria, PlayerId, Sale, Trade, TradeOffer, Unit } from './types.ts';
import { EconError } from './types.ts';
import { BURN, ESCROW, hold, newId, op, P, related, releaseHold, requirePlayer, settleHold, transfer } from './ledger.ts';
import { ivPct, isPerfect } from './generate.ts';
import type { Ctx } from './inventory.ts';

const fp = (...a: unknown[]) => JSON.stringify(a);
const ev = (s: EconState, kind: string, text: string, from?: string, to?: string, ref?: string) => ({ at: s.now, kind, text, from, to, ref });

export function feeOf(ctx: Ctx, channel: 'listing' | 'auction' | 'order', price: number) {
  const rate = ctx.cfg.fees[channel];
  return rate <= 0 ? 0 : Math.min(price, Math.max(ctx.cfg.fees.minFee, Math.floor(price * rate)));
}

/* ------------------------------------------------------------------ items */
function getItem(s: EconState, ref: ItemRef): Unit | CosmeticItem {
  const it = ref.type === 'unit' ? s.units[ref.id] : s.cosmetics[ref.id];
  if (!it || it.destroyed) throw new EconError('NOT_FOUND', 'item');
  return it;
}
/** Eligibility to leave the owner's inventory (list, auction, order fill, trade). */
/**
 * Market rules pending a user decision (V3 addendum): mythic resale stays configurable and DISABLED until approved.
 * Applies to listings, auctions, order fills and trades (every path goes through assertTransferable).
 */
export const MARKET_RULES = { mythicTradable: false };
export function assertTransferable(s: EconState, ref: ItemRef, owner: PlayerId, ignoreLock?: string) {
  const it = getItem(s, ref);
  if (it.owner !== owner) throw new EconError('NOT_OWNER');
  if (ref.type === 'unit' && (it as Unit).rarity === 'mitico' && !MARKET_RULES.mythicTradable) throw new EconError('MYTHIC_RESTRICTED', 'revenda de míticos desativada até decisão');
  const locks = it.locks.filter((l) => l !== ignoreLock);
  if (locks.includes('protected')) throw new EconError('PROTECTED', 'unidade protegida');
  if (locks.length) throw new EconError('LOCKED', locks.join(','));
  if (ref.type === 'cosmetic') {
    const c = it as CosmeticItem;
    if (c.provenance === 'premium') throw new EconError('PREMIUM_TAINT', 'cosmético de origem premium não é transferível (regras de monetização pendentes)');
    if (c.equippedOn) throw new EconError('EQUIPPED', 'desequipe antes');
  }
  return it;
}
function lock(it: Unit | CosmeticItem, l: Unit['locks'][number]) { if (!it.locks.includes(l)) it.locks.push(l); }
function unlock(it: Unit | CosmeticItem, l: Unit['locks'][number]) { it.locks = it.locks.filter((x) => x !== l); }

/** Moves ownership. Normal skins equipped on a unit stay with the old owner; bound editions travel with the unit. */
function moveItem(s: EconState, ref: ItemRef, from: PlayerId, to: PlayerId, why: string, refId: string) {
  const it = getItem(s, ref);
  if (it.owner !== from) throw new EconError('NOT_OWNER');
  if (ref.type === 'unit') {
    const u = it as Unit;
    if (u.equippedSkin) { const sk = s.cosmetics[u.equippedSkin]; if (sk) sk.equippedOn = undefined; u.equippedSkin = undefined; }
    u.owners[u.owners.length - 1].to = s.now; u.owners.push({ player: to, from: s.now });
  }
  it.owner = to;
  it.history.push(ev(s, 'transferencia', why, from, to, refId));
}

/* ------------------------------------------------------------------ reference buckets */
export function ivBand(ctx: Ctx, pct: number, perfect: boolean): string {
  if (perfect) return 'perfeito';
  const b = ctx.cfg.reference.ivBands; let lo = b[0];
  for (const x of b) if (pct >= x) lo = x;
  const hi = b[b.indexOf(lo) + 1] ?? 100;
  return `${lo}-${hi}`;
}
/** Never mixes low-IV and perfect units: bucket = character + IV band + training band + edition + finish. */
export function bucketOf(s: EconState, ctx: Ctx, ref: ItemRef): string {
  const it = getItem(s, ref);
  if (ref.type === 'cosmetic') { const c = it as CosmeticItem; return `cos|${c.kind}|${c.defId}`; }
  const u = it as Unit;
  return `u|${u.characterId}|iv:${ivBand(ctx, ivPct(u.iv), isPerfect(u.iv))}|tr:${u.training > 0 ? 'treinada' : 'base'}|ed:${u.bound?.editionId ?? '-'}|fin:${u.finishId}`;
}
const median = (a: number[]) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

function recordSale(s: EconState, ctx: Ctx, channel: Sale['channel'], ref: ItemRef, seller: PlayerId, buyer: PlayerId, price: number, fee: number) {
  const bucket = bucketOf(s, ctx, ref);
  let suspicious: string | undefined;
  if (related(s, seller, buyer)) suspicious = 'contas relacionadas';
  const recentSame = s.sales.find((x) => x.item.id === ref.id && x.seller === buyer && x.buyer === seller && s.now - x.at < 24 * 3600_000);
  if (!suspicious && recentSame) suspicious = 'vai-e-volta entre as mesmas contas (wash trading)';
  if (!suspicious) {
    const prior = s.sales.filter((x) => x.bucket === bucket && !x.suspicious).map((x) => x.price);
    if (prior.length >= ctx.cfg.reference.minSamples) {
      const m = median(prior), mad = median(prior.map((p) => Math.abs(p - m))) || Math.max(1, m * 0.05);
      if (Math.abs(price - m) > ctx.cfg.reference.madK * mad) suspicious = 'preço anômalo vs. mediana do grupo';
    }
  }
  const sale: Sale = { id: newId(s, 'sale'), at: s.now, channel, item: ref, seller, buyer, price, fee, bucket, suspicious };
  s.sales.push(sale);
  return sale;
}

/** Pays `price` from buyer (or escrow) to seller minus fee; fee is destroyed (credit sink). */
function payFromAccount(s: EconState, opKey: string, fromAcct: string, seller: PlayerId, price: number, fee: number, memo: string) {
  transfer(s, opKey, memo, 'credits', fromAcct, P(seller), price - fee);
  transfer(s, opKey, `taxa ${memo}`, 'credits', fromAcct, BURN, fee);
}

/* ------------------------------------------------------------------ buy now */
export function createListing(s: EconState, ctx: Ctx, opKey: string, seller: PlayerId, item: ItemRef, price: number): Listing {
  return op(s, opKey, fp('list', seller, item, price), 'market.list', seller, (d) => {
    requirePlayer(d, seller);
    if (!Number.isSafeInteger(price) || price <= 0 || price > 1e9) throw new EconError('BAD_AMOUNT');
    const it = assertTransferable(d, item, seller);
    lock(it, 'listing');
    const l: Listing = { id: newId(d, 'lst'), seller, item, price, createdAt: d.now, status: 'open' };
    d.listings[l.id] = l;
    return l;
  });
}
export function cancelListing(s: EconState, opKey: string, seller: PlayerId, listingId: string) {
  return op(s, opKey, fp('unlist', seller, listingId), 'market.unlist', seller, (d) => {
    const l = d.listings[listingId];
    if (!l || l.status !== 'open') throw new EconError('NOT_FOUND', 'anúncio');
    if (l.seller !== seller) throw new EconError('NOT_OWNER');
    l.status = 'cancelled'; unlock(getItem(d, l.item), 'listing');
    return l;
  });
}
/** `expectedPrice` guards against a price swap between view and click. */
export function buyNow(s: EconState, ctx: Ctx, opKey: string, buyer: PlayerId, listingId: string, expectedPrice: number) {
  return op(s, opKey, fp('buy', buyer, listingId, expectedPrice), 'market.buy', buyer, (d) => {
    requirePlayer(d, buyer);
    const l = d.listings[listingId];
    if (!l || l.status !== 'open') throw new EconError('NOT_FOUND', 'anúncio indisponível');
    if (l.price !== expectedPrice) throw new EconError('VERSION_MISMATCH', 'preço mudou');
    if (related(d, buyer, l.seller)) throw new EconError(buyer === l.seller ? 'SELF_TRADE' : 'RELATED_ACCOUNT');
    const fee = feeOf(ctx, 'listing', l.price);
    payFromAccount(d, opKey, P(buyer), l.seller, l.price, fee, `compra ${l.id}`);
    unlock(getItem(d, l.item), 'listing');
    moveItem(d, l.item, l.seller, buyer, `Comprada por ${l.price} créditos`, l.id);
    l.status = 'sold'; l.buyer = buyer;
    return recordSale(d, ctx, 'listing', l.item, l.seller, buyer, l.price, fee);
  });
}

/* ------------------------------------------------------------------ auctions */
export function createAuction(s: EconState, ctx: Ctx, opKey: string, seller: PlayerId, item: ItemRef, startPrice: number, minIncrement: number, startsAt: number, endsAt: number): Auction {
  return op(s, opKey, fp('auction', seller, item, startPrice, minIncrement, startsAt, endsAt), 'auction.create', seller, (d) => {
    requirePlayer(d, seller);
    if (!Number.isSafeInteger(startPrice) || startPrice <= 0 || !Number.isSafeInteger(minIncrement) || minIncrement <= 0) throw new EconError('BAD_AMOUNT');
    if (endsAt <= startsAt || endsAt <= d.now || endsAt - startsAt > ctx.cfg.auction.maxDurationMs) throw new EconError('BAD_INPUT', 'datas');
    const it = assertTransferable(d, item, seller);
    lock(it, 'auction');
    const a: Auction = { id: newId(d, 'auc'), seller, item, startPrice, minIncrement, startsAt, endsAt, scheduledEnd: endsAt, bids: [], status: 'open', createdAt: d.now };
    d.auctions[a.id] = a;
    return a;
  });
}
export const leading = (a: Auction) => a.bids.find((b) => b.status === 'leading');
export function minNextBid(ctx: Ctx, a: Auction) {
  const top = leading(a);
  if (!top) return a.startPrice;
  return top.amount + Math.max(a.minIncrement, Math.ceil(top.amount * ctx.cfg.auction.minIncrementPct));
}
export function placeBid(s: EconState, ctx: Ctx, opKey: string, bidder: PlayerId, auctionId: string, amount: number) {
  return op(s, opKey, fp('bid', bidder, auctionId, amount), 'auction.bid', bidder, (d) => {
    requirePlayer(d, bidder);
    const a = d.auctions[auctionId];
    if (!a) throw new EconError('NOT_FOUND');
    if (a.status !== 'open' || d.now < a.startsAt || d.now >= a.endsAt) throw new EconError('AUCTION_CLOSED');
    if (related(d, bidder, a.seller)) throw new EconError(bidder === a.seller ? 'SELF_TRADE' : 'RELATED_ACCOUNT', 'lance do vendedor ou conta relacionada (shill bidding)');
    if (!Number.isSafeInteger(amount) || amount < minNextBid(ctx, a)) throw new EconError('BID_TOO_LOW', `mínimo ${minNextBid(ctx, a)}`);
    const prev = leading(a);
    if (prev && related(d, prev.bidder, bidder) && prev.bidder !== bidder) throw new EconError('RELATED_ACCOUNT', 'contas relacionadas inflando lance');
    const holdId = hold(d, opKey, bidder, 'credits', amount, `lance ${a.id}`);   // no bid above available balance
    if (prev) { releaseHold(d, opKey, prev.holdId); prev.status = 'outbid'; }
    a.bids.push({ bidder, amount, at: d.now, holdId, status: 'leading' });
    // anti-sniping (V5 §3): a bid in the last 2 min extends to now + 2 min, never beyond scheduled end + 10 min
    if (a.endsAt - d.now < ctx.cfg.auction.antiSnipeMs) {
      const cap = (a.scheduledEnd ?? a.endsAt) + ctx.cfg.auction.maxExtensionMs;
      a.scheduledEnd ??= a.endsAt;
      a.endsAt = Math.max(a.endsAt, Math.min(d.now + ctx.cfg.auction.antiSnipeMs, cap));
    }
    return { amount, endsAt: a.endsAt };
  });
}
export function cancelAuction(s: EconState, opKey: string, seller: PlayerId, auctionId: string) {
  return op(s, opKey, fp('auctionCancel', seller, auctionId), 'auction.cancel', seller, (d) => {
    const a = d.auctions[auctionId];
    if (!a || a.status !== 'open') throw new EconError('NOT_FOUND');
    if (a.seller !== seller) throw new EconError('NOT_OWNER');
    if (a.bids.length) throw new EconError('HAS_BIDS', 'leilão com lances não pode ser cancelado pelo vendedor');
    a.status = 'cancelled'; unlock(getItem(d, a.item), 'auction');
    return a.status;
  });
}
/** Automatic settlement after the end; anyone (scheduler) may trigger it, idempotently. */
export function settleAuction(s: EconState, ctx: Ctx, opKey: string, auctionId: string) {
  return op(s, opKey, fp('settle', auctionId), 'auction.settle', 'scheduler', (d) => {
    const a = d.auctions[auctionId];
    if (!a) throw new EconError('NOT_FOUND');
    if (a.status !== 'open') return { status: a.status };
    if (d.now < a.endsAt) throw new EconError('AUCTION_OPEN');
    const it = getItem(d, a.item); unlock(it, 'auction');
    const top = leading(a);
    if (!top) { a.status = 'unsold'; return { status: a.status }; }
    const fee = feeOf(ctx, 'auction', top.amount);
    settleHold(d, opKey, top.holdId, [{ account: P(a.seller), amount: top.amount - fee }, { account: BURN, amount: fee }], `leilão ${a.id}`);
    moveItem(d, a.item, a.seller, top.bidder, `Arrematada em leilão por ${top.amount}`, a.id);
    top.status = 'won'; a.status = 'settled';
    const sale = recordSale(d, ctx, 'auction', a.item, a.seller, top.bidder, top.amount, fee);
    return { status: a.status, sale };
  });
}

/* ------------------------------------------------------------------ buy orders */
export function matchesCriteria(ctx: Ctx, u: Unit, c: OrderCriteria): boolean {
  const def = ctx.cat.characters.find((x) => x.id === u.characterId);
  if (c.characterId && u.characterId !== c.characterId) return false;
  if (c.rarity && def?.rarity !== (c.rarity as CompRarity)) return false;
  if (c.minIvPct != null && ivPct(u.iv) < c.minIvPct) return false;
  if (c.minForca != null && u.iv.forca < c.minForca) return false;
  if (c.minImpacto != null && u.iv.impacto < c.minImpacto) return false;
  if (c.minTecnica != null && u.iv.tecnica < c.minTecnica) return false;
  if (c.minLevel != null && u.level < c.minLevel) return false;
  if (c.finishId && u.finishId !== c.finishId) return false;
  if (c.editionId && u.bound?.editionId !== c.editionId) return false;
  return true;
}
/** Audit B4: malformed criteria would make comparisons false and match anything. */
const RARITIES = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
function assertCriteria(c: OrderCriteria): void {
  const intIn = (v: unknown, lo: number, hi: number) => v == null || (Number.isSafeInteger(v) && (v as number) >= lo && (v as number) <= hi);
  const pctOk = c.minIvPct == null || (Number.isFinite(c.minIvPct) && c.minIvPct >= 0 && c.minIvPct <= 100);
  const ok = pctOk && intIn(c.minForca, 0, 15) && intIn(c.minImpacto, 0, 15) && intIn(c.minTecnica, 0, 15) && intIn(c.minLevel, 0, 1000)
    && (c.rarity == null || RARITIES.includes(c.rarity as string))
    && [c.characterId, c.finishId, c.editionId].every((x) => x == null || (typeof x === 'string' && x.length > 0 && x.length <= 64));
  if (!ok) throw new EconError('BAD_INPUT', 'critérios inválidos');
}
export function placeOrder(s: EconState, opKey: string, buyer: PlayerId, criteria: OrderCriteria, maxPrice: number): BuyOrder {
  return op(s, opKey, fp('order', buyer, criteria, maxPrice), 'order.place', buyer, (d) => {
    requirePlayer(d, buyer);
    if (!criteria.characterId && !criteria.rarity) throw new EconError('BAD_INPUT', 'informe personagem ou raridade');
    assertCriteria(criteria);
    const holdId = hold(d, opKey, buyer, 'credits', maxPrice, 'ordem de compra');
    const o: BuyOrder = { id: newId(d, 'ord'), buyer, criteria, maxPrice, holdId, createdAt: d.now, status: 'open' };
    d.holds[holdId].ref = o.id;
    d.orders[o.id] = o;
    return o;
  });
}
export function cancelOrder(s: EconState, opKey: string, buyer: PlayerId, orderId: string) {
  return op(s, opKey, fp('orderCancel', buyer, orderId), 'order.cancel', buyer, (d) => {
    const o = d.orders[orderId];
    if (!o || o.status !== 'open') throw new EconError('NOT_FOUND');
    if (o.buyer !== buyer) throw new EconError('NOT_OWNER');
    releaseHold(d, opKey, o.holdId); o.status = 'cancelled';
    return o.status;
  });
}
/** Deterministic priority: highest price → earliest → lowest id. Excludes the seller's own/related orders. */
export function bestOrderFor(s: EconState, ctx: Ctx, u: Unit, seller: PlayerId): BuyOrder | undefined {
  return Object.values(s.orders)
    .filter((o) => o.status === 'open' && !related(s, o.buyer, seller) && matchesCriteria(ctx, u, o.criteria))
    .sort((a, b) => b.maxPrice - a.maxPrice || a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1))[0];
}
/** Seller fills a specific order (or the best one) with an eligible unit, at the resting order price. */
export function fillOrder(s: EconState, ctx: Ctx, opKey: string, seller: PlayerId, unitId: string, orderId?: string) {
  return op(s, opKey, fp('fill', seller, unitId, orderId ?? ''), 'order.fill', seller, (d) => {
    const ref: ItemRef = { type: 'unit', id: unitId };
    const u = assertTransferable(d, ref, seller) as Unit;
    const o = orderId ? d.orders[orderId] : bestOrderFor(d, ctx, u, seller);
    if (!o || o.status !== 'open') throw new EconError('NOT_FOUND', 'nenhuma ordem compatível');
    if (related(d, o.buyer, seller)) throw new EconError(o.buyer === seller ? 'SELF_TRADE' : 'RELATED_ACCOUNT');
    if (!matchesCriteria(ctx, u, o.criteria)) throw new EconError('ORDER_MISMATCH');
    const fee = feeOf(ctx, 'order', o.maxPrice);
    settleHold(d, opKey, o.holdId, [{ account: P(seller), amount: o.maxPrice - fee }, { account: BURN, amount: fee }], `ordem ${o.id}`);
    moveItem(d, ref, seller, o.buyer, `Vendida para ordem de compra por ${o.maxPrice}`, o.id);
    o.status = 'filled'; o.filledWith = unitId;
    return recordSale(d, ctx, 'order', ref, seller, o.buyer, o.maxPrice, fee);
  });
}

/* ------------------------------------------------------------------ direct trades (no credits) */
export function openTrade(s: EconState, opKey: string, a: PlayerId, b: PlayerId): Trade {
  return op(s, opKey, fp('tradeOpen', a, b), 'trade.open', a, (d) => {
    requirePlayer(d, a); requirePlayer(d, b);
    if (a === b) throw new EconError('SELF_TRADE');
    const t: Trade = { id: newId(d, 'trd'), a, b, offer: { a: { units: [], cosmetics: [] }, b: { units: [], cosmetics: [] } }, version: 1, confirmed: { a: null, b: null }, status: 'open', createdAt: d.now };
    d.trades[t.id] = t;
    return t;
  });
}
const sideOf = (t: Trade, p: PlayerId): 'a' | 'b' => { if (t.a === p) return 'a'; if (t.b === p) return 'b'; throw new EconError('NOT_OWNER'); };
const refs = (o: TradeOffer): ItemRef[] => [...o.units.map((id) => ({ type: 'unit' as const, id })), ...o.cosmetics.map((id) => ({ type: 'cosmetic' as const, id }))];
function releaseTradeLocks(d: EconState, t: Trade) { for (const side of ['a', 'b'] as const) for (const r of refs(t.offer[side])) { const it = d.units[r.id] ?? d.cosmetics[r.id]; if (it) unlock(it, 'trade'); } }

/** Any modification bumps the version and RESETS both confirmations (anti last-second swap). */
export function setTradeOffer(s: EconState, opKey: string, player: PlayerId, tradeId: string, offer: TradeOffer) {
  return op(s, opKey, fp('tradeOffer', player, tradeId, offer), 'trade.offer', player, (d) => {
    const t = d.trades[tradeId];
    if (!t || t.status !== 'open') throw new EconError('NOT_FOUND');
    const side = sideOf(t, player);
    const clean: TradeOffer = { units: [...new Set(offer.units)], cosmetics: [...new Set(offer.cosmetics)] };
    if (clean.units.length + clean.cosmetics.length > 20) throw new EconError('BAD_INPUT', 'máx. 20 itens');
    releaseTradeLocks(d, t);
    for (const r of refs(clean)) assertTransferable(d, r, player);
    t.offer[side] = clean; t.version += 1; t.confirmed = { a: null, b: null };
    return { version: t.version };
  });
}
/** Confirm a SPECIFIC version. Items lock on confirm; when both confirm the same version the swap executes atomically. */
export function confirmTrade(s: EconState, opKey: string, player: PlayerId, tradeId: string, version: number) {
  return op(s, opKey, fp('tradeConfirm', player, tradeId, version), 'trade.confirm', player, (d) => {
    const t = d.trades[tradeId];
    if (!t || t.status !== 'open') throw new EconError('NOT_FOUND');
    const side = sideOf(t, player);
    if (version !== t.version) throw new EconError('VERSION_MISMATCH', 'a oferta mudou: revise antes de confirmar');
    for (const r of refs(t.offer[side])) { const it = assertTransferable(d, r, player, 'trade'); lock(it, 'trade'); }
    t.confirmed[side] = version;
    if (t.confirmed.a === t.version && t.confirmed.b === t.version) {
      if (!refs(t.offer.a).length && !refs(t.offer.b).length) throw new EconError('BAD_INPUT', 'troca vazia');
      releaseTradeLocks(d, t);
      for (const r of refs(t.offer.a)) assertTransferable(d, r, t.a);
      for (const r of refs(t.offer.b)) assertTransferable(d, r, t.b);
      for (const r of refs(t.offer.a)) moveItem(d, r, t.a, t.b, 'Troca direta', t.id);
      for (const r of refs(t.offer.b)) moveItem(d, r, t.b, t.a, 'Troca direta', t.id);
      t.status = 'done';
    }
    return { status: t.status, version: t.version };
  });
}
export function cancelTrade(s: EconState, opKey: string, player: PlayerId, tradeId: string) {
  return op(s, opKey, fp('tradeCancel', player, tradeId), 'trade.cancel', player, (d) => {
    const t = d.trades[tradeId];
    if (!t || t.status !== 'open') throw new EconError('NOT_FOUND');
    sideOf(t, player);
    releaseTradeLocks(d, t); t.status = 'cancelled';
    return t.status;
  });
}

/* ------------------------------------------------------------------ reference prices */
export interface RefPrice {
  bucket: string; reliable: boolean; message?: string; n: number; excluded: number;
  mean?: number; median?: number; min?: number; max?: number; volume: number; recent: Sale[]; series: { at: number; price: number }[];
  activeListings: number;
}
export function referencePrice(s: EconState, ctx: Ctx, bucket: string): RefPrice {
  const all = s.sales.filter((x) => x.bucket === bucket);
  const ok = all.filter((x) => !x.suspicious);
  let use = ok.map((x) => x.price);
  if (use.length >= 3) {
    const m = median(use), mad = median(use.map((p) => Math.abs(p - m))) || Math.max(1, m * 0.05);
    use = use.filter((p) => Math.abs(p - m) <= ctx.cfg.reference.madK * mad);
  }
  const activeListings = Object.values(s.listings).filter((l) => l.status === 'open' && bucketOf(s, ctx, l.item) === bucket).length;
  const base = { bucket, n: use.length, excluded: all.length - use.length, volume: ok.reduce((a, b) => a + b.price, 0), recent: all.slice(-10).reverse(), series: ok.map((x) => ({ at: x.at, price: x.price })), activeListings };
  if (use.length < ctx.cfg.reference.minSamples) return { ...base, reliable: false, message: `Sem dados confiáveis (${use.length} venda(s) válida(s); mínimo ${ctx.cfg.reference.minSamples}).` };
  return { ...base, reliable: true, mean: Math.round(use.reduce((a, b) => a + b, 0) / use.length), median: median(use), min: Math.min(...use), max: Math.max(...use) };
}
export { ESCROW };
