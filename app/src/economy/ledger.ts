/**
 * STATE, DOUBLE-ENTRY LEDGER, IDEMPOTENCY, ATOMICITY, AUDIT, RNG. Pure.
 *
 * - Every fungible movement is a journal entry whose postings sum to zero per asset. Value is created only by debiting
 *   `sys:mint` and destroyed only by crediting `sys:burn` (fees, discards, crafting costs), so Σ balances = 0 always.
 * - Reservations (bids, buy orders) MOVE credits to an `escrow:<holdId>` account: the player can never spend them twice.
 * - `op()` gives each command an idempotency key: same key + same input ⇒ same stored result (no double grant);
 *   same key + different input ⇒ IDEMPOTENCY_CONFLICT. The command runs on a copy and is committed only if it
 *   completes and passes invariants (all-or-nothing).
 * - Production: this module models what the authoritative server does inside one DB transaction with row locks/
 *   optimistic versions. The browser demo runs it locally and is NOT authoritative.
 */
import { hash32 } from '../combat/rng.ts';
import type { Asset, EconState, PlayerId, Posting, AuditEv } from './types.ts';
import { EconError } from './types.ts';

export const P = (id: PlayerId) => `p:${id}`;
export const MINT = 'sys:mint', BURN = 'sys:burn';
export const ESCROW = (holdId: string) => `escrow:${holdId}`;

export function createState(o: { seed: number; env: EconState['env']; now?: number; configVersion: string }): EconState {
  return {
    env: o.env, configVersion: o.configVersion, seed: o.seed >>> 0, rngCounter: 0, rngLog: [], idCounter: 0, now: o.now ?? 0,
    players: {}, balances: {}, journal: [], holds: {}, units: {}, cosmetics: {}, relics: {}, serials: {}, editions: {},
    listings: {}, auctions: {}, orders: {}, trades: {}, sales: [], processed: {}, audit: [],
  };
}

export function newId(s: EconState, prefix: string) { s.idCounter += 1; return `${prefix}-${s.idCounter.toString(36)}`; }

/** Unbiased logged draw (rejection sampling), counter-based ⇒ reproducible from (seed, counter). */
export function draw(s: EconState, range: number, context: string): number {
  if (!Number.isSafeInteger(range) || range <= 0) throw new EconError('BAD_INPUT', 'bad range');
  const limit = Math.floor(0x100000000 / range) * range;
  for (;;) {
    const n = s.rngCounter++;
    const x = hash32(s.seed, n);
    if (x < limit) {
      const value = x % range;
      s.rngLog.push({ n, context, value, range });
      if (s.rngLog.length > 4000) s.rngLog.splice(0, s.rngLog.length - 4000);
      return value;
    }
  }
}

export function bal(s: EconState, account: string, asset: Asset): number { return s.balances[account]?.[asset] ?? 0; }
export const balance = (s: EconState, player: PlayerId, asset: Asset) => bal(s, P(player), asset);

const mayGoNegative = (acct: string) => acct === MINT;

export function post(s: EconState, opKey: string, memo: string, postings: Posting[]) {
  const sums = new Map<Asset, number>();
  for (const p of postings) {
    if (!Number.isSafeInteger(p.amount)) throw new EconError('BAD_AMOUNT', 'amounts must be integers');
    sums.set(p.asset, (sums.get(p.asset) ?? 0) + p.amount);
  }
  for (const [a, v] of sums) if (v !== 0) throw new EconError('INVARIANT', `unbalanced entry for ${a}`);
  for (const p of postings) {
    const next = bal(s, p.account, p.asset) + p.amount;
    if (next < 0 && !mayGoNegative(p.account)) throw new EconError('INSUFFICIENT_FUNDS', `${p.account} ${p.asset}`);
  }
  for (const p of postings) { (s.balances[p.account] ??= {})[p.asset] = bal(s, p.account, p.asset) + p.amount; }
  s.journal.push({ id: newId(s, 'je'), opKey, at: s.now, memo, postings });
  if (s.journal.length > 20000) s.journal.splice(0, s.journal.length - 20000);
}
export function transfer(s: EconState, opKey: string, memo: string, asset: Asset, from: string, to: string, amount: number) {
  if (amount < 0) throw new EconError('BAD_AMOUNT');
  if (amount === 0) return;
  post(s, opKey, memo, [{ account: from, asset, amount: -amount }, { account: to, asset, amount }]);
}
export const mint = (s: EconState, opKey: string, player: PlayerId, asset: Asset, amount: number, memo: string) => transfer(s, opKey, memo, asset, MINT, P(player), amount);
export const burn = (s: EconState, opKey: string, player: PlayerId, asset: Asset, amount: number, memo: string) => transfer(s, opKey, memo, asset, P(player), BURN, amount);

export function hold(s: EconState, opKey: string, player: PlayerId, asset: Asset, amount: number, ref: string): string {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new EconError('BAD_AMOUNT');
  if (balance(s, player, asset) < amount) throw new EconError('INSUFFICIENT_FUNDS', 'saldo insuficiente para reservar');
  const id = newId(s, 'hold');
  transfer(s, opKey, `reserva ${ref}`, asset, P(player), ESCROW(id), amount);
  s.holds[id] = { id, player, asset, amount, ref };
  return id;
}
export function releaseHold(s: EconState, opKey: string, holdId: string) {
  const h = s.holds[holdId]; if (!h) throw new EconError('NOT_FOUND', 'hold');
  transfer(s, opKey, `libera ${h.ref}`, h.asset, ESCROW(holdId), P(h.player), h.amount);
  delete s.holds[holdId];
}
/** Pay out a hold: `to` amounts must add up to the hold amount exactly. */
export function settleHold(s: EconState, opKey: string, holdId: string, to: { account: string; amount: number }[], memo: string) {
  const h = s.holds[holdId]; if (!h) throw new EconError('NOT_FOUND', 'hold');
  const tot = to.reduce((a, b) => a + b.amount, 0);
  if (tot !== h.amount) throw new EconError('INVARIANT', 'settle total ≠ hold');
  post(s, opKey, memo, [{ account: ESCROW(holdId), asset: h.asset, amount: -h.amount }, ...to.filter((x) => x.amount > 0).map((x) => ({ account: x.account, asset: h.asset, amount: x.amount }))]);
  delete s.holds[holdId];
}

export function audit(s: EconState, ev: Omit<AuditEv, 'at'>) {
  s.audit.push({ at: s.now, ...ev });
  if (s.audit.length > 5000) s.audit.splice(0, s.audit.length - 5000);
}

export function requirePlayer(s: EconState, id: PlayerId) { if (!s.players[id]) throw new EconError('UNKNOWN_PLAYER', id); return s.players[id]; }
export const related = (s: EconState, a: PlayerId, b: PlayerId) => a === b || (!!s.players[a]?.linkGroup && s.players[a].linkGroup === s.players[b]?.linkGroup);

/** Idempotent, atomic command wrapper. `fp` = canonical fingerprint of the command input. */
export function op<T>(s: EconState, opKey: string, fp: string, type: string, actor: string, fn: (d: EconState) => T): T {
  if (!opKey || opKey.length > 128) throw new EconError('BAD_INPUT', 'opKey');
  const prev = s.processed[opKey];
  if (prev) {
    if (prev.fp !== fp) throw new EconError('IDEMPOTENCY_CONFLICT', `opKey ${opKey} reutilizada com outra entrada`);
    return prev.result as T;
  }
  const d: EconState = structuredClone(s);
  const result = fn(d);
  d.processed[opKey] = { fp, result: structuredClone(result) };
  audit(d, { opKey, type, actor, detail: fp.slice(0, 200) });
  const bad = quickInvariants(d);
  if (bad) throw new EconError('INVARIANT', bad);
  Object.assign(s, d);
  return result;
}

/** O(accounts + holds) checks done after every command. */
export function quickInvariants(s: EconState): string | null {
  const sums = new Map<string, number>();
  for (const [acct, assets] of Object.entries(s.balances)) for (const [a, v] of Object.entries(assets)) {
    if ((v as number) < 0 && !mayGoNegative(acct)) return `saldo negativo ${acct} ${a}`;
    sums.set(a, (sums.get(a) ?? 0) + (v as number));
  }
  for (const [a, v] of sums) if (v !== 0) return `ledger desbalanceado em ${a}: ${v}`;
  for (const h of Object.values(s.holds)) if (bal(s, ESCROW(h.id), h.asset) !== h.amount) return `escrow ${h.id} ≠ reserva`;
  for (const [acct, assets] of Object.entries(s.balances)) if (acct.startsWith('escrow:')) {
    const id = acct.slice(7);
    for (const v of Object.values(assets)) if ((v as number) !== 0 && !s.holds[id]) return `escrow órfão ${acct}`;
  }
  return null;
}

/** Full structural invariants (tests, admin). */
export function fullInvariants(s: EconState): string[] {
  const out: string[] = [];
  const q = quickInvariants(s); if (q) out.push(q);
  const equipped = new Map<string, string>();
  for (const c of Object.values(s.cosmetics)) {
    if (c.destroyed) continue;
    if (c.equippedOn) {
      const u = s.units[c.equippedOn];
      if (!u || u.destroyed) out.push(`skin ${c.id} equipada em unidade inexistente`);
      else if (u.owner !== c.owner) out.push(`skin ${c.id} equipada em unidade de outro dono`);
      if (u?.equippedSkin !== c.id) out.push(`referência de equipamento inconsistente ${c.id}`);
      if (equipped.has(c.id)) out.push(`skin ${c.id} equipada duas vezes`);
      equipped.set(c.id, c.equippedOn);
    }
  }
  for (const u of Object.values(s.units)) if (!u.destroyed && u.equippedSkin && s.cosmetics[u.equippedSkin]?.equippedOn !== u.id) out.push(`unidade ${u.id} aponta skin não equipada`);
  for (const l of Object.values(s.listings)) if (l.status === 'open') {
    const it = l.item.type === 'unit' ? s.units[l.item.id] : s.cosmetics[l.item.id];
    if (!it || !it.locks.includes('listing') || it.owner !== l.seller) out.push(`anúncio ${l.id} sem trava/dono`);
  }
  for (const [ed, n] of Object.entries(s.editions)) {
    const issued = Object.values(s.units).filter((u) => u.bound?.editionId === ed).length;
    if (issued !== n) out.push(`edição ${ed}: contador ${n} ≠ emitidas ${issued}`);
  }
  return out;
}
