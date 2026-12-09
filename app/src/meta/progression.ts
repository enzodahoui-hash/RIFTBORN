/**
 * 09 — Organization progression, missions and calendar. Pure. EXPERIMENTAL curve (META_CONFIG.progression).
 * Unlimited level; unlocks give access (features/regions), never direct power. Level rewards are computed here and
 * GRANTED by the economy host with one idempotency key per level (`prog:level:<n>`), so nothing is granted twice.
 * Unit competitive levels/XP and mastery formulas are NOT defined here (pending user approval: CLAUDE.md).
 */
import { META_CONFIG } from './config.ts';

const P = META_CONFIG.progression;
/** XP needed to go from `level` to `level + 1` (level ≥ 1). Monotonic, sub-linear growth. */
export const xpToNext = (level: number, c = P.curve) => c.a + c.b * (level - 1) + c.c * (level - 1) ** 2;

export interface LevelInfo { level: number; xpInLevel: number; xpForNext: number; totalXp: number; prestige: number; progress: number }
/** Level from total XP. O(level) — fine for the levels a player can reach; no cap. */
export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1, rest = Math.max(0, Math.floor(totalXp));
  while (rest >= xpToNext(level)) { rest -= xpToNext(level); level += 1; }
  const need = xpToNext(level);
  return { level, xpInLevel: rest, xpForNext: need, totalXp: Math.max(0, Math.floor(totalXp)), prestige: Math.floor(level / P.prestigeEvery), progress: rest / need };
}
export const totalXpForLevel = (level: number) => { let t = 0; for (let l = 1; l < level; l++) t += xpToNext(l); return t; };

export interface LevelReward { level: number; key: string; credits: number; relics: ('comum' | 'raro' | 'lendario')[]; prestigeTitle?: string }
export function rewardForLevel(level: number): LevelReward {
  const r = P.rewards;
  const relics: LevelReward['relics'] = [];
  // the rarest applicable relic only (V5: raro at multiples of 10 replaces the comum of multiples of 5)
  const hit = (Object.entries(r.relicEvery) as [LevelReward['relics'][number], number][]).filter(([, every]) => level % every === 0).sort((x, y) => y[1] - x[1])[0];
  if (hit) relics.push(hit[0]);
  return { level, key: `prog:level:${level}`, credits: r.creditsPerLevel + (r.creditsStepEvery ? Math.floor(level / r.creditsStepEvery) * r.creditsStep : 0), relics,
    prestigeTitle: level % P.prestigeEvery === 0 ? `Prestígio ${level / P.prestigeEvery}` : undefined };
}
/** Levels reached but not yet claimed (claim keys are tracked by the caller; idempotent by key). */
export function pendingLevelRewards(level: number, claimed: string[]): LevelReward[] {
  const out: LevelReward[] = [];
  for (let l = 2; l <= level; l++) { const r = rewardForLevel(l); if (!claimed.includes(r.key)) out.push(r); }
  return out;
}
export const unlocksAt = (level: number) => P.unlocks.filter((u) => u.level <= level);
export const nextUnlock = (level: number) => P.unlocks.find((u) => u.level > level);

/* ------------------------------------------------------------------ accumulable missions + calendar (no punishment) */
const DAY = 86_400_000;
export const dayIndex = (t: number) => Math.floor(t / DAY);
export interface MissionBank { lastDay: number; banked: number }
/** Daily missions accumulate up to `bankMaxDays` of absence; absence never removes progress or rewards. */
export function refreshBank(b: MissionBank, now: number, cfg = META_CONFIG.missions): MissionBank {
  const today = dayIndex(now);
  if (b.lastDay < 0) return { lastDay: today, banked: cfg.dailyPerDay };
  const days = Math.max(0, today - b.lastDay);
  return { lastDay: today, banked: Math.min(cfg.dailyPerDay * cfg.bankMaxDays, b.banked + days * cfg.dailyPerDay) };
}
export function consumeMission(b: MissionBank): { bank: MissionBank; ok: boolean } { return b.banked > 0 ? { bank: { ...b, banked: b.banked - 1 }, ok: true } : { bank: b, ok: false }; }
/** Cumulative calendar: counts attended days (not streaks). */
export function markAttendance(days: number[], now: number): number[] { const d = dayIndex(now); return days.includes(d) ? days : [...days, d].sort((a, b) => a - b); }
