import type { MatchState, ModeConfig, Ruleset, Side } from './types.ts';
import { npcEntry, playHeadless } from './local.ts';
import type { Difficulty, Personality, NpcProfile } from './ai.ts';
import { hash32 } from './rng.ts';

/**
 * HEADLESS BALANCE SIMULATOR. Deterministic per seed. No rendering.
 * Every rate is reported with n and a 95% Wilson interval. Verdicts never come from one metric alone.
 */
export function wilson(k: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 1];
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), r = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (c - r) / d), Math.min(1, (c + r) / d)];
}
export interface Rate { k: number; n: number; p: number; ci: [number, number] }
const rate = (k: number, n: number): Rate => ({ k, n, p: n ? k / n : 0, ci: wilson(k, n) });

export interface SimConfig { n: number; seed: number; mode: ModeConfig; ruleset: Ruleset; p1: { difficulty: Difficulty; personality: Personality }; p2: { difficulty: Difficulty; personality: Personality } }

export interface SimReport {
  config: { n: number; seed: number; mode: string; starLimit: number; ruleset: string; p1: string; p2: string };
  feasible: boolean; note?: string;
  p1Win: Rate; p2Win: Rate; draws: Rate; ko: Rate; simultaneousKo: Rate; byLife: Rate; byEnergy: Rate;
  avgRounds: number; avgEnergySpent: number; avgLeftoverEnergy: number; estSeconds: number;
  initiativeDecided: Rate; tieByBasePower: Rate;
  character: Record<string, { inHand: number; played: number; roundWin: Rate; matchWinWhenInHand: Rate; stars: number; rarity: string; avgEnergy: number }>;
  origin: Record<string, { activeHands: number; activeRate: Rate; matchWinWhenActive: Rate }>;
  stars: Record<string, Rate>;          // deck total stars bucket → match win rate
  rarity: Record<string, Rate>;         // round win rate per card rarity
  perStarRoundWin: Record<string, Rate>;
  energyByRound: number[];
}

/** Estimated real time: decision ≈ 7 s average (cap 15 s) + presentation ≈ 5.5 s per round + 6 s intro/result. (assumption, not measured with players) */
export const TIME_MODEL = { decision: 7, presentation: 5.5, overhead: 6 };

export function simulate(cfg: SimConfig): SimReport {
  const ch: SimReport['character'] = {};
  const orig: Record<string, { hands: number; active: number; win: number }> = {};
  const starB: Record<string, [number, number]> = {}, rar: Record<string, [number, number]> = {}, perStar: Record<string, [number, number]> = {};
  const chWin: Record<string, [number, number, number, number, number]> = {}; // inHand, played, roundWins, matchWinsInHand, energySum
  let w1 = 0, w2 = 0, dr = 0, ko = 0, sko = 0, life = 0, en = 0, rounds = 0, spent = 0, left = 0, initDec = 0, bpDec = 0, totalRounds = 0, secs = 0;
  const eByRound = [0, 0, 0, 0, 0, 0], eCnt = [0, 0, 0, 0, 0, 0];
  let played = 0;
  for (let i = 0; i < cfg.n; i++) {
    const s1 = hash32(cfg.seed, i * 4 + 1), s2 = hash32(cfg.seed, i * 4 + 2);
    const p1 = npcEntry(cfg.ruleset, cfg.mode, s1, 'A'), p2 = npcEntry(cfg.ruleset, cfg.mode, s2, 'B');
    if (!p1 || !p2) return emptyReport(cfg, `Nenhum deck legal possível: ${cfg.mode.deckSize} personagens distintos cabem em ${cfg.mode.starLimit} estrelas? Não com o elenco atual.`);
    const npc: Record<Side, NpcProfile> = { p1: { ...cfg.p1, seed: s1 ^ 0xabc }, p2: { ...cfg.p2, seed: s2 ^ 0xdef } };
    const m: MatchState = playHeadless({ matchId: `sim-${i}`, seed: hash32(cfg.seed, i * 4 + 3), mode: cfg.mode, ruleset: cfg.ruleset, p1, p2, npc });
    played++;
    const r = m.result!;
    if (r.outcome === 'draw') dr++; else if (r.winner === 'p1') w1++; else w2++;
    if (r.reason === 'ko') ko++; if (r.reason === 'simultaneous_ko') sko++; if (r.reason === 'life') life++; if (r.reason === 'energy') en++;
    rounds += m.rounds.length; totalRounds += m.rounds.length;
    secs += TIME_MODEL.overhead + m.rounds.length * (TIME_MODEL.decision + TIME_MODEL.presentation);
    for (const side of ['p1', 'p2'] as Side[]) {
      const p = m.players[side];
      spent += p.energySpent; left += p.energy;
      const won = r.outcome === 'win' && r.winner === side;
      const deckStars = p.deck.reduce((t, f) => t + f.stars, 0);
      const sb = String(deckStars); starB[sb] = starB[sb] ?? [0, 0]; starB[sb][1]++; if (won) starB[sb][0]++;
      for (const o of p.origins) { const x = orig[o.origin] ?? (orig[o.origin] = { hands: 0, active: 0, win: 0 }); x.hands++; if (o.active) { x.active++; if (won) x.win++; } }
      for (const f of p.hand) { const c = chWin[f.characterId] ?? (chWin[f.characterId] = [0, 0, 0, 0, 0]); c[0]++; if (won) c[3]++; }
    }
    for (const rr of m.rounds) {
      if (rr.tieBreak === 'initiative') initDec++; if (rr.tieBreak === 'basePower') bpDec++;
      for (const side of ['p1', 'p2'] as Side[]) {
        const c = rr.calc[side]; const def = cfg.ruleset.characters[c.characterId];
        const x = chWin[c.characterId]; x[1]++; x[4] += c.energy; if (rr.winner === side) x[2]++;
        const ra = rar[def.rarity] ?? (rar[def.rarity] = [0, 0]); ra[1]++; if (rr.winner === side) ra[0]++;
        const ps = perStar[def.stars] ?? (perStar[def.stars] = [0, 0]); ps[1]++; if (rr.winner === side) ps[0]++;
        eByRound[rr.round] += c.energy; eCnt[rr.round]++;
      }
    }
  }
  for (const [id, c] of Object.entries(chWin)) {
    const d = cfg.ruleset.characters[id];
    ch[id] = { inHand: c[0], played: c[1], roundWin: rate(c[2], c[1]), matchWinWhenInHand: rate(c[3], c[0]), stars: d.stars, rarity: d.rarity, avgEnergy: c[1] ? +(c[4] / c[1]).toFixed(2) : 0 };
  }
  return {
    config: { n: played, seed: cfg.seed, mode: cfg.mode.id, starLimit: cfg.mode.starLimit, ruleset: cfg.ruleset.id, p1: `${cfg.p1.difficulty}/${cfg.p1.personality}`, p2: `${cfg.p2.difficulty}/${cfg.p2.personality}` },
    feasible: true,
    p1Win: rate(w1, played), p2Win: rate(w2, played), draws: rate(dr, played), ko: rate(ko, played), simultaneousKo: rate(sko, played), byLife: rate(life, played), byEnergy: rate(en, played),
    avgRounds: +(rounds / played).toFixed(2), avgEnergySpent: +(spent / (2 * played)).toFixed(2), avgLeftoverEnergy: +(left / (2 * played)).toFixed(2), estSeconds: Math.round(secs / played),
    initiativeDecided: rate(initDec, totalRounds), tieByBasePower: rate(bpDec, totalRounds),
    character: ch,
    origin: Object.fromEntries(Object.entries(orig).map(([o, x]) => [o, { activeHands: x.active, activeRate: rate(x.active, x.hands), matchWinWhenActive: rate(x.win, x.active) }])),
    stars: Object.fromEntries(Object.entries(starB).map(([k, [a, b]]) => [k, rate(a, b)])),
    rarity: Object.fromEntries(Object.entries(rar).map(([k, [a, b]]) => [k, rate(a, b)])),
    perStarRoundWin: Object.fromEntries(Object.entries(perStar).map(([k, [a, b]]) => [k, rate(a, b)])),
    energyByRound: eByRound.map((t, i) => (eCnt[i] ? +(t / eCnt[i]).toFixed(2) : 0)).slice(1, cfg.mode.rounds + 1),
  };
}

function emptyReport(cfg: SimConfig, note: string): SimReport {
  const z = rate(0, 0);
  return { config: { n: 0, seed: cfg.seed, mode: cfg.mode.id, starLimit: cfg.mode.starLimit, ruleset: cfg.ruleset.id, p1: '', p2: '' }, feasible: false, note,
    p1Win: z, p2Win: z, draws: z, ko: z, simultaneousKo: z, byLife: z, byEnergy: z, avgRounds: 0, avgEnergySpent: 0, avgLeftoverEnergy: 0, estSeconds: 0,
    initiativeDecided: z, tieByBasePower: z, character: {}, origin: {}, stars: {}, rarity: {}, perStarRoundWin: {}, energyByRound: [] };
}

export const pct = (r: Rate) => `${(r.p * 100).toFixed(1)}% [${(r.ci[0] * 100).toFixed(1)}–${(r.ci[1] * 100).toFixed(1)}] n=${r.n}`;
