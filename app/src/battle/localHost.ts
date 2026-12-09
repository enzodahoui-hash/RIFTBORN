import type { MatchState, ModeConfig, PlayerEntry, Side } from '@/combat/types.ts';
import { RULESET } from '@/combat/content.ts';
import { createMatch, startRound, submitAction, expireTimer, resolvePending, ackRound, isOver } from '@/combat/match.ts';
import { viewFor, type PlayerView } from '@/combat/protocol.ts';
import { npcSubmit, npcEntry } from '@/combat/local.ts';
import { freshSeed, hash32 } from '@/combat/rng.ts';
import type { NpcProfile } from '@/combat/ai.ts';

/**
 * LOCAL AUTHORITY — OFFLINE MATCH AGAINST AN NPC. This is NOT online multiplayer.
 * It plays the role a server will play later: it owns the MatchState privately and exposes only the
 * redacted PlayerView for the human side (p1). The UI never reads MatchState, never computes results,
 * and every number it shows comes from this view. In a browser build the player could still read memory
 * (local play is not tamper-proof); competitive integrity requires the future authoritative server.
 */
export interface HostOptions { mode: ModeConfig; player: PlayerEntry; npc: Omit<NpcProfile, 'seed'> & { name: string }; seed?: number }
export type HostEvent = 'update' | 'opponentConfirmed' | 'reveal' | 'over';

export class LocalMatchHost {
  #s: MatchState;
  #npc: NpcProfile;
  #npcAt = 0;
  #listeners = new Set<(e: HostEvent) => void>();
  readonly seed: number;
  readonly matchId: string;
  constructor(o: HostOptions, now: number) {
    this.seed = (o.seed ?? freshSeed()) >>> 0;
    this.matchId = `local-${this.seed.toString(36)}-${now.toString(36)}`;
    const opp = npcEntry(RULESET, o.mode, hash32(this.seed, 9001), o.npc.name);
    if (!opp) throw new Error('Nenhum deck legal possível para o NPC nesta arena.');
    this.#npc = { difficulty: o.npc.difficulty, personality: o.npc.personality, seed: hash32(this.seed, 9002) };
    this.#s = createMatch({ matchId: this.matchId, seed: this.seed, mode: o.mode, ruleset: RULESET, p1: o.player, p2: opp, now });
  }
  on(fn: (e: HostEvent) => void) { this.#listeners.add(fn); return () => { this.#listeners.delete(fn); }; }
  #emit(e: HostEvent) { this.#listeners.forEach(f => f(e)); }
  view(): PlayerView { return viewFor(this.#s, 'p1'); }
  get aborted() { return this.#s.status === 'aborted' ? this.#s.errors : null; }

  /** intro/round_end → selecting. NPC "thinking" delay is cosmetic and independent of the player's action. */
  startRound(now: number) {
    const before = this.#s.status;
    this.#s = startRound(this.#s, now);
    if (this.#s.status !== before) { this.#npcAt = now + 900 + (hash32(this.#npc.seed, this.#s.round) % 2600); this.#emit('update'); }
  }
  /** Human action, sent through the same validation a server would apply. */
  submit(slot: number, energy: number, now: number, fury = false) {
    const s = this.#s;
    const r = submitAction(s, { matchId: s.matchId, round: s.round, side: 'p1', actionId: `p1:${s.matchId}:${s.round}`, slot, energy, ...(fury ? { fury: true } : {}), rulesetId: s.rulesetId }, now);
    if (r.error) return r.error;
    this.#s = r.state; this.#emit('update'); this.#maybeResolve(now);
    return null;
  }
  /** Clock tick: NPC decision, timer expiry (auto-play), resolution. */
  tick(now: number) {
    const s = this.#s;
    if (s.status !== 'selecting' && s.status !== 'waiting') return;
    if (!s.pending.p2 && now >= this.#npcAt) {
      this.#s = npcSubmit(this.#s, 'p2', RULESET, this.#npc, now);
      this.#emit('opponentConfirmed');
    }
    if (s.deadline !== null && now > s.deadline) { this.#s = expireTimer(this.#s, now); this.#emit('update'); }
    this.#maybeResolve(now);
  }
  #maybeResolve(now: number) {
    if (this.#s.status !== 'revealing') return;
    this.#s = resolvePending(this.#s, now);
    this.#emit('reveal');
    if (isOver(this.#s)) this.#emit('over');
  }
  /** Presentation of the round ended. */
  ack() { this.#s = ackRound(this.#s); this.#emit('update'); }
  /** Exposed for audit/replay AFTER the match (seed + full log), never before. */
  auditLog(): MatchState | null { return isOver(this.#s) ? structuredClone(this.#s) : null; }
  side(): Side { return 'p1'; }
}
