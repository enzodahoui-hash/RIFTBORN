/**
 * Server match runtime (ADR 0010). The engine in src/combat is pure; this module owns timers, persistence, NPC turns,
 * the PvP queue, reconnection and ONE-TIME settlement. Clients only ever receive `viewFor(state, theirSide)`:
 * the opponent's choice is never sent before both sides are locked (or the timer auto-plays).
 */
import { randomInt, randomUUID } from 'node:crypto';
import { type Db, auditLog } from './db.ts';
import type { World } from './econ.ts';
import { ctx } from './econ.ts';
import { RULESET, RULESETS } from '../src/combat/content.ts';
import { MODES } from '../src/combat/modes.ts';
import { createMatch, startRound, submitAction, expireTimer, resolvePending, ackRound, isOver } from '../src/combat/match.ts';
import { viewFor, type PlayerView } from '../src/combat/protocol.ts';
import { npcEntry, npcSubmit } from '../src/combat/local.ts';
import { computeRewards } from '../src/combat/rewards.ts';
import type { NpcProfile, Difficulty } from '../src/combat/ai.ts';
import type { MatchState, OwnedUnit, PlayerEntry, Side } from '../src/combat/types.ts';
import { grantMatchReward, grantLevelReward, type MatchKind } from '../src/economy/inventory.ts';
import { levelFromXp } from '../src/meta/progression.ts';
import { getDoc, putDoc, eloUpdate, type Progress } from './players.ts';

export class MatchError extends Error { code: string; constructor(code: string, msg?: string) { super(msg ?? code); this.code = code; } }
const DIFFS: Difficulty[] = ['facil', 'normal', 'dificil', 'especialista'];
interface Live { id: string; kind: MatchKind; p1: string; p2: string; npc?: NpcProfile; difficulty: string; state: MatchState; settled: boolean }
interface QueueEntry { account: string; name: string; deck: string[]; mmr: number; since: number; mode: string; kind: 'casual' | 'ranqueada' }

export class Matches {
  private live = new Map<string, Live>();
  private queue: QueueEntry[] = [];
  private db: Db; private world: World; private clock: () => number;
  constructor(db: Db, world: World, clock: () => number = Date.now) { this.db = db; this.world = world; this.clock = clock; }

  /** The account's units as engine OwnedUnits. IVs stay NEUTRAL in combat until the IV→combat curve is approved (V4 §6 pendente). */
  collectionOf(account: string): OwnedUnit[] {
    return Object.values(this.world.state.units).filter((u) => u.owner === account && !u.destroyed)
      .map((u) => ({ unitId: u.id, characterId: u.characterId, locked: u.locks.some((l) => l === 'listing' || l === 'auction' || l === 'trade') }));
  }
  private entry(account: string, deck: unknown): PlayerEntry {
    if (!Array.isArray(deck) || deck.length !== 8 || deck.some((x) => typeof x !== 'string' || x.length > 80)) throw new MatchError('BAD_DECK', 'O deck precisa de 8 unidades.');
    const name = this.world.state.players[account]?.name ?? 'Jogador';
    return { id: account, name, kind: 'human', deck: deck as string[], collection: this.collectionOf(account) };
  }

  /* ------------------------------------------------------------------ persistence */
  private save(m: Live) {
    const { ruleset: _r, ...rest } = m.state;
    const status = isOver(m.state) ? 'over' : 'live';
    this.db.prepare(`INSERT INTO matches (id, kind, p1, p2, mode, ruleset, status, state, result, created_at, updated_at, settled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET status = excluded.status, state = excluded.state, result = excluded.result, updated_at = excluded.updated_at, settled = excluded.settled`)
      .run(m.id, m.kind, m.p1, m.p2, m.state.mode.id, m.state.rulesetId, status, JSON.stringify({ ...rest, meta: { npc: m.npc, difficulty: m.difficulty } }), m.state.result ? JSON.stringify(m.state.result) : null, this.clock(), this.clock(), m.settled ? 1 : 0);
  }
  private load(id: string): Live | undefined {
    const hit = this.live.get(id); if (hit) return hit;
    const r = this.db.prepare('SELECT * FROM matches WHERE id = ?').get(id) as { id: string; kind: MatchKind; p1: string; p2: string; ruleset: string; state: string; settled: number } | undefined;
    if (!r) return undefined;
    const raw = JSON.parse(r.state) as MatchState & { meta: { npc?: NpcProfile; difficulty: string } };
    const ruleset = RULESETS[r.ruleset]; if (!ruleset) throw new MatchError('RULESET_GONE');
    const { meta, ...st } = raw;
    const m: Live = { id: r.id, kind: r.kind, p1: r.p1, p2: r.p2, npc: meta.npc, difficulty: meta.difficulty, state: { ...(st as MatchState), ruleset }, settled: !!r.settled };
    this.live.set(id, m);
    return m;
  }

  /* ------------------------------------------------------------------ lifecycle */
  startNpc(account: string, deck: unknown, difficulty: unknown, modeId: unknown = 'pve-treino'): PlayerView {
    const diff = DIFFS.includes(difficulty as Difficulty) ? (difficulty as Difficulty) : 'normal';
    const mode = MODES[typeof modeId === 'string' && MODES[modeId]?.kind === 'pve' ? modeId : 'pve-treino'];
    const me = this.entry(account, deck);
    const seed = randomInt(0, 0x7fffffff);
    const npc = npcEntry(RULESET, mode, seed, 'Rival NPC'); if (!npc) throw new MatchError('NPC_DECK');
    const id = `m_${randomUUID()}`;
    const state = createMatch({ matchId: id, seed, mode, ruleset: RULESET, p1: me, p2: npc, now: this.clock() });
    if (state.status === 'aborted') throw new MatchError('BAD_DECK', state.errors.join(' | '));
    const m: Live = { id, kind: 'npc', p1: account, p2: npc.id, npc: { difficulty: diff, personality: 'equilibrada', seed }, difficulty: diff, state, settled: false };
    this.live.set(id, m);
    this.advance(m);
    auditLog(this.db, account, 'match.start_npc', { id, diff });
    return viewFor(m.state, 'p1');
  }

  /** Skill matchmaking: pairs with the closest MMR in the same mode; window widens 50 MMR per 5 s waited. */
  enqueue(account: string, deck: unknown, kind: unknown = 'casual', modeId: unknown = 'imperial'): { status: 'queued' } | { status: 'matched'; matchId: string } {
    const k = kind === 'ranqueada' ? 'ranqueada' : 'casual';
    const mode = typeof modeId === 'string' && MODES[modeId]?.kind === 'pvp' ? modeId : 'imperial';
    const e = this.entry(account, deck);
    const probe = createMatch({ matchId: 'probe', seed: 1, mode: MODES[mode], ruleset: RULESET, p1: e, p2: e, now: 0 });   // deck validation only
    if (probe.status === 'aborted') throw new MatchError('BAD_DECK', probe.errors.join(' | '));
    if (this.activeFor(account)) throw new MatchError('IN_MATCH', 'Você já está em uma partida.');
    this.queue = this.queue.filter((q) => q.account !== account);
    const mmr = getDoc(this.db, account, 'rating').mmr;
    const now = this.clock();
    const window = (q: QueueEntry) => 100 + Math.floor((now - q.since) / 5000) * 50;
    const opp = this.queue.filter((q) => q.mode === mode && q.kind === k && Math.abs(q.mmr - mmr) <= window(q))
      .sort((a, b) => Math.abs(a.mmr - mmr) - Math.abs(b.mmr - mmr))[0];
    if (!opp) { this.queue.push({ account, name: e.name, deck: e.deck, mmr, since: now, mode, kind: k }); return { status: 'queued' }; }
    this.queue = this.queue.filter((q) => q !== opp);
    const seed = randomInt(0, 0x7fffffff); const id = `m_${randomUUID()}`;
    const p1 = { ...this.entry(opp.account, opp.deck) };
    const state = createMatch({ matchId: id, seed, mode: MODES[mode], ruleset: RULESET, p1, p2: e, now });
    if (state.status === 'aborted') throw new MatchError('BAD_DECK', state.errors.join(' | '));
    const m: Live = { id, kind: k, p1: opp.account, p2: account, difficulty: 'pvp', state, settled: false };
    this.live.set(id, m); this.advance(m);
    auditLog(this.db, account, 'match.start_pvp', { id, kind: k, vs: opp.account });
    return { status: 'matched', matchId: id };
  }
  leaveQueue(account: string) { this.queue = this.queue.filter((q) => q.account !== account); }
  queueStatus(account: string) {
    const q = this.queue.find((x) => x.account === account);
    const active = this.activeFor(account);
    return { queued: !!q, since: q?.since ?? null, matchId: active?.id ?? null, waiting: this.queue.length };
  }
  activeFor(account: string): Live | undefined {
    for (const m of this.live.values()) if (!isOver(m.state) && (m.p1 === account || m.p2 === account)) return m;
    const r = this.db.prepare("SELECT id FROM matches WHERE status = 'live' AND (p1 = ? OR p2 = ?) ORDER BY created_at DESC LIMIT 1").get(account, account) as { id: string } | undefined;
    return r ? this.load(r.id) : undefined;
  }

  private sideOf(m: Live, account: string): Side { if (m.p1 === account) return 'p1'; if (m.p2 === account) return 'p2'; throw new MatchError('NOT_PARTICIPANT'); }

  /** Reconnection = fetch the full current view at any time (state is persisted after every change). */
  view(account: string, matchId: string): PlayerView {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const side = this.sideOf(m, account);
    this.advance(m);
    return viewFor(m.state, side);
  }

  /** Spectator view: only resolved rounds and public data; never pending choices (V4 §13). */
  spectate(matchId: string) {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const v = viewFor(m.state, 'p1');
    return { ...v, myPending: null, me: null, bounds: null };
  }

  act(account: string, matchId: string, raw: unknown): PlayerView {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const side = this.sideOf(m, account);
    this.advance(m);
    const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    if (!Number.isInteger(a.round) || !Number.isInteger(a.slot) || typeof a.energy !== 'number' || typeof a.actionId !== 'string' || a.actionId.length < 1 || a.actionId.length > 64) throw new MatchError('BAD_ACTION');
    // side and rulesetId come from the server, never from the client
    const r = submitAction(m.state, { matchId, round: a.round as number, side, actionId: `${side}:${a.actionId}`, slot: a.slot as number, energy: a.energy as number, rulesetId: m.state.rulesetId }, this.clock());
    if (r.error) throw new MatchError(r.error);
    m.state = r.state;
    this.advance(m);
    return viewFor(m.state, side);
  }

  forfeit(account: string, matchId: string): PlayerView {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const side = this.sideOf(m, account);
    if (!isOver(m.state)) {
      const s = structuredClone({ ...m.state, ruleset: undefined }) as unknown as MatchState; s.ruleset = m.state.ruleset;
      s.result = { outcome: 'win', winner: side === 'p1' ? 'p2' : 'p1', reason: 'forfeit' } as MatchState['result'];
      s.status = 'finished'; s.events.push({ at: this.clock(), type: 'forfeit', detail: side });
      m.state = s; this.advance(m);
    }
    return viewFor(m.state, side);
  }

  /** Drives the state machine as far as the server can without player input; persists; settles once. */
  advance(m: Live) {
    const now = this.clock();
    for (let guard = 0; guard < 20; guard++) {
      const s = m.state; let n = s;
      if (s.status === 'intro' || s.status === 'round_end') n = startRound(s, now);
      else if (s.status === 'selecting' || s.status === 'waiting') {
        if (m.npc && !s.pending.p2) n = npcSubmit(s, 'p2', s.ruleset, m.npc, now);
        else if (s.deadline !== null && now > s.deadline) n = expireTimer(s, now);
      } else if (s.status === 'revealing') n = resolvePending(s, now);
      else if (s.status === 'animating') n = ackRound(s);   // presentation happens on the client from the round record
      if (n === s) break;
      m.state = n;
    }
    if (isOver(m.state) && !m.settled) this.settle(m);
    else this.save(m);
  }

  /** One-time settlement: rewards (economy faucet, keyed per match+player), XP/levels, rating. Atomic with the match row. */
  private settle(m: Live) {
    const res = m.state.result;
    const humans: [Side, string][] = m.kind === 'npc' ? [['p1', m.p1]] : [['p1', m.p1], ['p2', m.p2]];
    // Anti-farm / anti win-trading: a forfeit before 2 resolved rounds settles with NO rewards and NO rating change;
    // the player who forfeits never receives rewards.
    const forfeit = (res?.reason as string) === 'forfeit';
    const early = forfeit && m.state.rounds.length < 2;
    const aborted = m.state.status === 'aborted' || !res || early;
    const forfeiter = forfeit ? (res!.winner === 'p1' ? m.p2 : m.p1) : null;
    const outcomes: Record<string, 'win' | 'draw' | 'loss'> = {};
    for (const [side, acc] of humans) outcomes[acc] = !res || res.outcome === 'draw' ? 'draw' : res.winner === side ? 'win' : 'loss';
    const progs: Record<string, Progress> = {};
    this.world.mutate((s) => {
      if (aborted) return;
      const day = new Date(this.clock()).toISOString().slice(0, 10);
      for (const [side, acc] of humans) {
        if (acc === forfeiter) continue;
        const prog = getDoc(this.db, acc, 'progress');
        let pay = true;
        if (m.kind === 'npc') {
          if (prog.npcDay !== day) { prog.npcDay = day; prog.npcPaid = 0; }
          pay = (prog.npcPaid ?? 0) < ctx.cfg.npcDailyCreditMatches;
          if (pay) prog.npcPaid = (prog.npcPaid ?? 0) + 1;
        }
        const units = m.state.players[side].hand.map((f) => f.unitId).filter((id) => s.units[id]?.owner === acc && !s.units[id].destroyed);
        grantMatchReward(s, ctx, acc, m.id, m.kind, outcomes[acc], units, pay);
        // organisation XP (demo table, server-computed) → level rewards granted by the server itself (fixes D-S2)
        const g = computeRewards(m.state, side, m.difficulty, m.kind !== 'npc');
        prog.orgXp += g.orgXp; prog.matches += 1; if (outcomes[acc] === 'win') prog.wins += 1;
        const lvl = levelFromXp(prog.orgXp).level;
        for (let l = prog.levelsGranted + 1; l <= lvl; l++) grantLevelReward(s, ctx, acc, l);
        prog.levelsGranted = Math.max(prog.levelsGranted, lvl);
        progs[acc] = prog;
      }
    }, () => {
      for (const [acc, p] of Object.entries(progs)) putDoc(this.db, acc, 'progress', p);
      if (!aborted && m.kind === 'ranqueada') {
        const r1 = getDoc(this.db, m.p1, 'rating'), r2 = getDoc(this.db, m.p2, 'rating');
        const sc = outcomes[m.p1] === 'win' ? 1 : outcomes[m.p1] === 'draw' ? 0.5 : 0;
        [r1.mmr, r2.mmr] = eloUpdate(r1.mmr, r2.mmr, sc);
        for (const [r, o] of [[r1, outcomes[m.p1]], [r2, outcomes[m.p2]]] as const) { r.games += 1; if (o === 'win') r.wins += 1; else if (o === 'loss') r.losses += 1; else r.draws += 1; }
        putDoc(this.db, m.p1, 'rating', r1); putDoc(this.db, m.p2, 'rating', r2);
      }
      m.settled = true;
      this.save(m);
    });
  }

  /** Scheduler duty: auto-play expired timers in live matches (players who disconnected keep their match). */
  tick() { for (const m of this.live.values()) if (!isOver(m.state)) this.advance(m); for (const [id, m] of this.live) if (isOver(m.state) && m.settled) this.live.delete(id); }

  history(account: string, limit = 20) {
    return (this.db.prepare('SELECT id, kind, p1, p2, mode, status, result, created_at FROM matches WHERE p1 = ? OR p2 = ? ORDER BY created_at DESC LIMIT ?').all(account, account, limit) as Record<string, unknown>[]);
  }
}
