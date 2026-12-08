/**
 * LOCAL DEMO META STATE (modules 08–12) — NOT PRODUCTION, nothing here is competitive or has real value.
 * Rules live in the pure cores (src/meta/*); this file only persists their results in localStorage and wires them to
 * the local economy host. Ranked here = "escada de treino local" against NPCs: there is no online matchmaking/server.
 */
import { createStore } from '@/state/store';
import { META_CONFIG } from '@/meta/config.ts';
import { applyResult, buildReplay, type Replay, type Rated } from '@/meta/ranked.ts';
import { emptyPass, type PassState } from '@/meta/pass.ts';
import { emptyNarrative, seasonAt, type NarrativeState, type VoteBook } from '@/meta/seasons.ts';
import { levelFromXp, pendingLevelRewards, refreshBank, markAttendance, type MissionBank } from '@/meta/progression.ts';
import type { Clan } from '@/meta/clans.ts';
import type { MatchState, Side } from '@/combat/types.ts';
import { rewardsStore } from '@/battle/present';
import { run, ME, ctx } from '@/econ-client/host';
import { grantLevelReward } from '@/economy/inventory.ts';
import { stream } from '@/combat/rng.ts';

export interface RankedEntry { matchId: string; won: boolean; delta: number; points: number; opp: string; at: number }
export interface MetaState {
  version: string;
  ranked: Rated & { history: RankedEntry[]; counted: string[] };
  replays: Replay[];
  pass: PassState;
  bank: MissionBank; attendance: number[];
  narrative: NarrativeState; votes: VoteBook;
  clans: Clan[]; myClanId: string | null;
  levelClaims: string[];
}
const season = () => Math.max(1, seasonAt(Date.now()).number);
const initial = (): MetaState => ({
  version: META_CONFIG.version,
  ranked: { mmr: META_CONFIG.ranked.mmr.start, points: 0, history: [], counted: [] },
  replays: [], pass: emptyPass(season()), bank: { lastDay: -1, banked: 0 }, attendance: [],
  narrative: emptyNarrative(), votes: { ballots: {} }, clans: [], myClanId: null, levelClaims: [],
});
export const metaStore = createStore<MetaState>('meta-demo', initial());

/** Simulated opponents of the local ladder (seeded, labelled "simulado" in the UI). */
export const LADDER_BOTS = (() => {
  const r = stream(90210);
  const names = ['Corvo Rubro', 'Lâmina Fria', 'Neblina', 'Sentinela 7', 'Ferrão', 'Maré Negra', 'Vigia', 'Cinza Viva', 'Sopro', 'Âmbar', 'Ruína', 'Tecelã'];
  return names.map((n, i) => ({ id: `ladder-bot-${i}`, name: `${n} (simulado)`, points: Math.round(150 + r.next() * 2900), mmr: Math.round(850 + r.next() * 500) }));
})();

/** Called once per finished local match. Idempotent by matchId. Only the main 25★ arena counts for the training ladder. */
export function recordFinishedMatch(m: MatchState, me: Side) {
  const s = metaStore.get();
  if (s.ranked.counted.includes(m.matchId)) return null;
  let replays = s.replays;
  try { replays = [buildReplay(m), ...s.replays].slice(0, 10); } catch { /* not finished: no replay */ }
  let ranked = { ...s.ranked, counted: [...s.ranked.counted, m.matchId].slice(-300) };
  let entry: RankedEntry | null = null;
  if (m.mode.id === META_CONFIG.ranked.mainArena && m.result && m.result.outcome !== 'draw' && m.result.reason !== 'forfeit') {
    const bot = LADDER_BOTS[m.seed % LADDER_BOTS.length];
    const won = m.result.winner === me;
    const r = applyResult(ranked, bot, won);
    entry = { matchId: m.matchId, won, delta: r.delta, points: r.points, opp: bot.name, at: Date.now() };
    ranked = { ...ranked, mmr: r.mmr, points: r.points, history: [entry, ...ranked.history].slice(0, 30) };
  }
  // pass XP: a finished match gives the same org XP it already granted (rewardsStore), mirrored for the pass track
  const xp = rewardsStore.get().last?.key?.includes(m.matchId) ? rewardsStore.get().last!.orgXp : 0;
  metaStore.set({ ...s, ranked, replays, pass: { ...s.pass, xp: s.pass.xp + xp } });
  return entry;
}

/** Organization level from the XP actually granted by local matches (demo rewards store). */
export const orgLevel = () => levelFromXp(rewardsStore.get().orgXp);

/** Claims every reached level reward through the economy host (idempotent per level inside the core). */
export function claimLevelRewards() {
  const lv = orgLevel().level;
  const pend = pendingLevelRewards(lv, metaStore.get().levelClaims);
  const done: string[] = []; let credits = 0, relics = 0; const errors: string[] = [];
  for (const r of pend) {
    const o = run((st) => grantLevelReward(st, ctx, ME, r.level));
    if (o.ok) { done.push(r.key); credits += o.value.credits; relics += o.value.relicIds.length; } else errors.push(o.message);
  }
  if (done.length) metaStore.set((s) => ({ ...s, levelClaims: [...s.levelClaims, ...done] }));
  return { levels: done.length, credits, relics, errors };
}

/** Daily visit: accumulates missions (no penalty for absence) and marks the cumulative calendar. */
export function dailyVisit(now = Date.now()) {
  metaStore.set((s) => ({ ...s, bank: refreshBank(s.bank, now), attendance: markAttendance(s.attendance, now).slice(-120) }));
}
export const resetMeta = () => metaStore.set(initial());
