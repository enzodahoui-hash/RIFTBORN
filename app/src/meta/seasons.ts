/**
 * 08 — Seasons, events, community votes and narrative state. Pure.
 * Narrative state (what the player chose/saw) is kept SEPARATE from playable state (cards, balances): a narrative death
 * never removes a card (§08.5). Unique rewards are claimable once per player (§08 "impedir repetição").
 */
import { META_CONFIG } from './config.ts';

const DAY = 86_400_000;
export interface SeasonInfo { index: number; number: number; name: string; start: string; end: string; day: number; daysLeft: number; lengthDays: number }

/** Season for a timestamp: fixed 90-day windows from the configured epoch (UTC). Before the epoch = pre-season (index -1). */
export function seasonAt(now: number, cfg = META_CONFIG.seasons): SeasonInfo {
  const epoch = Date.parse(`${cfg.epoch}T00:00:00Z`);
  const len = cfg.lengthDays * DAY;
  const index = Math.floor((now - epoch) / len);
  const start = epoch + index * len;
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  const day = Math.floor((now - start) / DAY) + 1;
  return { index, number: index + 1, name: index < 0 ? 'Pré-temporada' : cfg.names[index % cfg.names.length], start: iso(start), end: iso(start + len - DAY), day, daysLeft: cfg.lengthDays - day, lengthDays: cfg.lengthDays };
}

/* ------------------------------------------------------------------ events */
export type EventKind = 'chefao' | 'torneio' | 'narrativo' | 'recrutamento' | 'comunitario';
export interface GameEvent { id: string; kind: EventKind; title: string; start: string; end: string; text: string; demo: true }
export type EventPhase = 'futuro' | 'ativo' | 'encerrado';
export function eventPhase(e: Pick<GameEvent, 'start' | 'end'>, now: number): EventPhase {
  const s = Date.parse(`${e.start}T00:00:00Z`), f = Date.parse(`${e.end}T23:59:59Z`);
  return now < s ? 'futuro' : now > f ? 'encerrado' : 'ativo';
}

/* ------------------------------------------------------------------ votes (one vote per eligible player) */
export interface Vote { id: string; question: string; options: { id: string; label: string }[]; opensAt: string; closesAt: string; note: string }
export interface VoteBook { ballots: Record<string, Record<string, string>> } // voteId → playerId → optionId
export type VoteError = 'NOT_ELIGIBLE' | 'ALREADY_VOTED' | 'CLOSED' | 'BAD_OPTION';

export function castVote(book: VoteBook, v: Vote, player: string, optionId: string, orgLevel: number, now: number): { book: VoteBook; error?: VoteError } {
  if (orgLevel < META_CONFIG.votes.minOrgLevel) return { book, error: 'NOT_ELIGIBLE' };
  if (eventPhase({ start: v.opensAt, end: v.closesAt }, now) !== 'ativo') return { book, error: 'CLOSED' };
  if (!v.options.some((o) => o.id === optionId)) return { book, error: 'BAD_OPTION' };
  if (book.ballots[v.id]?.[player]) return { book, error: 'ALREADY_VOTED' };
  return { book: { ballots: { ...book.ballots, [v.id]: { ...(book.ballots[v.id] ?? {}), [player]: optionId } } } };
}
export function tally(book: VoteBook, v: Vote): { optionId: string; label: string; votes: number }[] {
  const b = Object.values(book.ballots[v.id] ?? {});
  return v.options.map((o) => ({ optionId: o.id, label: o.label, votes: b.filter((x) => x === o.id).length }));
}

/* ------------------------------------------------------------------ narrative (personal) + unique rewards */
export interface NarrativeState { choices: Record<string, string>; seen: string[]; claimed: string[] }
export const emptyNarrative = (): NarrativeState => ({ choices: {}, seen: [], claimed: [] });
/** Personal choice: changes only this player's experience (§08.10). Re-choosing is allowed in the archive (replay) only. */
export function choose(n: NarrativeState, sceneId: string, option: string, archiveReplay = false): NarrativeState {
  if (n.choices[sceneId] && !archiveReplay) return n;
  return { ...n, choices: { ...n.choices, [sceneId]: option }, seen: n.seen.includes(sceneId) ? n.seen : [...n.seen, sceneId] };
}
/** A unique reward key can be claimed once; archive replays never re-grant it. */
export function claimUnique(n: NarrativeState, key: string): { state: NarrativeState; granted: boolean } {
  if (n.claimed.includes(key)) return { state: n, granted: false };
  return { state: { ...n, claimed: [...n.claimed, key] }, granted: true };
}
