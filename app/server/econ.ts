/**
 * Authoritative economy world on SQLite (ADR 0010). The pure core (src/economy) runs here; the browser only sends
 * named commands with an idempotency key and renders results. Every command:
 *   1. validates input types/ranges (client is hostile: unknown fields ignored, player id = authenticated account);
 *   2. replays from `commands` when (account, idemKey) was already processed (same input ⇒ same stored result);
 *   3. runs the core `op()` on the in-memory state (copy-on-write, invariants checked inside the core);
 *   4. persists state + command row + new journal entries in ONE transaction with an optimistic world version.
 * If persistence fails the in-memory state is reloaded from the DB, so memory never runs ahead of disk.
 */
import { randomInt } from 'node:crypto';
import { type Db, tx, auditLog } from './db.ts';
import { createState, balance } from '../src/economy/ledger.ts';
import { ECON_CONFIG } from '../src/economy/tables.ts';
import { RIFTBORN_CATALOG } from '../src/economy/catalog.ts';
import * as inv from '../src/economy/inventory.ts';
import * as mkt from '../src/economy/market.ts';
import { EconError, type EconState, type ItemRef, type OrderCriteria, type RelicTier } from '../src/economy/types.ts';

export const ctx: inv.Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };
const WORLD_ID = 'main';
const JOURNAL_KEEP = 2000;          // in-memory tail; the full journal is mirrored to ledger_journal
const AUDIT_KEEP = 2000;

export class CommandError extends Error { code: string; constructor(code: string, msg?: string) { super(msg ?? code); this.code = code; } }
export type CmdResult = { ok: true; value: unknown; replayed?: boolean } | { ok: false; code: string; message: string; replayed?: boolean };

/* --------------------------------------------------------------------------------------------- input validation */
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, name: string, max = 80): string => { if (typeof v !== 'string' || !v.length || v.length > max) throw new CommandError('BAD_INPUT', name); return v; };
const optStr = (v: unknown, name: string, max = 80) => (v == null ? undefined : str(v, name, max));
const int = (v: unknown, name: string, min: number, max: number): number => { if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max) throw new CommandError('BAD_INPUT', name); return v as number; };
const oneOf = <T extends string>(v: unknown, name: string, xs: readonly T[]): T => { if (!xs.includes(v as T)) throw new CommandError('BAD_INPUT', name); return v as T; };
const bool = (v: unknown, name: string) => { if (typeof v !== 'boolean') throw new CommandError('BAD_INPUT', name); return v; };
const itemRef = (v: unknown): ItemRef => { if (!isObj(v)) throw new CommandError('BAD_INPUT', 'item'); return { type: oneOf(v.type, 'item.type', ['unit', 'cosmetic'] as const), id: str(v.id, 'item.id') }; };
const PRICE_MAX = 10_000_000;
const PRICE_MIN = 10;   // V5 §3 market minimum price
const criteria = (v: unknown): OrderCriteria => {
  if (!isObj(v)) throw new CommandError('BAD_INPUT', 'criteria');
  const c: OrderCriteria = {};
  if (v.characterId != null) c.characterId = str(v.characterId, 'characterId');
  if (v.rarity != null) c.rarity = oneOf(v.rarity, 'rarity', ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'] as const);
  for (const k of ['minIvPct', 'minForca', 'minImpacto', 'minTecnica', 'minLevel'] as const) if (v[k] != null) c[k] = int(v[k], k, 0, 100);
  if (v.finishId != null) c.finishId = str(v.finishId, 'finishId');
  if (v.editionId != null) c.editionId = str(v.editionId, 'editionId');
  return c;
};
const RELIC_TIERS = ['comum', 'raro', 'epico', 'lendario'] as const;   // purchasable tiers only (eclipse never sold)

/* --------------------------------------------------------------------------------------------- command registry */
type Handler = (s: EconState, opKey: string, player: string, input: Record<string, unknown>) => unknown;
/** The ONLY value-changing operations reachable from the network. Faucets (starter, match rewards, levels) are NOT here. */
export const COMMANDS: Record<string, Handler> = {
  'relic.open': (s, k, p, i) => inv.openRelic(s, ctx, k, p, str(i.relicId, 'relicId')),
  'relic.buy': (s, k, p, i) => inv.buyRelic(s, ctx, k, p, oneOf(i.tier, 'tier', RELIC_TIERS) as RelicTier, optStr(i.region, 'region')),
  'relic.craftEclipse': (s, k, p) => inv.craftEclipseRelic(s, ctx, k, p),
  'unit.craft': (s, k, p, i) => inv.craftUnitFromFragments(s, ctx, k, p, str(i.characterId, 'characterId')),
  'unit.protect': (s, k, p, i) => inv.setProtected(s, k, p, str(i.unitId, 'unitId'), bool(i.on, 'on')),
  'unit.discard': (s, k, p, i) => inv.discardUnit(s, ctx, k, p, str(i.unitId, 'unitId'), oneOf(i.to, 'to', ['credits', 'fragments'] as const), optStr(i.ack, 'ack', 200)),
  'workshop.activate': (s, k, p, i) => inv.activateSkin(s, ctx, k, p, str(i.fragmentId, 'fragmentId')),
  'workshop.transform': (s, k, p, i) => { if (!Array.isArray(i.ids) || i.ids.length !== 3) throw new CommandError('BAD_INPUT', 'ids'); return inv.transformFragments(s, ctx, k, p, i.ids.map((x) => str(x, 'id'))); },
  'workshop.disenchant': (s, k, p, i) => inv.disenchantFragment(s, ctx, k, p, str(i.fragmentId, 'fragmentId')),
  'skin.equip': (s, k, p, i) => inv.equipSkin(s, ctx, k, p, str(i.unitId, 'unitId'), i.skinItemId == null ? null : str(i.skinItemId, 'skinItemId')),
  'market.list': (s, k, p, i) => mkt.createListing(s, ctx, k, p, itemRef(i.item), int(i.price, 'price', PRICE_MIN, PRICE_MAX)),
  'market.cancelListing': (s, k, p, i) => mkt.cancelListing(s, k, p, str(i.listingId, 'listingId')),
  'market.buyNow': (s, k, p, i) => mkt.buyNow(s, ctx, k, p, str(i.listingId, 'listingId'), int(i.expectedPrice, 'expectedPrice', 1, PRICE_MAX)),
  'market.auction': (s, k, p, i) => {
    const hours = int(i.durationHours, 'durationHours', 1, Math.floor(ctx.cfg.auction.maxDurationMs / 3600_000));
    return mkt.createAuction(s, ctx, k, p, itemRef(i.item), int(i.startPrice, 'startPrice', PRICE_MIN, PRICE_MAX), int(i.minIncrement, 'minIncrement', 1, PRICE_MAX), s.now, s.now + hours * 3600_000);
  },
  'market.bid': (s, k, p, i) => mkt.placeBid(s, ctx, k, p, str(i.auctionId, 'auctionId'), int(i.amount, 'amount', 1, PRICE_MAX)),
  'market.cancelAuction': (s, k, p, i) => mkt.cancelAuction(s, k, p, str(i.auctionId, 'auctionId')),
  'market.order': (s, k, p, i) => mkt.placeOrder(s, k, p, criteria(i.criteria), int(i.maxPrice, 'maxPrice', 1, PRICE_MAX)),
  'market.cancelOrder': (s, k, p, i) => mkt.cancelOrder(s, k, p, str(i.orderId, 'orderId')),
  'market.fillOrder': (s, k, p, i) => mkt.fillOrder(s, ctx, k, p, str(i.unitId, 'unitId'), optStr(i.orderId, 'orderId')),
  // Direct bilateral trade (V5 §3): fee zero, both confirm the SAME version, any change resets confirmations.
  'trade.open': (s, k, p, i) => { const other = str(i.withPlayer, 'withPlayer'); if (!s.players[other] || s.players[other].kind !== 'human') throw new CommandError('NOT_FOUND', 'jogador'); return mkt.openTrade(s, k, p, other); },
  'trade.offer': (s, k, p, i) => {
    const arr = (v: unknown, n: string) => { if (!Array.isArray(v) || v.length > 8) throw new CommandError('BAD_INPUT', n); return v.map((x) => str(x, n)); };
    return mkt.setTradeOffer(s, k, p, str(i.tradeId, 'tradeId'), { units: arr(i.units ?? [], 'units'), cosmetics: arr(i.cosmetics ?? [], 'cosmetics') });
  },
  'trade.confirm': (s, k, p, i) => mkt.confirmTrade(s, k, p, str(i.tradeId, 'tradeId'), int(i.version, 'version', 0, 1_000_000)),
  'trade.cancel': (s, k, p, i) => mkt.cancelTrade(s, k, p, str(i.tradeId, 'tradeId')),
};

/* --------------------------------------------------------------------------------------------- world */
export class World {
  state!: EconState;
  version = 0;
  private db: Db; private clock: () => number;
  constructor(db: Db, clock: () => number = Date.now) { this.db = db; this.clock = clock; this.reload(); }

  reload() {
    const row = this.db.prepare('SELECT version, config_version, state FROM world WHERE id = ?').get(WORLD_ID) as { version: number; config_version: string; state: string } | undefined;
    if (row) {
      if (row.config_version !== ECON_CONFIG.version) {
        // Forward-only: the stored world keeps its own stamped table version per item; we adopt the new config for NEW operations.
        auditLog(this.db, 'system', 'world.config_upgrade', { from: row.config_version, to: ECON_CONFIG.version });
      }
      this.state = JSON.parse(row.state) as EconState; this.version = row.version;
      this.state.configVersion = ECON_CONFIG.version;
      return;
    }
    // Server RNG seed from the OS CSPRNG; never sent to clients.
    this.state = createState({ seed: randomInt(0, 0x7fffffff), env: 'demo', configVersion: ECON_CONFIG.version, now: this.clock() });
    this.version = 0;
    tx(this.db, () => { this.db.prepare('INSERT INTO world (id, version, config_version, state, updated_at) VALUES (?, 0, ?, ?, ?)').run(WORLD_ID, ECON_CONFIG.version, JSON.stringify(this.state), this.clock()); });
  }

  /** Persist after a successful mutation. `extra` runs inside the same transaction (command row, match row…). */
  private persist(journalFrom: number, extra?: () => void) {
    const s = this.state;
    const newEntries = s.journal.slice(journalFrom);
    if (s.journal.length > JOURNAL_KEEP) s.journal.splice(0, s.journal.length - JOURNAL_KEEP);
    if (s.audit.length > AUDIT_KEEP) s.audit.splice(0, s.audit.length - AUDIT_KEEP);
    if (s.rngLog.length > 1000) s.rngLog.splice(0, s.rngLog.length - 1000);
    const now = this.clock();
    try {
      tx(this.db, () => {
        const r = this.db.prepare('UPDATE world SET version = version + 1, state = ?, config_version = ?, updated_at = ? WHERE id = ? AND version = ?')
          .run(JSON.stringify(s), s.configVersion, now, WORLD_ID, this.version);
        if (r.changes !== 1) throw new Error('WORLD_VERSION_CONFLICT');
        const ins = this.db.prepare('INSERT INTO ledger_journal (world_version, entry, at) VALUES (?, ?, ?)');
        for (const e of newEntries) ins.run(this.version + 1, JSON.stringify(e), now);
        extra?.();
      });
      this.version += 1;
    } catch (e) { this.reload(); throw e; }
  }

  /**
   * Internal (server-only) mutation, e.g. faucets settled by the match runtime or account creation.
   * Runs fn against the live state; on any throw the state is reloaded from disk (all-or-nothing).
   */
  mutate<T>(fn: (s: EconState) => T, extra?: (value: T) => void): T {
    const from = this.state.journal.length;
    this.state.now = this.clock();
    let value: T;
    try { value = fn(this.state); } catch (e) { this.reload(); throw e; }
    this.persist(from, extra ? () => extra(value) : undefined);
    return value;
  }

  /** A named command from an authenticated account. */
  command(accountId: string, name: unknown, idemKey: unknown, input: unknown): CmdResult {
    if (typeof name !== 'string' || !Object.hasOwn(COMMANDS, name)) return { ok: false, code: 'UNKNOWN_COMMAND', message: 'Comando desconhecido.' };
    if (typeof idemKey !== 'string' || !/^[A-Za-z0-9:_-]{8,100}$/.test(idemKey)) return { ok: false, code: 'BAD_INPUT', message: 'Chave de idempotência inválida.' };
    const args = isObj(input) ? input : {};
    const fpr = JSON.stringify([name, args]).slice(0, 4000);
    const prev = this.db.prepare('SELECT name, fingerprint, result FROM commands WHERE account_id = ? AND idem_key = ?').get(accountId, idemKey) as { name: string; fingerprint: string; result: string } | undefined;
    if (prev) {
      if (prev.fingerprint !== fpr) return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Requisição duplicada com dados diferentes.' };
      return { ...(JSON.parse(prev.result) as CmdResult), replayed: true };
    }
    // Core opKey is namespaced by account: one player's key can never collide with (or replay) another's.
    const opKey = `cmd:${accountId}:${idemKey}`;
    let res: CmdResult;
    const from = this.state.journal.length;
    this.state.now = this.clock();
    try {
      const value = COMMANDS[name](this.state, opKey, accountId, args);
      res = { ok: true, value };
    } catch (e) {
      this.reload();      // the core never commits a failed op, but stay defensive
      if (e instanceof EconError || e instanceof CommandError) res = { ok: false, code: e.code, message: e.message };
      else { console.error('[econ] unexpected', e); return { ok: false, code: 'UNEXPECTED', message: 'Erro inesperado.' }; }
      // failures are stored too: retrying the same key returns the same answer (no probing different outcomes)
      tx(this.db, () => { this.db.prepare('INSERT OR IGNORE INTO commands (account_id, idem_key, name, fingerprint, result, ok, at) VALUES (?, ?, ?, ?, ?, 0, ?)').run(accountId, idemKey, name, fpr, JSON.stringify(res), this.clock()); });
      return res;
    }
    this.persist(from, () => {
      this.db.prepare('INSERT INTO commands (account_id, idem_key, name, fingerprint, result, ok, at) VALUES (?, ?, ?, ?, ?, 1, ?)').run(accountId, idemKey, name, fpr, JSON.stringify(res), this.clock());
    });
    return res;
  }

  /** Account creation hook: registers the economy player and grants the starter pack (once). */
  onboard(accountId: string, displayName: string) {
    return this.mutate((s) => {
      if (!s.players[accountId]) inv.registerPlayer(s, accountId, displayName);
      return inv.grantStarterPack(s, ctx, accountId);
    });
  }

  /** Scheduler duty: settle ended auctions (idempotent keys). */
  tick(): number {
    const due = Object.values(this.state.auctions).filter((a) => a.status === 'open' && this.clock() >= a.endsAt);
    if (!due.length) return 0;
    this.mutate((s) => { for (const a of due) { try { mkt.settleAuction(s, ctx, `settle:${a.id}`, a.id); } catch (e) { if (!(e instanceof EconError)) throw e; } } });
    return due.length;
  }

  /* ------------------------------------------------------------------ read models (only the caller's private data) */
  myInventory(accountId: string) {
    const s = this.state;
    const mine = <T extends { owner: string; destroyed?: boolean }>(o: Record<string, T>) => Object.values(o).filter((x) => x.owner === accountId && !x.destroyed);
    const balances = Object.fromEntries(Object.entries(s.balances[`p:${accountId}`] ?? {}).filter(([, v]) => v));
    return { configVersion: s.configVersion, balances, credits: balance(s, accountId, 'credits'), units: mine(s.units), cosmetics: mine(s.cosmetics), relics: mine(s.relics) };
  }
  /**
   * Client replica (V5 §1.3): an EconState-shaped, REDACTED view for one account. Contains the caller's own items,
   * balances, holds and trades, plus the public market (open listings/auctions/orders with their items) and player
   * names. Never includes the RNG seed/log, other players' balances or holds, the journal or the idempotency store.
   */
  snapshotFor(accountId: string): EconState {
    const s = this.state;
    const mine = (o: { owner: string }) => o.owner === accountId;
    const myTrades = Object.values(s.trades).filter((t) => t.a === accountId || t.b === accountId);
    const openL = Object.values(s.listings).filter((l) => l.status === 'open' || l.seller === accountId || l.buyer === accountId);
    const relA = Object.values(s.auctions).filter((a) => a.status === 'open' || a.seller === accountId || a.bids.some((b) => b.bidder === accountId));
    const openO = Object.values(s.orders).filter((o) => o.status === 'open' || o.buyer === accountId);
    const unitIds = new Set<string>(), cosIds = new Set<string>();
    const ref = (r: ItemRef) => (r.type === 'unit' ? unitIds : cosIds).add(r.id);
    openL.forEach((l) => ref(l.item)); relA.forEach((a) => ref(a.item));
    myTrades.forEach((t) => { for (const side of ['a', 'b'] as const) { t.offer[side].units.forEach((x) => unitIds.add(x)); t.offer[side].cosmetics.forEach((x) => cosIds.add(x)); } });
    const units = Object.fromEntries(Object.values(s.units).filter((u) => (mine(u) && !u.destroyed) || unitIds.has(u.id)).map((u) => [u.id, u]));
    const cosmetics = Object.fromEntries(Object.values(s.cosmetics).filter((c) => (mine(c) && !c.destroyed) || cosIds.has(c.id)).map((c) => [c.id, c]));
    const holds = Object.fromEntries(Object.values(s.holds).filter((h) => h.player === accountId).map((h) => [h.id, h]));
    return {
      env: s.env, configVersion: s.configVersion, seed: 0, rngCounter: 0, rngLog: [], idCounter: 0, now: this.clock(),
      players: Object.fromEntries(Object.values(s.players).map((p) => [p.id, { id: p.id, name: p.name, kind: p.kind }])),
      balances: { [`p:${accountId}`]: { ...(s.balances[`p:${accountId}`] ?? {}) } },
      journal: [], holds, units, cosmetics,
      relics: Object.fromEntries(Object.values(s.relics).filter(mine).map((r) => [r.id, r])),
      serials: { ...s.serials }, editions: { ...s.editions },
      listings: Object.fromEntries(openL.map((l) => [l.id, l])), auctions: Object.fromEntries(relA.map((a) => [a.id, a])),
      orders: Object.fromEntries(openO.map((o) => [o.id, o])), trades: Object.fromEntries(myTrades.map((t) => [t.id, t])),
      sales: s.sales.slice(-300), processed: {}, audit: [],
    };
  }

  /** Public market data. Seller ids are replaced by display names; holds/escrow internals are not exposed. */
  marketView() {
    const s = this.state; const name = (id: string) => s.players[id]?.name ?? '—';
    const itemOf = (r: ItemRef) => (r.type === 'unit' ? s.units[r.id] : s.cosmetics[r.id]);
    return {
      listings: Object.values(s.listings).filter((l) => l.status === 'open').map((l) => ({ id: l.id, price: l.price, createdAt: l.createdAt, seller: name(l.seller), item: l.item, detail: itemOf(l.item) })),
      auctions: Object.values(s.auctions).filter((a) => a.status === 'open').map((a) => ({ id: a.id, startPrice: a.startPrice, minIncrement: a.minIncrement, endsAt: a.endsAt, seller: name(a.seller), item: a.item, detail: itemOf(a.item), top: mkt.leading(a)?.amount ?? null, nextMin: mkt.minNextBid(ctx, a) })),
      orders: Object.values(s.orders).filter((o) => o.status === 'open').map((o) => ({ id: o.id, criteria: o.criteria, maxPrice: o.maxPrice, buyer: name(o.buyer) })),
      sales: s.sales.slice(-200).map((x) => ({ at: x.at, channel: x.channel, price: x.price, bucket: x.bucket, suspicious: !!x.suspicious })),
    };
  }
}
