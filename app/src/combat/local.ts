import type { MatchState, ModeConfig, OwnedUnit, PlayerEntry, Ruleset, Side } from './types.ts';
import { createMatch, resolvePending, startRound, submitAction, ackRound, isOver } from './match.ts';
import { viewFor } from './protocol.ts';
import { decide, type NpcProfile } from './ai.ts';
import { stream } from './rng.ts';

/**
 * LOCAL controller: runs the authoritative engine in-process for matches against NPCs (and headless sims).
 * This is NOT online multiplayer. The NPC only receives its redacted PlayerView.
 */

/** NPC collection: one neutral unit per character of the ruleset (NPCs never get IV/training advantages). */
export function npcCollection(r: Ruleset, prefix = 'npc'): OwnedUnit[] {
  // V4: NPCs use the launch cast; archived legacy characters only when the ruleset has no full official deck (old rulesets).
  const all = Object.keys(r.characters).sort(); const official = all.filter(id => r.characters[id].status === 'oficial');
  return (official.length >= 8 ? official : all).map(id => ({ unitId: `${prefix}-${id}`, characterId: id }));
}

/** Random legal deck (distinct characters, star limit, bans) — uniform over attempts, deterministic per seed. */
export function randomDeck(r: Ruleset, mode: ModeConfig, seed: number, pool: OwnedUnit[]): string[] | null {
  const rs = stream(seed);
  const byChar = new Map<string, OwnedUnit[]>();
  for (const u of pool) if (r.characters[u.characterId] && !u.locked && !mode.bannedCharacters?.includes(u.characterId) && (!mode.allowedCharacters || mode.allowedCharacters.includes(u.characterId)))
    byChar.set(u.characterId, [...(byChar.get(u.characterId) ?? []), u]);
  const chars = [...byChar.keys()].sort();
  if (chars.length < mode.deckSize) return null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const c = [...chars];
    for (let i = c.length - 1; i > 0; i--) { const j = rs.int(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    const pick = c.slice(0, mode.deckSize);
    const stars = pick.reduce((t, id) => t + r.characters[id].stars, 0);
    if (stars <= mode.starLimit) return pick.map(id => { const us = byChar.get(id)!; return us[rs.int(us.length)].unitId; });
  }
  // fallback: cheapest legal combination
  const cheap = [...chars].sort((a, b) => r.characters[a].stars - r.characters[b].stars || a.localeCompare(b)).slice(0, mode.deckSize);
  if (cheap.reduce((t, id) => t + r.characters[id].stars, 0) > mode.starLimit) return null;
  return cheap.map(id => byChar.get(id)![0].unitId);
}

export function npcEntry(r: Ruleset, mode: ModeConfig, seed: number, name = 'NPC'): PlayerEntry | null {
  const collection = npcCollection(r);
  const deck = randomDeck(r, mode, seed, collection);
  return deck ? { id: `npc-${seed}`, name, kind: 'npc', deck, collection } : null;
}

export function npcSubmit(s: MatchState, side: Side, r: Ruleset, prof: NpcProfile, now: number): MatchState {
  if (s.pending[side] || (s.status !== 'selecting' && s.status !== 'waiting')) return s;
  const c = decide(viewFor(s, side), r, prof);
  const res = submitAction(s, { matchId: s.matchId, round: s.round, side, actionId: `npc:${s.matchId}:${s.round}:${side}`, slot: c.slot, energy: c.energy, ...(c.fury ? { fury: true } : {}), rulesetId: s.rulesetId }, now);
  if (res.error) throw new Error(`NPC produced an invalid action: ${res.error}`);
  return res.state;
}

/** Plays a whole match with two NPC policies (headless; used by the simulator, tests and the lab). */
export function playHeadless(o: { matchId: string; seed: number; mode: ModeConfig; ruleset: Ruleset; p1: PlayerEntry; p2: PlayerEntry; npc: Record<Side, NpcProfile>; mutators?: MatchState['mutators'] }): MatchState {
  let s = createMatch({ matchId: o.matchId, seed: o.seed, mode: o.mode, ruleset: o.ruleset, p1: o.p1, p2: o.p2, mutators: o.mutators });
  let t = 0;
  while (!isOver(s)) {
    s = startRound(s, t);
    s = npcSubmit(s, 'p1', o.ruleset, o.npc.p1, t);
    s = npcSubmit(s, 'p2', o.ruleset, o.npc.p2, t);
    s = resolvePending(s, t);
    s = ackRound(s);
    t += 1000;
    if (s.round > o.mode.rounds + 1) throw new Error('match did not terminate');
  }
  return s;
}
