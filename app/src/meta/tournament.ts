/**
 * V5 §6 tournaments, pure rules (no I/O, no clock, no RNG): free single elimination for 8 or 16 players, each pairing a
 * best-of-3 series of real PvP games. Prizes 500/250/100 (champion / runner-up / semifinalists) are PROVISIONAL and paid
 * by the server, at most once per account per ISO week, only to players who actually played at least one game.
 */
import { makeBracket, reportMatch, champion, type Bracket } from './ranked.ts';

export const TOURN = {
  version: 'tourn-0.1.0-exp',
  sizes: [8, 16] as const,
  winsNeeded: 2,            // best of 3
  maxGames: 5,              // draws do not count; after 5 games the series is decided by wins, then by seed
  walkoverMs: 10 * 60_000,  // a player who does not check in within 10 min of the game opening loses it by W.O.
  mode: 'imperial',
  prizes: { 1: 500, 2: 250, 3: 100 } as Record<1 | 2 | 3, number>,
  provisional: true,
};

export interface TPlayer { id: string; name: string; deck: string[]; mmr: number; seed?: number }
export interface Series {
  key: string; round: number; index: number; a: string; b: string;
  winsA: number; winsB: number; games: { matchId: string; winner: string | null }[];
  ready: string[]; openedAt: number; current?: string;
  done?: { winner: string; wo?: 'checkin' | 'noshow' | 'deck' };
}
export interface TournDoc {
  v: 1; id: string; size: 8 | 16; status: 'open' | 'running' | 'done'; createdAt: number; startedAt?: number; finishedAt?: number;
  players: TPlayer[]; bracket?: Bracket; series: Record<string, Series>;
  placements?: { acc: string; place: 1 | 2 | 3 }[];
  prizes?: { acc: string; place: 1 | 2 | 3; credits: number; paid: boolean; reason?: string }[];
}
export type TErr = 'NOT_OPEN' | 'FULL' | 'ALREADY_IN' | 'NOT_IN' | 'NOT_RUNNING' | 'NO_SERIES' | 'SERIES_DONE' | 'BAD_SIZE';

export const emptyTourn = (id: string, size: 8 | 16, now: number): TournDoc => ({ v: 1, id, size, status: 'open', createdAt: now, players: [], series: {} });

export function join(t: TournDoc, p: TPlayer): TErr | null {
  if (t.status !== 'open') return 'NOT_OPEN';
  if (t.players.some((x) => x.id === p.id)) return 'ALREADY_IN';
  if (t.players.length >= t.size) return 'FULL';
  t.players.push(p); return null;
}
export function leave(t: TournDoc, acc: string): TErr | null {
  if (t.status !== 'open') return 'NOT_OPEN';
  if (!t.players.some((x) => x.id === acc)) return 'NOT_IN';
  t.players = t.players.filter((x) => x.id !== acc); return null;
}
/** `order` = account ids, best seed first (the server sorts by MMR and breaks ties with its CSPRNG). */
export function start(t: TournDoc, order: string[], now: number) {
  if (t.status !== 'open' || t.players.length !== t.size) throw new Error('torneio não está completo');
  order.forEach((id, i) => { const p = t.players.find((x) => x.id === id); if (p) p.seed = i + 1; });
  t.bracket = makeBracket(order); t.status = 'running'; t.startedAt = now;
  openSeries(t, now);
}
const seedOf = (t: TournDoc, acc: string) => t.players.find((p) => p.id === acc)?.seed ?? 999;
export function openSeries(t: TournDoc, now: number) {
  t.bracket!.rounds.forEach((r, ri) => r.forEach((m, i) => {
    const key = `${ri}-${i}`;
    if (m.a && m.b && !m.winner && !t.series[key]) t.series[key] = { key, round: ri, index: i, a: m.a, b: m.b, winsA: 0, winsB: 0, games: [], ready: [], openedAt: now };
  }));
}
/** The open series of a player (at most one at a time in single elimination). */
export const seriesOf = (t: TournDoc, acc: string) => Object.values(t.series).find((s) => !s.done && (s.a === acc || s.b === acc));

export function checkIn(t: TournDoc, acc: string): { err: TErr } | { series: Series; bothReady: boolean } {
  if (t.status !== 'running') return { err: 'NOT_RUNNING' };
  const s = seriesOf(t, acc); if (!s) return { err: 'NO_SERIES' };
  if (!s.ready.includes(acc)) s.ready.push(acc);
  return { series: s, bothReady: !s.current && s.ready.includes(s.a) && s.ready.includes(s.b) };
}
function decide(t: TournDoc, s: Series, winner: string, now: number, wo?: 'checkin' | 'noshow' | 'deck') {
  s.done = { winner, ...(wo ? { wo } : {}) }; s.current = undefined;
  t.bracket = reportMatch(t.bracket!, s.round, s.index, winner);
  const champ = champion(t.bracket);
  if (champ) finish(t, now); else openSeries(t, now);
}
/** A game finished (winner = account id, or null for a draw / no result). */
export function recordGame(t: TournDoc, matchId: string, winner: string | null, now: number): Series | null {
  const s = Object.values(t.series).find((x) => x.current === matchId);
  if (!s || s.done) return null;
  s.games.push({ matchId, winner }); s.current = undefined; s.ready = []; s.openedAt = now;
  if (winner === s.a) s.winsA++; else if (winner === s.b) s.winsB++;
  if (s.winsA >= TOURN.winsNeeded) decide(t, s, s.a, now);
  else if (s.winsB >= TOURN.winsNeeded) decide(t, s, s.b, now);
  else if (s.games.length >= TOURN.maxGames) decide(t, s, s.winsA > s.winsB ? s.a : s.winsB > s.winsA ? s.b : (seedOf(t, s.a) < seedOf(t, s.b) ? s.a : s.b), now);
  return s;
}
/** A player could not start a game (deck no longer valid): that player loses the series. */
export function forfeitSeries(t: TournDoc, acc: string, now: number) {
  const s = seriesOf(t, acc); if (!s || s.current) return;
  decide(t, s, s.a === acc ? s.b : s.a, now, 'deck');
}
/** W.O. for series whose game did not start in time. Returns the series decided. */
export function walkovers(t: TournDoc, now: number): Series[] {
  if (t.status !== 'running') return [];
  const out: Series[] = [];
  for (const s of Object.values(t.series)) {
    if (s.done || s.current || now - s.openedAt < TOURN.walkoverMs) continue;
    const ra = s.ready.includes(s.a), rb = s.ready.includes(s.b);
    if (ra && rb) continue;                       // both checked in: the server starts the game, never a W.O.
    if (ra || rb) decide(t, s, ra ? s.a : s.b, now, 'checkin');
    else decide(t, s, seedOf(t, s.a) < seedOf(t, s.b) ? s.a : s.b, now, 'noshow');
    out.push(s);
    if (t.status !== 'running') break;
  }
  return out;
}
export function finish(t: TournDoc, now: number) {
  const b = t.bracket!; const last = b.rounds.length - 1;
  const final = b.rounds[last][0];
  const runner = final.winner === final.a ? final.b : final.a;
  const semis = b.rounds[last - 1].map((m) => (m.winner === m.a ? m.b : m.a)).filter((x): x is string => !!x);
  t.placements = [{ acc: final.winner!, place: 1 }, ...(runner ? [{ acc: runner, place: 2 as const }] : []), ...semis.map((acc) => ({ acc, place: 3 as const }))];
  t.status = 'done'; t.finishedAt = now;
}
/** Did this account play at least one real game (not only W.O.)? */
export const playedGames = (t: TournDoc, acc: string) => Object.values(t.series).reduce((n, s) => n + (s.a === acc || s.b === acc ? s.games.length : 0), 0);

export function publicView(t: TournDoc, viewer: string) {
  const name = (id: string | null) => (id ? t.players.find((p) => p.id === id)?.name ?? '?' : null);
  const mine = seriesOf(t, viewer);
  return {
    id: t.id, size: t.size, status: t.status, createdAt: t.createdAt, startedAt: t.startedAt ?? null, finishedAt: t.finishedAt ?? null,
    players: t.players.map((p) => ({ name: p.name, seed: p.seed ?? null, me: p.id === viewer })),   // decks and MMR never leave the server
    joined: t.players.some((p) => p.id === viewer),
    rounds: (t.bracket?.rounds ?? []).map((r, ri) => r.map((m, i) => {
      const s = t.series[`${ri}-${i}`];
      return { a: name(m.a), b: name(m.b), winner: name(m.winner), score: s ? [s.winsA, s.winsB] : null, wo: s?.done?.wo ?? null, live: !!s?.current, mine: !!s && (s.a === viewer || s.b === viewer) };
    })),
    mySeries: mine ? { opponent: name(mine.a === viewer ? mine.b : mine.a), score: mine.a === viewer ? [mine.winsA, mine.winsB] : [mine.winsB, mine.winsA], checkedIn: mine.ready.includes(viewer), opponentCheckedIn: mine.ready.includes(mine.a === viewer ? mine.b : mine.a), matchId: mine.current ?? null, deadline: mine.current ? null : mine.openedAt + TOURN.walkoverMs, games: mine.games.length } : null,
    placements: (t.placements ?? []).map((p) => ({ name: name(p.acc), place: p.place, me: p.acc === viewer })),
    prizes: (t.prizes ?? []).filter((p) => p.acc === viewer).map(({ acc: _a, ...p }) => p),
    rules: { bestOf: 3, walkoverMinutes: TOURN.walkoverMs / 60_000, prizes: TOURN.prizes, provisional: TOURN.provisional, version: TOURN.version },
  };
}
