import type { Fighter, MatchResult, MatchState, MatchStatus, ModeConfig, OriginStatus, RoundRecord, Side, Status } from './types.ts';
import { other } from './types.ts';
import { energyBounds } from './rules.ts';

/**
 * MULTIPLAYER CONTRACTS (transport-neutral). Not wired to a network yet: there is NO online multiplayer
 * in this build. The local NPC controller uses exactly these views, so the UI and the NPC never see
 * secret data. A future server serialises `PlayerView` per connection.
 */

export interface PlayerPublic {
  id: string; name: string; kind: 'human' | 'npc'; emblem?: number; color?: string;
  life: number; energy: number; hand: Fighter[]; origins: OriginStatus[]; synergies: { id: string; active: boolean }[]; statuses: Status[];
  confirmed: boolean;                 // ONLY a flag for the opponent — never slot/energy before reveal
  roundsWon: number; autoActions: number; afkSuspected: boolean;
}
export interface PlayerView {
  matchId: string; rulesetId: string; engineVersion: string; mode: ModeConfig; status: MatchStatus; round: number; deadline: number | null;
  me: Side; players: Record<Side, PlayerPublic>;
  myPending: { slot: number; energy: number; fury?: boolean } | null;
  bounds: { min: number; max: number; reserve: number };
  rounds: RoundRecord[];              // only resolved rounds (already revealed)
  result?: MatchResult;
  seed?: number;                       // revealed only after the match ends (audit/replay)
  rngLog?: MatchState['rngLog'];
  stateVersion: number;                // monotonic, for reconnection/diffing
  /** V5 PvE boss mechanics (public rule, fixed at creation) */
  mutators?: MatchState['mutators'];
  /** per-match activations so far (derived from revealed rounds only) */
  perMatchUses?: Record<string, number>;
}

export function viewFor(s: MatchState, me: Side): PlayerView {
  const over = ['ko', 'finished', 'rewarded', 'aborted'].includes(s.status);
  const pub = (side: Side): PlayerPublic => {
    const p = s.players[side];
    return { id: p.id, name: p.name, kind: p.kind, emblem: p.emblem, color: p.color, life: p.life, energy: p.energy, hand: p.hand, origins: p.origins,
      synergies: p.synergies, statuses: p.statuses, confirmed: !!s.pending[side], roundsWon: p.roundsWon, autoActions: p.autoActions, afkSuspected: p.consecutiveAuto >= 2 };
  };
  const mp = s.pending[me];
  return {
    matchId: s.matchId, rulesetId: s.rulesetId, engineVersion: s.engineVersion, mode: s.mode, status: s.status, round: s.round, deadline: s.deadline, me,
    players: { [me]: pub(me), [other(me)]: pub(other(me)) } as Record<Side, PlayerPublic>,
    myPending: mp ? { slot: mp.slot, energy: mp.energy, ...(mp.fury ? { fury: true } : {}) } : null,
    bounds: energyBounds(s.players[me].energy, Math.max(1, s.round), s.mode.rounds),
    rounds: s.rounds, result: s.result,
    seed: over ? s.seed : undefined, rngLog: over ? s.rngLog : undefined,
    stateVersion: s.events.length,
    mutators: s.mutators, perMatchUses: s.perMatchUses,
  };
}

/* ------------------------------------------------------------ wire messages (future server) */
export type ClientMsg =
  | { t: 'join'; matchId: string; token: string; lastVersion?: number }            // reconnection: server replies with a full PlayerView
  | { t: 'action'; matchId: string; round: number; actionId: string; slot: number; energy: number; rulesetId: string } // side comes from the authenticated session, never from the client
  | { t: 'ack'; matchId: string; round: number };
export type ServerMsg =
  | { t: 'view'; view: PlayerView }
  | { t: 'opponentConfirmed'; matchId: string; round: number }                       // no content
  | { t: 'reveal'; matchId: string; round: RoundRecord }                               // sent to BOTH only after both locked / timer expired
  | { t: 'error'; code: string; actionId?: string };

/** Server-side guard: rejects malformed client payloads before they reach the engine. */
export function parseClientAction(raw: unknown): ClientMsg | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  if (m.t !== 'action') return null;
  const ok = typeof m.matchId === 'string' && m.matchId.length < 80 && Number.isInteger(m.round) && typeof m.actionId === 'string' && m.actionId.length > 0 && m.actionId.length < 80
    && Number.isInteger(m.slot) && typeof m.energy === 'number' && typeof m.rulesetId === 'string';
  if (!ok) return null;
  // extra fields such as power, attack, life, side or result are ignored by construction
  return { t: 'action', matchId: m.matchId as string, round: m.round as number, actionId: m.actionId as string, slot: m.slot as number, energy: m.energy as number, rulesetId: m.rulesetId as string };
}
