import type { PlayerView } from '@/combat/protocol.ts';
import type { MatchState, Side } from '@/combat/types.ts';
import { api, ApiError } from '@/net/api';

type HostEvent = 'update' | 'opponentConfirmed' | 'reveal' | 'over';

/** Server-computed reward for this account (one-time settlement). */
export interface Settlement {
  campaign?: { encounter: string; chapterReward?: string; regionDone?: string };
  result: 'win' | 'draw' | 'loss' | 'abandon'; credits: number; bonus: number; unitXp: number; orgXp: number;
  levelUps: number[];                                          // organization levels reached (rewards paid by the server)
  units: { unitId: string; level: number; mastery: number; leveledUp: boolean }[];
  tutorialRelic?: string; rp?: { before: number; after: number }; note?: string;
}

/** Mirror a view so the local player is always 'p1' (the Arena screen is written from p1's seat). */
function swap<T>(x: T): T {
  if (x === 'p1') return 'p2' as T; if (x === 'p2') return 'p1' as T;
  if (Array.isArray(x)) return x.map(swap) as T;
  if (x && typeof x === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) o[k === 'p1' ? 'p2' : k === 'p2' ? 'p1' : k] = swap(v);
    return o as T;
  }
  return x;
}

/**
 * REMOTE MATCH HOST — same surface as LocalMatchHost, but every decision happens on the server:
 * the client only polls its own `PlayerView` (opponent's choice hidden until reveal), sends {slot, energy}
 * and tells the server when it finished presenting a round (`/ready`). Reconnection = polling again.
 */
export class RemoteMatchHost {
  readonly matchId: string;
  readonly seed = 0;
  #v: PlayerView;
  #mirror: boolean;
  #listeners = new Set<(e: HostEvent) => void>();
  #busy = false; #lastPoll = 0; #pollMs = 700;
  #errors: string[] | null = null;
  onError: (msg: string) => void = () => {};
  connection: 'ok' | 'reconnecting' = 'ok';

  constructor(view: PlayerView) {
    this.matchId = view.matchId;
    this.#mirror = view.me === 'p2';
    this.#v = this.#norm(view);
  }
  #norm(v: PlayerView): PlayerView { return this.#mirror ? swap(v) : v; }
  on(fn: (e: HostEvent) => void) { this.#listeners.add(fn); return () => { this.#listeners.delete(fn); }; }
  #emit(e: HostEvent) { this.#listeners.forEach((f) => f(e)); }
  view(): PlayerView { return this.#v; }
  get aborted() { return this.#v.status === 'aborted' ? (this.#errors ?? ['Partida cancelada pelo servidor.']) : null; }
  side(): Side { return 'p1'; }
  /** Server-side log only; the client never gets the full state. */
  auditLog(): MatchState | null { return null; }

  #apply(next: PlayerView) {
    const prev = this.#v; const v = this.#norm(next); this.#v = v;
    if (v.stateVersion === prev.stateVersion && v.status === prev.status) return;
    if (!prev.players.p2.confirmed && v.players.p2.confirmed && v.rounds.length === prev.rounds.length) this.#emit('opponentConfirmed');
    if (v.rounds.length > prev.rounds.length) { this.#emit('reveal'); if (v.result) this.#emit('over'); return; }
    this.#emit('update');
  }
  async #call(method: 'GET' | 'POST', sub: string, body?: unknown) {
    try {
      const v = await api<PlayerView>(method, `/api/match/${this.matchId}${sub}`, body);
      this.connection = 'ok'; this.#apply(v); return null;
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) { this.connection = 'reconnecting'; this.#emit('update'); return 'OFFLINE'; }
      const msg = e instanceof ApiError ? e.message : 'Erro inesperado.';
      this.onError(msg); return e instanceof ApiError ? e.code : 'UNEXPECTED';
    }
  }
  /** Poll (timers, opponent, NPC and resolution all run on the server). */
  tick(now: number) {
    if (this.#busy || now - this.#lastPoll < this.#pollMs || this.#v.result) return;
    this.#lastPoll = now; this.#busy = true;
    this.#call('GET', '').finally(() => { this.#busy = false; });
  }
  /** Send my secret choice. Side and ruleset are decided by the server from the session. */
  async submit(slot: number, energy: number, fury = false): Promise<string | null> {
    const actionId = `${this.#v.round}-${slot}-${energy}-${fury ? 'f' : 'n'}-${Math.random().toString(36).slice(2, 8)}`;
    return this.#call('POST', '/action', { matchId: this.matchId, round: this.#v.round, actionId, slot, energy, ...(fury ? { fury: true } : {}), rulesetId: this.#v.rulesetId });
  }
  /** Intro or round presentation finished on this client. */
  startRound(_now?: number) { void this.#call('POST', '/ready'); }
  ack() { /* the server moves the round on when every human side is ready */ }
  async forfeit() { return this.#call('POST', '/forfeit'); }
  async settlement(): Promise<Settlement | null> {
    for (let i = 0; i < 6; i++) {
      try { const r = await api<{ settlement: Settlement | null }>('GET', `/api/match/${this.matchId}/settlement`); if (r.settlement) return r.settlement; } catch { /* retry */ }
      await new Promise((res) => setTimeout(res, 500));
    }
    return null;
  }
}

/** Start a server match against the NPC (deck = 8 owned unitIds). */
export async function startNpcMatch(unitIds: string[], difficulty: string, mode = 'pve-treino') {
  return new RemoteMatchHost(await api<PlayerView>('POST', '/api/match/npc', { deck: unitIds, difficulty, mode }));
}
/** V5 §4: campaign encounter (difficulty decided by the server's content, not the client). */
export async function startCampaignMatch(unitIds: string[], encounter: string) {
  return new RemoteMatchHost(await api<PlayerView>('POST', '/api/campaign/start', { deck: unitIds, encounter }));
}
export async function resumeMatch(matchId: string) {
  return new RemoteMatchHost(await api<PlayerView>('GET', `/api/match/${matchId}`));
}
