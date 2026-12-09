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
import { ivModsFor } from '../src/combat/rules.ts';
import { MODES } from '../src/combat/modes.ts';
import { createMatch, startRound, submitAction, expireTimer, resolvePending, ackRound, isOver } from '../src/combat/match.ts';
import { viewFor, type PlayerView } from '../src/combat/protocol.ts';
import { npcEntry, npcSubmit } from '../src/combat/local.ts';
import type { NpcProfile, Difficulty } from '../src/combat/ai.ts';
import type { MatchState, OwnedUnit, PlayerEntry, Side } from '../src/combat/types.ts';
import { grantMatchReward, grantLevelReward, grantTutorialRelic, type MatchKind } from '../src/economy/inventory.ts';
import { META_CONFIG } from '../src/meta/config.ts';
import { levelFromXp } from '../src/meta/progression.ts';
import { getDoc, putDoc, eloUpdate, type Progress } from './players.ts';
import type { Quests } from './quests.ts';
import type { Clans } from './clans.ts';
import { BOSS_MUTATORS } from '../src/combat/bosses.ts';
import type { BossMutator } from '../src/combat/types.ts';
import type { Tournaments } from './tournaments.ts';
import type { MatchEvent } from '../src/meta/quests.ts';
import { applyWin, encounterById, isUnlocked, type CampaignDoc } from '../src/meta/campaign.ts';
import { grantQuestReward } from '../src/economy/inventory.ts';

export class MatchError extends Error { code: string; constructor(code: string, msg?: string) { super(msg ?? code); this.code = code; } }
const DIFFS: Difficulty[] = ['facil', 'normal', 'dificil', 'especialista'];
/** Per-side presentation gate: the server waits for the client's "ready" (or a grace period) before starting a round. */
interface Live { id: string; kind: MatchKind; p1: string; p2: string; npc?: NpcProfile; difficulty: string; state: MatchState; settled: boolean;
  ready: Record<Side, boolean>; graceUntil: number; settlement?: Record<string, Settlement>; campaign?: string; tournament?: string }
export interface Settlement { campaign?: { encounter: string; chapterReward?: string; regionDone?: string }; result: 'win' | 'draw' | 'loss' | 'abandon'; credits: number; bonus: number; unitXp: number; orgXp: number; levelUps: number[]; units: { unitId: string; level: number; mastery: number; leveledUp: boolean }[]; tutorialRelic?: string; rp?: { before: number; after: number }; note?: string }
/** V5 §6: presentation grace after a round reveal / at match start. */
export const PRESENT_MS = 9000, INTRO_MS = 12000;
interface QueueEntry { account: string; name: string; deck: string[]; mmr: number; since: number; mode: string; kind: 'casual' | 'ranqueada' }

export class Matches {
  private live = new Map<string, Live>();
  private queue: QueueEntry[] = [];
  private db: Db; private world: World; private clock: () => number;
  /** V5 §5 mission/pass progress sink (optional so the runtime stays testable alone). */
  quests?: Quests;
  clans?: Clans;
  tournaments?: Tournaments;
  constructor(db: Db, world: World, clock: () => number = Date.now) { this.db = db; this.world = world; this.clock = clock; }

  /**
   * The account's units as engine OwnedUnits. IV/level → attack multiplier per the CURRENT ruleset (r0.5.0: V5 curve).
   * Units listed, in auction or in a trade are locked (cannot be fielded); legacy characters are not allowed in new decks.
   */
  collectionOf(account: string): OwnedUnit[] {
    return Object.values(this.world.state.units).filter((u) => u.owner === account && !u.destroyed)
      .map((u) => ({ unitId: u.id, characterId: u.characterId, ivMods: ivModsFor(RULESET, u.iv, u.level),
        locked: u.locks.some((l) => l === 'listing' || l === 'auction' || l === 'trade') || RULESET.characters[u.characterId]?.status === 'legado' }));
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
      .run(m.id, m.kind, m.p1, m.p2, m.state.mode.id, m.state.rulesetId, status, JSON.stringify({ ...rest, meta: { npc: m.npc, difficulty: m.difficulty, ready: m.ready, graceUntil: m.graceUntil, settlement: m.settlement, campaign: m.campaign, tournament: m.tournament } }), m.state.result ? JSON.stringify(m.state.result) : null, this.clock(), this.clock(), m.settled ? 1 : 0);
  }
  private load(id: string): Live | undefined {
    const hit = this.live.get(id); if (hit) return hit;
    const r = this.db.prepare('SELECT * FROM matches WHERE id = ?').get(id) as { id: string; kind: MatchKind; p1: string; p2: string; ruleset: string; state: string; settled: number } | undefined;
    if (!r) return undefined;
    const raw = JSON.parse(r.state) as MatchState & { meta: { npc?: NpcProfile; difficulty: string; ready?: Record<Side, boolean>; graceUntil?: number; settlement?: Record<string, Settlement>; campaign?: string; tournament?: string } };
    const ruleset = RULESETS[r.ruleset]; if (!ruleset) throw new MatchError('RULESET_GONE');
    const { meta, ...st } = raw;
    const m: Live = { id: r.id, kind: r.kind, p1: r.p1, p2: r.p2, npc: meta.npc, difficulty: meta.difficulty, state: { ...(st as MatchState), ruleset }, settled: !!r.settled, ready: meta.ready ?? { p1: false, p2: false }, graceUntil: meta.graceUntil ?? 0, settlement: meta.settlement, campaign: meta.campaign, tournament: meta.tournament };
    this.live.set(id, m);
    return m;
  }

  /* ------------------------------------------------------------------ lifecycle */
  /** V5 §4: a campaign encounter is an NPC match tagged with the encounter id; difficulty comes from content, not the client. */
  startCampaign(account: string, deck: unknown, encounterId: unknown): PlayerView {
    const enc = typeof encounterId === 'string' ? encounterById(encounterId) : undefined;
    if (!enc) throw new MatchError('NOT_FOUND', 'Encontro inexistente.');
    if (!isUnlocked(getDoc(this.db, account, 'campaign'), enc.id)) throw new MatchError('LOCKED', 'Conclua o encontro anterior primeiro.');
    return this.startNpc(account, deck, enc.difficulty, 'pve-treino', enc.id, enc.finalBoss ? BOSS_MUTATORS[enc.region] : undefined);
  }

  startNpc(account: string, deck: unknown, difficulty: unknown, modeId: unknown = 'pve-treino', campaign?: string, boss?: BossMutator): PlayerView {
    const diff = DIFFS.includes(difficulty as Difficulty) ? (difficulty as Difficulty) : 'normal';
    const mode = MODES[typeof modeId === 'string' && MODES[modeId]?.kind === 'pve' ? modeId : 'pve-treino'];
    const me = this.entry(account, deck);
    const seed = randomInt(0, 0x7fffffff);
    const npc = npcEntry(RULESET, mode, seed, 'Rival NPC'); if (!npc) throw new MatchError('NPC_DECK');
    const id = `m_${randomUUID()}`;
    const state = createMatch({ matchId: id, seed, mode, ruleset: RULESET, p1: me, p2: npc, now: this.clock(), mutators: boss ? { p2: boss } : undefined });
    if (state.status === 'aborted') throw new MatchError('BAD_DECK', state.errors.join(' | '));
    const m: Live = { id, kind: 'npc', p1: account, p2: npc.id, npc: { difficulty: diff, personality: 'equilibrada', seed }, difficulty: diff, state, settled: false, ready: { p1: false, p2: true }, graceUntil: this.clock() + INTRO_MS, campaign };
    this.live.set(id, m);
    this.advance(m);
    auditLog(this.db, account, 'match.start_npc', { id, diff, campaign, boss: boss?.id });
    return viewFor(m.state, 'p1');
  }

  /** Skill matchmaking (V5 §6): closest MMR in the same mode; window ±100, +50 every 10 s waited, up to ±400. Never a bot posing as human. */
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
    const window = (q: QueueEntry) => Math.min(400, 100 + Math.floor((now - q.since) / 10_000) * 50);   // V5 §6
    const opp = this.queue.filter((q) => q.mode === mode && q.kind === k && Math.abs(q.mmr - mmr) <= window(q))
      .sort((a, b) => Math.abs(a.mmr - mmr) - Math.abs(b.mmr - mmr))[0];
    if (!opp) { this.queue.push({ account, name: e.name, deck: e.deck, mmr, since: now, mode, kind: k }); return { status: 'queued' }; }
    this.queue = this.queue.filter((q) => q !== opp);
    const seed = randomInt(0, 0x7fffffff); const id = `m_${randomUUID()}`;
    const p1 = { ...this.entry(opp.account, opp.deck) };
    const state = createMatch({ matchId: id, seed, mode: MODES[mode], ruleset: RULESET, p1, p2: e, now });
    if (state.status === 'aborted') throw new MatchError('BAD_DECK', state.errors.join(' | '));
    const m: Live = { id, kind: k, p1: opp.account, p2: account, difficulty: 'pvp', state, settled: false, ready: { p1: false, p2: false }, graceUntil: now + INTRO_MS };
    this.live.set(id, m); this.advance(m);
    auditLog(this.db, account, 'match.start_pvp', { id, kind: k, vs: opp.account });
    return { status: 'matched', matchId: id };
  }
  /** Deck check without starting anything (tournament sign-up). */
  validateDeck(account: string, deck: unknown, modeId = 'imperial') {
    const e = this.entry(account, deck);
    const probe = createMatch({ matchId: 'probe', seed: 1, mode: MODES[modeId], ruleset: RULESET, p1: e, p2: e, now: 0 });
    if (probe.status === 'aborted') throw new MatchError('BAD_DECK', probe.errors.join(' | '));
    return e.deck;
  }
  /** A tournament game between two named accounts (V5 §6). Casual kind: no rating, no credits, XP only. */
  startTournamentGame(tournament: string, a: { id: string; deck: string[] }, b: { id: string; deck: string[] }, modeId = 'imperial'): string {
    const now = this.clock(); const seed = randomInt(0, 0x7fffffff); const id = `m_${randomUUID()}`;
    const state = createMatch({ matchId: id, seed, mode: MODES[modeId], ruleset: RULESET, p1: this.entry(a.id, a.deck), p2: this.entry(b.id, b.deck), now });
    if (state.status === 'aborted') throw new MatchError('BAD_DECK', state.errors.join(' | '));
    const m: Live = { id, kind: 'casual', p1: a.id, p2: b.id, difficulty: 'pvp', state, settled: false, ready: { p1: false, p2: false }, graceUntil: now + INTRO_MS, tournament };
    this.live.set(id, m); this.advance(m);
    auditLog(this.db, a.id, 'match.start_tournament', { id, tournament, vs: b.id });
    return id;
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

  /** Client finished presenting (intro or round): the next round may start as soon as every human side is ready. */
  ready(account: string, matchId: string): PlayerView {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const side = this.sideOf(m, account);
    m.ready[side] = true;
    this.advance(m);
    return viewFor(m.state, side);
  }
  /** Settlement shown to this account after the match (server-computed). */
  settlementFor(account: string, matchId: string): Settlement | null {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    this.sideOf(m, account);
    return m.settlement?.[account] ?? null;
  }

  /** Spectator view: only resolved rounds and public data; never pending choices (V4 §13). */
  spectate(matchId: string) {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const v = viewFor(m.state, 'p1');
    // V5 §6: spectators lag at least one round behind and never see pending choices
    const over = isOver(m.state);
    const rounds = over ? v.rounds : v.rounds.slice(0, Math.max(0, v.rounds.length - 1));
    return { ...v, rounds, myPending: null, me: null, bounds: null, delayed: !over };
  }

  act(account: string, matchId: string, raw: unknown): PlayerView {
    const m = this.load(matchId); if (!m) throw new MatchError('NOT_FOUND');
    const side = this.sideOf(m, account);
    this.advance(m);
    const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    if (!Number.isInteger(a.round) || !Number.isInteger(a.slot) || typeof a.energy !== 'number' || typeof a.actionId !== 'string' || a.actionId.length < 1 || a.actionId.length > 64 || (a.fury !== undefined && typeof a.fury !== 'boolean')) throw new MatchError('BAD_ACTION');
    // side and rulesetId come from the server, never from the client
    const r = submitAction(m.state, { matchId, round: a.round as number, side, actionId: `${side}:${a.actionId}`, slot: a.slot as number, energy: a.energy as number, ...(a.fury === true ? { fury: true } : {}), rulesetId: m.state.rulesetId }, this.clock());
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
      if (s.status === 'intro' || s.status === 'round_end') {
        if ((m.ready.p1 && m.ready.p2) || now >= m.graceUntil) { n = startRound(s, now); m.ready = { p1: false, p2: !!m.npc }; }
      }
      else if (s.status === 'selecting' || s.status === 'waiting') {
        if (m.npc && !s.pending.p2) n = npcSubmit(s, 'p2', s.ruleset, m.npc, now);
        else if (s.deadline !== null && now > s.deadline) n = expireTimer(s, now);
      } else if (s.status === 'revealing') n = resolvePending(s, now);
      else if (s.status === 'animating') { n = ackRound(s); m.graceUntil = now + PRESENT_MS; m.ready = { p1: false, p2: !!m.npc }; }   // client presents the round record
      if (n === s) break;
      m.state = n;
    }
    if (isOver(m.state) && !m.settled) this.settle(m);
    else this.save(m);
  }

  /**
   * One-time settlement (V5 §2–3, §6): credits + unit XP (economy faucet keyed per match+player), organisation XP and
   * level rewards, first-win-of-the-day bonus, tutorial relic, MMR (Elo) and rank points. Atomic with the match row.
   * Abandon: the player who forfeits gets nothing; a forfeit before 2 resolved rounds pays nobody and changes no rating.
   */
  private settle(m: Live) {
    const res = m.state.result;
    const humans: [Side, string][] = m.kind === 'npc' ? [['p1', m.p1]] : [['p1', m.p1], ['p2', m.p2]];
    const forfeit = (res?.reason as string) === 'forfeit';
    const early = forfeit && m.state.rounds.length < 2;
    const aborted = m.state.status === 'aborted' || !res || early;
    const forfeiter = forfeit ? (res!.winner === 'p1' ? m.p2 : m.p1) : null;
    const outcomes: Record<string, 'win' | 'draw' | 'loss'> = {};
    for (const [side, acc] of humans) outcomes[acc] = !res || res.outcome === 'draw' ? 'draw' : res.winner === side ? 'win' : 'loss';
    const progs: Record<string, Progress> = {};
    const qev: Record<string, MatchEvent> = {};
    const camps: Record<string, CampaignDoc> = {}; const regionsDone: string[] = [];
    const settlement: Record<string, Settlement> = {};
    const roundsPlayed = m.state.rounds.length;
    const MX = META_CONFIG.progression.matchXp;
    this.world.mutate((s) => {
      const day = new Date(this.clock()).toISOString().slice(0, 10);
      for (const [side, acc] of humans) {
        if (aborted || acc === forfeiter) {
          settlement[acc] = { result: acc === forfeiter ? 'abandon' : outcomes[acc], credits: 0, bonus: 0, unitXp: 0, orgXp: 0, levelUps: [], units: [],
            note: acc === forfeiter ? 'Abandono: sem recompensas.' : 'Partida encerrada cedo por abandono: sem recompensas e sem alteração de ranking.' };
          continue;
        }
        const prog = getDoc(this.db, acc, 'progress');
        let pay = true;
        if (m.kind === 'npc') {
          if (prog.npcDay !== day) { prog.npcDay = day; prog.npcPaid = 0; }
          pay = (prog.npcPaid ?? 0) < ctx.cfg.npcDailyCreditMatches;
          if (pay) prog.npcPaid = (prog.npcPaid ?? 0) + 1;
        }
        if (m.tournament) pay = false;   // tournament games: XP only; the prize is paid at the end of the tournament
        const dailyWin = !m.tournament && outcomes[acc] === 'win' && prog.winDay !== day;
        if (dailyWin) prog.winDay = day;
        const units = m.state.players[side].hand.map((f) => f.unitId).filter((id) => s.units[id]?.owner === acc && !s.units[id].destroyed);
        const g = grantMatchReward(s, ctx, acc, m.id, m.kind, outcomes[acc], units, pay, roundsPlayed, dailyWin);
        let orgXp = MX[outcomes[acc]];
        let camp: Settlement['campaign'];
        if (m.campaign && m.kind === 'npc') {
          camp = { encounter: m.campaign };
          if (outcomes[acc] === 'win') {
            const cd = getDoc(this.db, acc, 'campaign'); const got = applyWin(cd, m.campaign); camps[acc] = cd;
            if (got.newChapter) {
              const rw = got.newChapter.reward;
              grantQuestReward(s, ctx, acc, `camp:${got.newChapter.id}:${acc}`, { credits: rw.credits, essence: rw.essence, eclipseFrags: rw.eclipseFrags, relic: rw.relic }, `campanha: ${got.newChapter.title} (1ª conclusão)`);
              orgXp += rw.orgXp ?? 0; camp.chapterReward = got.newChapter.id;
            }
            if (got.newRegion) { camp.regionDone = got.newRegion.id; regionsDone.push(acc); }
          }
        }
        prog.orgXp += orgXp; prog.matches += 1; if (outcomes[acc] === 'win') prog.wins += 1;
        const lvl = levelFromXp(prog.orgXp).level; const levelUps: number[] = [];
        for (let l = prog.levelsGranted + 1; l <= lvl; l++) { grantLevelReward(s, ctx, acc, l); levelUps.push(l); }
        prog.levelsGranted = Math.max(prog.levelsGranted, lvl);
        let tutorialRelic: string | undefined;
        if (m.kind === 'npc' && !prog.tutorialDone) { tutorialRelic = grantTutorialRelic(s, ctx, acc).id; prog.tutorialDone = true; }
        progs[acc] = prog;
        const ps = m.state.players[side];
        qev[acc] = { win: outcomes[acc] === 'win', bonusActive: ps.origins.some((o) => o.active), origins: [...new Set(ps.hand.map((f) => f.origin))], passXpAllowed: pay, campaign: !!m.campaign };
        settlement[acc] = { campaign: camp, result: outcomes[acc], credits: g.credits - g.bonus, bonus: g.bonus, unitXp: g.xp, orgXp, levelUps, units: g.units, tutorialRelic,
          note: pay ? undefined : `Limite diário de ${ctx.cfg.npcDailyCreditMatches} partidas NPC com créditos atingido: XP continua.` };
      }
    }, () => {
      for (const [acc, p] of Object.entries(progs)) putDoc(this.db, acc, 'progress', p);
      for (const [acc, cd] of Object.entries(camps)) putDoc(this.db, acc, 'campaign', cd);
      if (this.quests) { for (const [acc, ev] of Object.entries(qev)) this.quests.recordMatch(acc, ev); for (const acc of regionsDone) this.quests.recordCampaignRegion(acc); }
      if (m.tournament && this.tournaments) {
        const w = forfeiter ? (forfeiter === m.p1 ? m.p2 : m.p1) : res && res.outcome !== 'draw' && res.winner ? (res.winner === 'p1' ? m.p1 : m.p2) : null;
        this.tournaments.onGame(m.tournament, m.id, w);
      }
      if (this.clans) for (const [acc, ev] of Object.entries(qev)) this.clans.onMatch(acc, ev.win, ev.win && !!ev.campaign);
      if (!aborted && m.kind === 'ranqueada') {
        const r1 = getDoc(this.db, m.p1, 'rating'), r2 = getDoc(this.db, m.p2, 'rating');
        const sc = outcomes[m.p1] === 'win' ? 1 : outcomes[m.p1] === 'draw' ? 0.5 : 0;
        // V5 §6: K=40 for each player's first 10 games, then 32 (per-player K, so the sum is not conserved early on)
        const k1 = r1.games < 10 ? 40 : 32, k2 = r2.games < 10 ? 40 : 32;
        const n1 = eloUpdate(r1.mmr, r2.mmr, sc, k1)[0], n2 = eloUpdate(r2.mmr, r1.mmr, (1 - sc) as 0 | 0.5 | 1, k2)[0];
        r1.mmr = n1; r2.mmr = n2;
        for (const [acc, r, o] of [[m.p1, r1, outcomes[m.p1]], [m.p2, r2, outcomes[m.p2]]] as const) {
          r.games += 1; if (o === 'win') r.wins += 1; else if (o === 'loss') r.losses += 1; else r.draws += 1;
          const before = r.rp ?? 0;
          r.rp = Math.max(0, before + (o === 'win' ? 30 : o === 'loss' ? -20 : 5));
          r.bestRp = Math.max(r.bestRp ?? 0, r.rp);
          if (settlement[acc]) settlement[acc].rp = { before, after: r.rp };
        }
        putDoc(this.db, m.p1, 'rating', r1); putDoc(this.db, m.p2, 'rating', r2);
      }
      m.settled = true; m.settlement = settlement;
      this.save(m);
    });
  }

  /** Scheduler duty: auto-play expired timers in live matches (players who disconnected keep their match). */
  tick() { for (const m of this.live.values()) if (!isOver(m.state)) this.advance(m); for (const [id, m] of this.live) if (isOver(m.state) && m.settled) this.live.delete(id); }

  history(account: string, limit = 20) {
    return (this.db.prepare('SELECT id, kind, p1, p2, mode, status, result, created_at FROM matches WHERE p1 = ? OR p2 = ? ORDER BY created_at DESC LIMIT ?').all(account, account, limit) as Record<string, unknown>[]);
  }
}
