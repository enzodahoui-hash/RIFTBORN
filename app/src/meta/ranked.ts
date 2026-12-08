/**
 * 10 — Ranked ladder, tournaments, replays and spectators. Pure. EXPERIMENTAL (META_CONFIG.ranked).
 * Tiers: Escória → Iniciante → Mediano → Avançado → Superior (divisions IV..I) → Mestre, Lenda (continuous points)
 * → Desafiante (Top N among Lenda). Hidden MMR (Elo) drives point swings; visible points never go below the floor.
 * Matches are still LOCAL vs NPC: there is no online matchmaking/server in this repository (no stack ADR).
 */
import { META_CONFIG } from './config.ts';
import type { MatchState, RoundRecord, Side } from '../combat/types.ts';
import { viewFor } from '../combat/protocol.ts';

const R = META_CONFIG.ranked;
export const TIER_IDS = ['escoria', 'iniciante', 'mediano', 'avancado', 'superior', 'mestre', 'lenda', 'desafiante'] as const;
export type TierId = typeof TIER_IDS[number];
export const TIER_NAMES: Record<TierId, string> = { escoria: 'Escória', iniciante: 'Iniciante', mediano: 'Mediano', avancado: 'Avançado', superior: 'Superior', mestre: 'Mestre', lenda: 'Lenda', desafiante: 'Desafiante' };
const DIVS = ['IV', 'III', 'II', 'I'];

export interface RankInfo { tier: TierId; name: string; division?: string; label: string; points: number; toNext: number | null }
/** Visible rank from points (+ leaderboard position for Desafiante). */
export function rankOf(points: number, position?: number): RankInfo {
  const p = Math.max(0, Math.floor(points));
  if (p >= R.lendaAt) {
    if (position !== undefined && position <= R.desafianteTop) return { tier: 'desafiante', name: TIER_NAMES.desafiante, label: `Desafiante #${position}`, points: p, toNext: null };
    return { tier: 'lenda', name: TIER_NAMES.lenda, label: `Lenda · ${p}`, points: p, toNext: null };
  }
  if (p >= R.mestreAt) return { tier: 'mestre', name: TIER_NAMES.mestre, label: `Mestre · ${p}`, points: p, toNext: R.lendaAt - p };
  const d = Math.floor(p / R.pointsPerDivision); // 0..19
  const tier = TIER_IDS[Math.floor(d / 4)]; const division = DIVS[d % 4];
  return { tier, name: TIER_NAMES[tier], division, label: `${TIER_NAMES[tier]} ${division}`, points: p, toNext: R.pointsPerDivision - (p % R.pointsPerDivision) };
}

export interface Rated { mmr: number; points: number }
export const expected = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400));
/** One ranked result. Win: +points (more if the opponent's MMR is higher). Loss: −points (never below the floor). */
export function applyResult(me: Rated, opp: Rated, won: boolean): Rated & { delta: number } {
  const e = expected(me.mmr, opp.mmr);
  const mmr = Math.round(me.mmr + R.mmr.k * ((won ? 1 : 0) - e));
  const swing = Math.round(R.points.mmrSwing * (won ? 1 - e : e) * 2) - R.points.mmrSwing;
  const delta = won ? R.points.win + swing : -(R.points.loss + swing);
  const points = Math.max(R.points.floor, me.points + delta);
  return { mmr, points, delta: points - me.points };
}
export const seasonReset = (r: Rated): Rated => ({ mmr: Math.round(R.mmr.start + (r.mmr - R.mmr.start) * R.seasonReset.keep), points: Math.floor(r.points * R.seasonReset.keep) });

/** Desafiante positions: Lenda-or-above players sorted by points (stable by id). */
export function leaderboard(players: { id: string; points: number }[]): { id: string; points: number; position: number; rank: RankInfo }[] {
  const sorted = [...players].sort((a, b) => b.points - a.points || a.id.localeCompare(b.id));
  let lendaPos = 0;
  return sorted.map((p, i) => { const pos = p.points >= R.lendaAt ? ++lendaPos : undefined; return { ...p, position: i + 1, rank: rankOf(p.points, pos) }; });
}

/* ------------------------------------------------------------------ tournaments: single elimination */
export interface Bracket { size: number; rounds: { a: string | null; b: string | null; winner: string | null }[][] }
/** Standard seeding (1 vs N, 2 vs N-1 …) with byes for missing players. Deterministic from the input order (= seed order). */
export function makeBracket(seeds: string[]): Bracket {
  let size = 1; while (size < seeds.length) size *= 2;
  let order = [1];
  while (order.length < size) order = order.flatMap((x) => [x, order.length * 2 + 1 - x]);
  const at = (n: number) => seeds[n - 1] ?? null;
  const first: Bracket['rounds'][number] = Array.from({ length: size / 2 }, (_, i) => { const a = at(order[2 * i]), b = at(order[2 * i + 1]); return { a, b, winner: a && !b ? a : b && !a ? b : null }; });
  const rounds: Bracket['rounds'] = [first];
  for (let n = size / 4; n >= 1; n /= 2) rounds.push(Array.from({ length: n }, () => ({ a: null, b: null, winner: null })));
  return propagate({ size, rounds });
}
function propagate(b: Bracket): Bracket {
  for (let r = 1; r < b.rounds.length; r++) b.rounds[r].forEach((m, i) => { m.a = b.rounds[r - 1][2 * i].winner; m.b = b.rounds[r - 1][2 * i + 1].winner; });
  return b;
}
export function reportMatch(b: Bracket, round: number, index: number, winner: string): Bracket {
  const c: Bracket = JSON.parse(JSON.stringify(b));
  const m = c.rounds[round][index];
  if (!m || (winner !== m.a && winner !== m.b) || !m.a || !m.b) throw new Error('resultado inválido para esta partida');
  if (m.winner) throw new Error('partida já registrada');
  m.winner = winner;
  return propagate(c);
}
export const champion = (b: Bracket) => b.rounds[b.rounds.length - 1][0].winner;

/* ------------------------------------------------------------------ replays + spectators (no secrets leak) */
export interface Replay { matchId: string; rulesetId: string; seed: number; mode: string; players: Record<Side, string>; rounds: RoundRecord[]; result: MatchState['result'] }
/** Replays exist only for finished matches: during a match the next choices are secret (server-authoritative rule). */
export function buildReplay(s: MatchState): Replay {
  if (!(s.status === 'ko' || s.status === 'finished' || s.status === 'rewarded')) throw new Error('replay disponível só após o fim da partida');
  return { matchId: s.matchId, rulesetId: s.rulesetId, seed: s.seed, mode: s.mode.id, players: { p1: s.players.p1.name, p2: s.players.p2.name }, rounds: s.rounds, result: s.result };
}
/** Spectator: public information only. Built from the p1 view with p1's own pending choice redacted too. */
export function spectatorView(s: MatchState) {
  const { myPending: _drop, me: _me, bounds: _b, ...rest } = viewFor(s, 'p1');
  const confirmed = { p1: !!s.pending.p1, p2: !!s.pending.p2 };
  return { ...rest, confirmed, spectator: true as const };
}
