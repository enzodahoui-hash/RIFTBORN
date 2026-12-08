/**
 * Ranked ladder simulation (pure, seeded). SYNTHETIC MODEL — not the combat engine:
 * each bot has a hidden "true skill" ~ N(1000, sd); P(win) = Elo expectation of the two true skills.
 * Purpose: check the SHAPE of the ladder (tier distribution, rank↔skill correlation, effect of the season reset),
 * not to predict real players. Matchmaking: sort by MMR and pair neighbours (with a seeded shuffle of ties).
 */
import { stream } from '../combat/rng.ts';
import { applyResult, expected, rankOf, seasonReset, TIER_IDS, type TierId, type Rated } from './ranked.ts';
import { META_CONFIG } from './config.ts';

export interface LadderOpts { seed: number; players: number; matchesPerSeason: number; seasons: number; skillSd: number }
export interface LadderResult { opts: LadderOpts; tierShare: Record<TierId, number>; spearman: number; meanPoints: number; zeroFloorShare: number }

function spearman(a: number[], b: number[]): number {
  const rk = (x: number[]) => { const idx = x.map((v, i) => [v, i] as const).sort((p, q) => p[0] - q[0]); const r = new Array(x.length); idx.forEach(([, i], k) => { r[i] = k; }); return r as number[]; };
  const ra = rk(a), rb = rk(b), n = a.length, m = (n - 1) / 2;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { num += (ra[i] - m) * (rb[i] - m); da += (ra[i] - m) ** 2; db += (rb[i] - m) ** 2; }
  return num / Math.sqrt(da * db);
}

export function runLadder(o: LadderOpts): LadderResult {
  const rng = stream(o.seed);
  const gauss = () => { const u = Math.max(1e-12, rng.next()), v = rng.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const skill = Array.from({ length: o.players }, () => 1000 + o.skillSd * gauss());
  let st: Rated[] = skill.map(() => ({ mmr: META_CONFIG.ranked.mmr.start, points: 0 }));
  for (let season = 0; season < o.seasons; season++) {
    if (season > 0) st = st.map(seasonReset);
    for (let round = 0; round < o.matchesPerSeason; round++) {
      const order = st.map((s, i) => ({ i, k: s.mmr + rng.next() * 60 })).sort((a, b) => a.k - b.k).map((x) => x.i);
      for (let j = 0; j + 1 < order.length; j += 2) {
        const a = order[j], b = order[j + 1];
        const aWins = rng.next() < expected(skill[a], skill[b]);
        const na = applyResult(st[a], st[b], aWins), nb = applyResult(st[b], st[a], !aWins);
        st[a] = { mmr: na.mmr, points: na.points }; st[b] = { mmr: nb.mmr, points: nb.points };
      }
    }
  }
  const sorted = st.map((s, i) => ({ i, p: s.points })).sort((a, b) => b.p - a.p);
  const pos = new Map<number, number>(); let lp = 0;
  for (const x of sorted) if (x.p >= META_CONFIG.ranked.lendaAt) pos.set(x.i, ++lp);
  const share = Object.fromEntries(TIER_IDS.map((t) => [t, 0])) as Record<TierId, number>;
  st.forEach((s, i) => { share[rankOf(s.points, pos.get(i)).tier] += 1 / o.players; });
  return { opts: o, tierShare: share, spearman: spearman(skill, st.map((s) => s.points)),
    meanPoints: st.reduce((a, s) => a + s.points, 0) / o.players, zeroFloorShare: st.filter((s) => s.points === 0).length / o.players };
}
