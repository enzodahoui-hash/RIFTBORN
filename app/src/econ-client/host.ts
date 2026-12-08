/**
 * LOCAL DEMO ECONOMY HOST — NOT PRODUCTION.
 * Runs the authoritative economy core inside the browser so the screens can be exercised end-to-end. It is NOT secure
 * (the player controls this device and storage) and nothing here has real value. In production the same commands run on
 * the server; the client only sends intents with an idempotency key and renders the returned results.
 *
 * Simulated traders ("Negociantes simulados") are local bots that use the SAME commands (they really own units obtained
 * from real relic openings in this local universe). They are labelled as simulated everywhere in the UI.
 */
import { createState, balance } from '@/economy/ledger.ts';
import { ECON_CONFIG } from '@/economy/tables.ts';
import { RIFTBORN_CATALOG } from '@/economy/catalog.ts';
import { registerPlayer, grantRelic, openRelic, labGrant, type Ctx } from '@/economy/inventory.ts';
import { createListing, createAuction, placeOrder, settleAuction, placeBid, minNextBid } from '@/economy/market.ts';
import { EconError, type EconState, type Asset } from '@/economy/types.ts';
import { freshSeed } from '@/combat/rng.ts';

export const ME = 'me';
export const BOTS = [
  { id: 'bot-vesper', name: 'Casa Vesper (simulado)' },
  { id: 'bot-ferrugem', name: 'Ferrugem & Filhos (simulado)' },
  { id: 'bot-lume', name: 'Lume Antiquário (simulado)' },
];
export const ctx: Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };
const KEY = 'conclave.v0.econ';
const SCHEMA = 2;

let state: EconState;
const subs = new Set<() => void>();

function boot(): EconState {
  const s = createState({ seed: freshSeed(), env: 'demo', configVersion: ECON_CONFIG.version, now: Date.now() });
  registerPlayer(s, ME, 'Você');
  for (const b of BOTS) registerPlayer(s, b.id, b.name, 'bot');
  // Demo starting balance + a few relics "earned" from demo sources. Clearly labelled in the UI.
  labGrant(s, 'boot:credits', ME, 'credits', 3000);
  grantRelic(s, ctx, 'boot:r1', ME, 'recrutamento', 'comum', 'missao');
  grantRelic(s, ctx, 'boot:r2', ME, 'recrutamento', 'raro', 'campanha');
  grantRelic(s, ctx, 'boot:r3', ME, 'cosmetico', 'comum', 'conquista');
  // Bots acquire stock by opening real relics, then post listings/auctions/orders.
  BOTS.forEach((b, i) => {
    labGrant(s, `boot:${b.id}:cr`, b.id, 'credits', 20000);
    for (let k = 0; k < 4; k++) { const r = grantRelic(s, ctx, `boot:${b.id}:g${k}`, b.id, 'recrutamento', k === 3 ? 'lendario' : 'epico', 'evento'); openRelic(s, ctx, `boot:${b.id}:o${k}`, b.id, r.id); }
    const cr = grantRelic(s, ctx, `boot:${b.id}:c`, b.id, 'cosmetico', 'epico', 'evento'); openRelic(s, ctx, `boot:${b.id}:co`, b.id, cr.id);
    botMarket(s, b.id, i);
  });
  return s;
}
const PRICE: Record<string, number> = { comum: 60, incomum: 120, raro: 300, epico: 900, lendario: 2600, mitico: 9000 };
function botMarket(s: EconState, bot: string, i: number) {
  const mine = Object.values(s.units).filter((u) => u.owner === bot && !u.destroyed && !u.locks.length);
  mine.slice(0, 6).forEach((u, k) => {
    const r = ctx.cat.characters.find((c) => c.id === u.characterId)!.rarity;
    const iv = (u.iv.forca + u.iv.impacto + u.iv.tecnica) / 45;
    const price = Math.max(10, Math.round(PRICE[r] * (0.6 + iv) * (0.9 + ((u.patternSeed % 20) / 100))));
    try {
      if (k % 3 === 2) createAuction(s, ctx, `bot:${bot}:a:${u.id}`, bot, { type: 'unit', id: u.id }, Math.round(price * 0.6), Math.max(5, Math.round(price * 0.05)), s.now, s.now + (6 + k) * 3600_000);
      else createListing(s, ctx, `bot:${bot}:l:${u.id}`, bot, { type: 'unit', id: u.id }, price);
    } catch { /* skip ineligible */ }
  });
  const frag = Object.values(s.cosmetics).find((c) => c.owner === bot && !c.destroyed && !c.locks.length && c.kind === 'skinFragment' && c.provenance === 'free');
  if (frag) try { createListing(s, ctx, `bot:${bot}:lc:${frag.id}`, bot, { type: 'cosmetic', id: frag.id }, 80 + i * 15); } catch { /* ignore */ }
  const launched = ctx.cat.characters.filter((c) => c.status === 'lancado');
  const want = launched[(i * 5) % launched.length];
  try { placeOrder(s, `bot:${bot}:o`, bot, { characterId: want.id, minIvPct: 40 }, Math.round(PRICE[want.rarity] * 0.9)); } catch { /* ignore */ }
}

function load(): EconState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (p?.schema === SCHEMA && p.state?.configVersion === ECON_CONFIG.version) return p.state as EconState; }
  } catch { /* corrupted: rebuild */ }
  return boot();
}
/** Demo retention: bounded logs and idempotency window (production: server-side TTL + archived journal). */
function compact(s: EconState) {
  if (s.journal.length > 1500) s.journal.splice(0, s.journal.length - 1500);
  if (s.rngLog.length > 600) s.rngLog.splice(0, s.rngLog.length - 600);
  if (s.audit.length > 1000) s.audit.splice(0, s.audit.length - 1000);
  const keys = Object.keys(s.processed);
  if (keys.length > 3000) for (const k of keys.slice(0, keys.length - 3000)) delete s.processed[k];
}
function persist() { try { compact(state); localStorage.setItem(KEY, JSON.stringify({ schema: SCHEMA, state })); } catch { /* quota: keep in memory */ } }

export function econ(): EconState { if (!state) { state = load(); tick(); persist(); } return state; }
export function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
function emit() { persist(); subs.forEach((f) => f()); }

/** Idempotency key per user intent (UI keeps it across retries of the same click). */
export const newOpKey = (tag: string) => `${tag}:${typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`;

export type Outcome<T> = { ok: true; value: T } | { ok: false; code: string; message: string };
const MSG: Record<string, string> = {
  INSUFFICIENT_FUNDS: 'Saldo insuficiente.', NOT_OWNER: 'Item não pertence a você.', LOCKED: 'Item travado (anunciado, em leilão, em troca ou em partida).',
  PROTECTED: 'Unidade protegida. Remova a proteção antes.', NEEDS_ACK: 'Confirmação detalhada necessária.', NOT_PURCHASABLE: 'Este relicário não é vendido.',
  BID_TOO_LOW: 'Lance abaixo do mínimo.', AUCTION_CLOSED: 'Leilão encerrado.', RELATED_ACCOUNT: 'Operação entre contas relacionadas bloqueada.',
  SELF_TRADE: 'Não é possível negociar consigo mesmo.', VERSION_MISMATCH: 'A oferta mudou. Revise antes de confirmar.', PREMIUM_TAINT: 'Item de origem premium não é transferível.',
  EQUIPPED: 'Desequipe o item antes.', EDITION_SOLD_OUT: 'Edição esgotada (teto atingido).', NO_ELIGIBLE: 'Nenhum personagem elegível.', NOT_FOUND: 'Item indisponível.',
  ORDER_MISMATCH: 'A unidade não atende aos critérios da ordem.', HAS_BIDS: 'Leilão com lances não pode ser cancelado.', BAD_INPUT: 'Entrada inválida.', BOUND_ITEM: 'Unidade com edição vinculada.',
  IDEMPOTENCY_CONFLICT: 'Requisição duplicada com dados diferentes.', MYTHIC_RESTRICTED: 'Míticos não podem ser fabricados nem negociados no mercado (regra pendente de decisão).', NOT_ALLOWED_IN_ENV: 'Não permitido neste ambiente.',
};
/** Run a core command. Updates the clock, catches domain errors into a pt-BR message, persists and notifies. */
export function run<T>(fn: (s: EconState) => T): Outcome<T> {
  const s = econ();
  s.now = Date.now();
  try { const value = fn(s); tick(); emit(); return { ok: true, value }; }
  catch (e) {
    if (e instanceof EconError) return { ok: false, code: e.code, message: `${MSG[e.code] ?? e.code}${e.message && e.message !== e.code ? ` (${e.message})` : ''}` };
    console.warn('[econ] unexpected', e); return { ok: false, code: 'UNEXPECTED', message: 'Erro inesperado na economia local.' };
  }
}

/** Scheduler duties (server cron in production): settle ended auctions; bots bid a little. */
export function tick() {
  const s = state; if (!s) return;
  s.now = Date.now();
  for (const a of Object.values(s.auctions)) if (a.status === 'open' && s.now >= a.endsAt) { try { settleAuction(s, ctx, `settle:${a.id}`, a.id); } catch { /* ignore */ } }
  // simulated competition: a bot may outbid the player once per auction (deterministic on auction id)
  for (const a of Object.values(s.auctions)) {
    if (a.status !== 'open') continue;
    const top = a.bids.find((b) => b.status === 'leading');
    if (top?.bidder === ME && !a.bids.some((b) => b.bidder.startsWith('bot-') && b.at > top.at)) {
      const bot = BOTS.find((b) => b.id !== a.seller && (a.id.charCodeAt(a.id.length - 1) % 2 === 0));
      if (bot) try { placeBid(s, ctx, `botbid:${a.id}:${top.amount}`, bot.id, a.id, minNextBid(ctx, a)); } catch { /* ignore */ }
    }
  }
}

export const myBalance = (asset: Asset) => balance(econ(), ME, asset);
export function resetDemoEconomy() { state = boot(); emit(); }
export const playerName = (id: string) => econ().players[id]?.name ?? id;
