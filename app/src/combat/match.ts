import type { Action, EngineError, MatchState, ModeConfig, PlayerEntry, PlayerState, RoundRecord, Ruleset, Side, Fighter } from './types.ts';
import { other } from './types.ts';
import { drawInt } from './rng.ts';
import { buildFighter, computeOrigins, drawHandIndices, energyBounds, synergyStaticActive, validateDeck, describeIssue } from './rules.ts';
import { resolveRound, type RoundInput, type SideInput } from './resolve.ts';

/**
 * MATCH STATE MACHINE (authoritative). Pure functions: (state, input) → new state.
 *  created → validating → drawing → bonuses → intro
 *  → [selecting ⇄ waiting] → revealing → resolving → animating → round_end → selecting …
 *  → ko | finished → rewarded            (aborted: invalid decks)
 * Actions allowed depend on the state; everything else is rejected with an explicit error.
 * The client is never trusted for results, attack, damage, energy, life, draws, rewards or time.
 */
export const ENGINE_VERSION = 'e0.3.0';   // e0.3.0: optional PvE boss mutators (no change when absent)

export interface CreateOpts { matchId: string; seed: number; mode: ModeConfig; ruleset: Ruleset; p1: PlayerEntry; p2: PlayerEntry; now?: number; mutators?: MatchState['mutators'] }

function clone(s: MatchState): MatchState {
  // ruleset and mode are frozen/shared snapshots; everything mutable is copied
  return { ...s, players: structuredClone(s.players), pending: { ...s.pending }, rngLog: [...s.rngLog], seenActionIds: [...s.seenActionIds],
    rounds: [...s.rounds], errors: [...s.errors], perMatchUses: { ...s.perMatchUses }, events: [...s.events] };
}
const ev = (s: MatchState, type: string, detail?: string, at = 0) => { s.events.push({ at, type, detail }); };

export function createMatch(o: CreateOpts): MatchState {
  const blankPlayer = (e: PlayerEntry): PlayerState => ({ id: e.id, name: e.name, kind: e.kind, emblem: e.emblem, color: e.color, life: o.mode.startLife, energy: o.mode.startEnergy,
    deck: [], hand: [], origins: [], synergies: [], statuses: [], autoActions: 0, consecutiveAuto: 0, roundsWon: 0, damageDealt: 0, energySpent: 0 });
  const s: MatchState = {
    matchId: o.matchId, rulesetId: o.ruleset.id, engineVersion: ENGINE_VERSION, mode: o.mode, seed: o.seed >>> 0, rngCounter: 0, rngLog: [],
    status: 'created', round: 0, players: { p1: blankPlayer(o.p1), p2: blankPlayer(o.p2) }, pending: { p1: null, p2: null }, seenActionIds: [], rounds: [],
    errors: [], ruleset: o.ruleset, perMatchUses: {}, events: [], rewardsGranted: false, deadline: null,
    ...(o.mutators && (o.mutators.p1 || o.mutators.p2) ? { mutators: o.mutators } : {}),
  };
  ev(s, 'created', o.matchId, o.now);
  // validating
  s.status = 'validating';
  const names = (id: string) => o.ruleset.characters[id]?.name ?? id;
  for (const side of ['p1', 'p2'] as Side[]) {
    const e = side === 'p1' ? o.p1 : o.p2;
    const rep = validateDeck(e.deck, e.collection, o.mode, o.ruleset);
    if (!rep.ok) s.errors.push(...rep.issues.map(i => `${side}: ${describeIssue(i, names)}`));
    else s.players[side].deck = rep.units.map((u, i) => buildFighter(u, i, o.ruleset, o.mode));
  }
  if (s.errors.length) { s.status = 'aborted'; ev(s, 'aborted', s.errors.join(' | '), o.now); return s; }
  // drawing (authoritative RNG, logged)
  s.status = 'drawing';
  for (const side of ['p1', 'p2'] as Side[]) {
    const p = s.players[side];
    const idx = drawHandIndices(s, p.deck.length, o.mode.handSize, `hand:${side}`);
    p.hand = idx.map((d, slot) => ({ ...p.deck[d], slot }));
    ev(s, 'hand', `${side}:${p.hand.map(f => f.characterId).join(',')}`, o.now);
  }
  // bonuses (composition-based, persistent)
  s.status = 'bonuses';
  for (const side of ['p1', 'p2'] as Side[]) {
    const p = s.players[side];
    p.origins = computeOrigins(p.hand, o.ruleset);
    p.synergies = o.ruleset.synergies.filter(x => x.scope === 'hand' || x.scope === 'deck').map(x => ({ id: x.id, active: synergyStaticActive(x, p.deck, p.hand) }));
  }
  s.status = 'intro';
  return s;
}

/** intro | round_end → selecting (new round). Starts the authoritative timer. */
export function startRound(prev: MatchState, now: number): MatchState {
  if (prev.status !== 'intro' && prev.status !== 'round_end') return prev;
  const s = clone(prev);
  s.round += 1; s.status = 'selecting'; s.pending = { p1: null, p2: null };
  s.deadline = now + s.mode.decisionSeconds * 1000;
  ev(s, 'round', String(s.round), now);
  return s;
}

export interface SubmitResult { state: MatchState; error?: EngineError; idempotent?: boolean }

/** Validates and locks a secret choice. Duplicate actionId ⇒ idempotent success (no double consumption). */
export function submitAction(prev: MatchState, a: Action, now: number): SubmitResult {
  const fail = (error: EngineError): SubmitResult => ({ state: prev, error });
  if (a.matchId !== prev.matchId) return fail('WRONG_MATCH');
  if (a.side !== 'p1' && a.side !== 'p2') return fail('BAD_SIDE');
  if (prev.seenActionIds.includes(a.actionId)) {
    const p = prev.pending[a.side];
    // a retransmission must be byte-identical; same id with different content is a conflict (replay/tamper)
    return p && p.actionId === a.actionId && p.slot === a.slot && p.energy === a.energy && !!p.fury === !!a.fury ? { state: prev, idempotent: true } : fail('DUPLICATE_ACTION');
  }
  if (['ko', 'finished', 'rewarded', 'aborted'].includes(prev.status)) return fail('MATCH_OVER');
  if (prev.status !== 'selecting' && prev.status !== 'waiting') return fail('WRONG_STATE');
  if (a.round !== prev.round) return fail('WRONG_ROUND');
  if (a.rulesetId !== prev.rulesetId) return fail('RULESET_MISMATCH');
  if (prev.pending[a.side]) return fail('ALREADY_CONFIRMED');
  if (!a.auto && prev.deadline !== null && now > prev.deadline) return fail('TIMER_EXPIRED');
  const p = prev.players[a.side];
  if (!Number.isInteger(a.slot) || a.slot < 0 || a.slot >= p.hand.length) return fail('BAD_SLOT');
  if (p.hand[a.slot].used) return fail('CARD_USED');
  if (typeof a.energy !== 'number' || !Number.isFinite(a.energy)) return fail('BAD_ENERGY');
  if (!Number.isInteger(a.energy)) return fail('NOT_INTEGER');
  if (a.energy < 1) return fail('ENERGY_ZERO');
  if (a.fury !== undefined && typeof a.fury !== 'boolean') return fail('BAD_FURY');
  if (a.fury && !prev.mode.fury) return fail('NO_FURY');
  const total = a.energy + (a.fury ? prev.mode.fury!.cost : 0);
  const b = energyBounds(p.energy, prev.round, prev.mode.rounds);
  if (total > p.energy) return fail('BAD_ENERGY');
  if (total > b.max) return fail('ENERGY_RESERVE');
  const s = clone(prev);
  s.pending[a.side] = { actionId: a.actionId, slot: a.slot, energy: a.energy, auto: !!a.auto, at: now, ...(a.fury ? { fury: true } : {}) };
  s.seenActionIds.push(a.actionId);
  const sp = s.players[a.side];
  if (a.auto) { sp.autoActions += 1; sp.consecutiveAuto += 1; ev(s, 'auto', `${a.side}:r${s.round}`, now); }
  else sp.consecutiveAuto = 0;
  ev(s, 'confirm', a.side, now);
  s.status = s.pending.p1 && s.pending.p2 ? 'revealing' : 'waiting';
  return { state: s };
}

/** Timeout policy (§22): simple, never better than active play: weakest available card, minimum energy. */
export function autoChoice(s: MatchState, side: Side): { slot: number; energy: number } {
  const hand = s.players[side].hand.filter(f => !f.used);
  const pick = [...hand].sort((a, b) => a.basePower - b.basePower || a.slot - b.slot)[0];
  return { slot: pick.slot, energy: 1 };
}
/** Applies automatic actions for every side that has not confirmed (server calls this when the deadline passes). */
export function expireTimer(prev: MatchState, now: number): MatchState {
  if ((prev.status !== 'selecting' && prev.status !== 'waiting') || prev.deadline === null || now <= prev.deadline) return prev;
  let s = prev;
  for (const side of ['p1', 'p2'] as Side[]) if (!s.pending[side]) {
    const c = autoChoice(s, side);
    s = submitAction(s, { matchId: s.matchId, round: s.round, side, actionId: `auto:${s.matchId}:${s.round}:${side}`, slot: c.slot, energy: c.energy, rulesetId: s.rulesetId, auto: true }, now).state;
  }
  return s;
}

export function sideInput(s: MatchState, side: Side, slot: number, invested: number, fury = false): SideInput {
  const p = s.players[side];
  const furyCost = fury && s.mode.fury ? s.mode.fury.cost : 0;
  const last = s.rounds[s.rounds.length - 1];
  return {
    fighter: p.hand[slot], invested, fury: furyCost > 0, energyLeft: p.energy - invested - furyCost, life: p.life, hand: p.hand, deck: p.deck,
    usedChars: p.hand.filter(f => f.used).map(f => f.characterId),
    prevResult: last ? (last.winner === side ? 'win' : 'lose') : undefined,
    origins: p.origins, synergies: p.synergies, statuses: p.statuses,
  };
}

/** Steps 3–20 for the locked round. Exactly once per round (status guard ⇒ no double resolution). */
export function resolvePending(prev: MatchState, now = 0): MatchState {
  if (prev.status !== 'revealing' || !prev.pending.p1 || !prev.pending.p2) return prev;
  const s = clone(prev);
  s.status = 'resolving';
  const startCounter = s.rngLog.length;
  // 3 initiative: re-drawn every round, never alternated, not used to order choices
  const roll = drawInt(s, 2, 'initiative', `r${s.round}`);
  const initiative: Side = roll === 0 ? 'p1' : 'p2';
  // 4 consume energy (validated again, defensively)
  const a1 = s.pending.p1!, a2 = s.pending.p2!;
  const inp: RoundInput = {
    round: s.round, mode: s.mode, ruleset: s.ruleset, initiative, perMatchUses: s.perMatchUses, mutators: s.mutators,
    sides: { p1: sideInput(s, 'p1', a1.slot, a1.energy, !!a1.fury), p2: sideInput(s, 'p2', a2.slot, a2.energy, !!a2.fury) },
    roll: (p, ctx) => drawInt(s, 10000, 'chance', ctx) < Math.round(p * 10000),
  };
  const lifeBefore = { p1: s.players.p1.life, p2: s.players.p2.life }, energyBefore = { p1: s.players.p1.energy, p2: s.players.p2.energy };
  // 5–18
  const out = resolveRound(inp);
  for (const [k, v] of Object.entries(out.uses)) s.perMatchUses[k] = (s.perMatchUses[k] ?? 0) + v;
  for (const side of ['p1', 'p2'] as Side[]) {
    const p = s.players[side];
    p.energySpent += s.pending[side]!.energy + (s.pending[side]!.fury && s.mode.fury ? s.mode.fury.cost : 0);
    p.life = out.lifeAfter[side]; p.energy = out.energyAfter[side]; p.statuses = out.statusesAfter[side];
    // 19 mark used
    const f = p.hand[s.pending[side]!.slot]; f.used = true; f.usedRound = s.round;
  }
  s.players[out.winner].roundsWon += 1;
  s.players[out.winner].damageDealt += Math.min(out.damage, lifeBefore[other(out.winner)]);
  const rec: RoundRecord = {
    round: s.round, initiative, initiativeRoll: roll,
    actions: { p1: { slot: a1.slot, energy: a1.energy, auto: a1.auto, actionId: a1.actionId, ...(a1.fury ? { fury: true } : {}) }, p2: { slot: a2.slot, energy: a2.energy, auto: a2.auto, actionId: a2.actionId, ...(a2.fury ? { fury: true } : {}) } },
    calc: out.calc, winner: out.winner, tieBreak: out.tieBreak, damage: out.damage,
    lifeBefore, lifeAfter: out.lifeAfter, energyBefore, energyAfter: out.energyAfter,
    modifiers: out.modifiers, rolls: s.rngLog.slice(startCounter), koAfterDamage: out.koAfterDamage, koAfterEffects: out.koAfterEffects,
  };
  s.rounds.push(rec);
  s.pending = { p1: null, p2: null }; s.deadline = null;
  ev(s, 'resolved', `r${s.round}:${out.winner}`, now);
  // 15/17 KO, 20 advance or finish
  const l1 = s.players.p1.life, l2 = s.players.p2.life;
  if (l1 === 0 && l2 === 0) { s.result = { outcome: 'draw', reason: 'simultaneous_ko' }; s.status = 'ko'; }
  else if (l1 === 0 || l2 === 0) { s.result = { outcome: 'win', winner: l1 === 0 ? 'p2' : 'p1', reason: 'ko' }; s.status = 'ko'; }
  else if (s.round >= s.mode.rounds) { s.result = finalResult(s); s.status = 'finished'; }
  else s.status = 'animating';
  if (s.result) ev(s, 'result', `${s.result.outcome}:${s.result.winner ?? '-'}:${s.result.reason}`, now);
  return s;
}

/** After the 4th round: more life → more energy left → official draw. */
export function finalResult(s: MatchState): MatchState['result'] {
  const { p1, p2 } = s.players;
  if (p1.life !== p2.life) return { outcome: 'win', winner: p1.life > p2.life ? 'p1' : 'p2', reason: 'life' };
  if (p1.energy !== p2.energy) return { outcome: 'win', winner: p1.energy > p2.energy ? 'p1' : 'p2', reason: 'energy' };
  return { outcome: 'draw', reason: 'draw' };
}

/** Presentation finished (UI) → next round can start. Never changes numbers. */
export function ackRound(prev: MatchState): MatchState {
  if (prev.status !== 'animating') return prev;
  const s = clone(prev); s.status = 'round_end'; return s;
}

export function isOver(s: MatchState) { return s.status === 'ko' || s.status === 'finished' || s.status === 'rewarded' || s.status === 'aborted'; }
export const available = (f: Fighter[]) => f.filter(x => !x.used);
