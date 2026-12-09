/**
 * ONLINE ECONOMY CLIENT (V5 §1.3). The economy runs ONLY on the local authoritative server (`npm run server`).
 * The browser keeps a read-only REPLICA of what the server lets this account see (`/api/state`: own balances,
 * holds, relics, units, trades + public market) and sends named commands with an idempotency key.
 * Balances, draws, prices, fees, results and XP are never computed or trusted here.
 */
import { createState, balance } from '@/economy/ledger.ts';
import { ECON_CONFIG } from '@/economy/tables.ts';
import { RIFTBORN_CATALOG } from '@/economy/catalog.ts';
import type { Ctx } from '@/economy/inventory.ts';
import type { EconState, Asset } from '@/economy/types.ts';
import { api, ApiError } from '@/net/api';

/** The logged-in account id (live binding; '' while logged out). */
export let ME = '';
export const ctx: Ctx = { cfg: ECON_CONFIG, cat: RIFTBORN_CATALOG };

const empty = () => createState({ seed: 0, env: 'demo', configVersion: ECON_CONFIG.version, now: Date.now() });
let state: EconState = empty();
let loaded = false;
const subs = new Set<() => void>();

export function econ(): EconState { return state; }
export const econLoaded = () => loaded;
export function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
function emit() { subs.forEach((f) => f()); }
function adopt(s: EconState, me?: string) { state = s; if (me) ME = me; loaded = true; emit(); }

/** Adopt a replica returned by another server endpoint (e.g. a mission claim). */
export function adoptReplica(s: EconState) { adopt(s); }

/** Pull the replica (after login, on focus, on a timer while the market is open). */
export async function refresh(): Promise<void> {
  const r = await api<{ state: EconState; me: string }>('GET', '/api/state');
  adopt(r.state, r.me);
}
/** Logout: forget the replica. */
export function clearReplica() { state = empty(); ME = ''; loaded = false; emit(); }

/** Idempotency key per user intent (UI keeps it across retries of the same click). Server accepts [A-Za-z0-9:_-]{8,100}. */
export const newOpKey = (tag: string) => `${tag.replace(/[^A-Za-z0-9_-]/g, '')}:${typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)}`;

export type Outcome<T> = { ok: true; value: T } | { ok: false; code: string; message: string };
const MSG: Record<string, string> = {
  INSUFFICIENT_FUNDS: 'Saldo insuficiente.', NOT_OWNER: 'Item não pertence a você.', LOCKED: 'Item travado (anunciado, em leilão, em troca ou em partida).',
  PROTECTED: 'Unidade protegida. Remova a proteção antes.', NEEDS_ACK: 'Confirmação detalhada necessária.', NOT_PURCHASABLE: 'Este relicário não é vendido.',
  BID_TOO_LOW: 'Lance abaixo do mínimo.', AUCTION_CLOSED: 'Leilão encerrado.', RELATED_ACCOUNT: 'Operação entre contas relacionadas bloqueada.',
  SELF_TRADE: 'Não é possível negociar consigo mesmo.', VERSION_MISMATCH: 'A oferta mudou. Revise antes de confirmar.', PREMIUM_TAINT: 'Item de origem premium não é transferível.',
  EQUIPPED: 'Desequipe o item antes.', EDITION_SOLD_OUT: 'Edição esgotada (teto atingido).', NO_ELIGIBLE: 'Nenhum personagem elegível.', NOT_FOUND: 'Item indisponível.',
  ORDER_MISMATCH: 'A unidade não atende aos critérios da ordem.', HAS_BIDS: 'Leilão com lances não pode ser cancelado.', BAD_INPUT: 'Entrada inválida.', BOUND_ITEM: 'Unidade com edição vinculada.',
  IDEMPOTENCY_CONFLICT: 'Requisição duplicada com dados diferentes.', MYTHIC_RESTRICTED: 'Míticos não podem ser fabricados nem negociados no mercado (regra pendente de decisão).', NOT_ALLOWED_IN_ENV: 'Não permitido neste ambiente.',
  PRICE_CHANGED: 'O preço mudou. Revise antes de comprar.', RATE_LIMITED: 'Muitas operações. Aguarde um instante.', OFFLINE: 'Servidor indisponível.', UNKNOWN_COMMAND: 'Comando desconhecido.',
  CONFLICT: 'Outra operação mudou os dados. Tente de novo.',
};
const text = (code: string, message?: string) => `${MSG[code] ?? message ?? code}${message && MSG[code] && message !== code && message !== MSG[code] ? ` (${message})` : ''}`;

/**
 * Send ONE named command. The server validates input, ownership, state and rate; the answer carries this
 * account's fresh replica, so the screen updates without trusting any local computation.
 */
export async function exec<T = unknown>(name: string, input: Record<string, unknown>, idemKey: string): Promise<Outcome<T>> {
  try {
    const r = await api<{ ok: boolean; value?: T; code?: string; message?: string; state?: EconState }>('POST', '/api/cmd', { name, idemKey, input });
    if (r.state) adopt(r.state);
    if (r.ok) return { ok: true, value: r.value as T };
    return { ok: false, code: r.code ?? 'UNEXPECTED', message: text(r.code ?? 'UNEXPECTED', r.message) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, code: e.code, message: text(e.code, e.message) };
    return { ok: false, code: 'UNEXPECTED', message: 'Erro inesperado.' };
  }
}

export const myBalance = (asset: Asset) => (ME ? balance(state, ME, asset) : 0);
export const playerName = (id: string) => (id === ME ? 'Você' : state.players[id]?.name ?? 'Jogador');
