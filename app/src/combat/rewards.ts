import type { MatchState, Side } from './types.ts';
import { other } from './types.ts';

/**
 * DEMONSTRATIVE rewards (brief §23). Absolute values are NOT decided (XP, coins, fragments are placeholders).
 * APPROVED ratio: PvP ≈ +25% vs comparable PvE. Losses grant XP proportional to performance.
 * Grants are idempotent per (matchId, side): a ledger key prevents duplicates (reconnect, double click, replay).
 */
export const DEMO_REWARD_TABLE = { win: 100, draw: 60, loss: 35, perRoundWon: 12, perDamage: 2, coinsRatio: 0.4, fragmentsOnWin: 1 } as const;
export const DIFFICULTY_MULT: Record<string, number> = { facil: 0.8, normal: 1, dificil: 1.25, especialista: 1.5, pvp: 1 };
export const PVP_MULT = 1.25;

export interface RewardMetrics { result: 'win' | 'loss' | 'draw'; roundsWon: number; damageDealt: number; completed: boolean; afk: boolean; difficulty: string; vsHuman: boolean; modeMult: number }
export interface RewardGrant { key: string; orgXp: number; charXp: Record<string, number>; coins: number; fragments: number; metrics: RewardMetrics; demo: true }

export function rewardMetrics(m: MatchState, side: Side, difficulty: string, vsHuman: boolean): RewardMetrics {
  const p = m.players[side];
  const result = !m.result || m.result.outcome === 'draw' ? 'draw' : m.result.winner === side ? 'win' : 'loss';
  return { result, roundsWon: p.roundsWon, damageDealt: p.damageDealt, completed: m.status === 'ko' || m.status === 'finished',
    afk: p.autoActions >= 3 || p.consecutiveAuto >= 2, difficulty, vsHuman, modeMult: m.mode.rewardsMultiplier };
}

export function computeRewards(m: MatchState, side: Side, difficulty: string, vsHuman = false): RewardGrant {
  const k = rewardMetrics(m, side, difficulty, vsHuman);
  const T = DEMO_REWARD_TABLE;
  let xp = (k.result === 'win' ? T.win : k.result === 'draw' ? T.draw : T.loss) + k.roundsWon * T.perRoundWon + k.damageDealt * T.perDamage;
  xp *= (DIFFICULTY_MULT[difficulty] ?? 1) * (vsHuman ? PVP_MULT : 1) * k.modeMult;
  if (!k.completed) xp = 0;
  if (k.afk) xp *= 0.5;                 // participation: no punishment defined, only reduced reward (pending approval)
  xp = Math.round(xp);
  const charXp: Record<string, number> = {};
  for (const f of m.players[side].hand.filter(f => f.used)) charXp[f.unitId] = Math.round(xp / 4);
  return { key: `${m.matchId}:${side}`, orgXp: xp, charXp, coins: Math.round(xp * T.coinsRatio), fragments: k.result === 'win' && !k.afk ? T.fragmentsOnWin : 0, metrics: k, demo: true };
}

/** Idempotent grant into a ledger of granted keys. Returns false if already granted (no double reward). */
export function grantOnce(ledger: { granted: string[] }, g: RewardGrant): { ok: boolean; duplicate: boolean } {
  if (ledger.granted.includes(g.key)) return { ok: false, duplicate: true };
  ledger.granted.push(g.key);
  return { ok: true, duplicate: false };
}

export const opponentOf = other;
