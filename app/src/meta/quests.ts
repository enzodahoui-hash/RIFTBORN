/**
 * V5 §5 — missions (daily/weekly/monthly/permanent), login calendar and the 50-level season pass (free track).
 * PURE: no I/O, no clock (callers pass `now`). The server owns the per-account `QuestDoc` and is the only caller.
 * Reward AMOUNTS live here as versioned data and are never taken from the client: a claim names a mission id only.
 * Números da V5 (experimentais, `quests-0.1.0-exp`); simulação pendente (ECONOMIA.md: INCONCLUSIVO).
 */
import type { RelicTier } from '../economy/types.ts';

export const QUESTS_VERSION = 'quests-0.1.0-exp';
const DAY = 86_400_000;

export interface QReward { credits?: number; essence?: number; eclipseFrags?: number; relic?: RelicTier; orgXp?: number; passXp?: number }
export type Period = 'daily' | 'weekly' | 'monthly' | 'permanent';
/** Counter names fed by server events. */
export type Counter = 'plays' | 'wins' | 'bonus' | 'campaign' | 'origins' | 'newBases' | 'bases' | 'winsTotal' | 'decks' | 'trades' | 'campaigns';
export interface MissionDef { id: string; period: Period; label: string; counter: Counter; target: number; reward: QReward }

/** Daily: 3 per day, unclaimed days stay claimable for 7 days (no consecutive login required). */
export const DAILY: MissionDef[] = [
  { id: 'd.play3', period: 'daily', label: 'Jogar 3 partidas', counter: 'plays', target: 3, reward: { credits: 100, passXp: 100 } },
  { id: 'd.win2', period: 'daily', label: 'Vencer 2 partidas', counter: 'wins', target: 2, reward: { relic: 'comum', passXp: 100 } },
  { id: 'd.bonus3', period: 'daily', label: 'Ativar bônus de origem 3 vezes', counter: 'bonus', target: 3, reward: { credits: 50, orgXp: 20, passXp: 100 } },
];
export const WEEKLY: MissionDef[] = [
  { id: 'w.play15', period: 'weekly', label: 'Jogar 15 partidas', counter: 'plays', target: 15, reward: { relic: 'raro', passXp: 300 } },
  { id: 'w.win8', period: 'weekly', label: 'Vencer 8 partidas', counter: 'wins', target: 8, reward: { credits: 500, passXp: 300 } },
  { id: 'w.origins5', period: 'weekly', label: 'Usar 5 origens diferentes', counter: 'origins', target: 5, reward: { eclipseFrags: 10, passXp: 300 } },
  { id: 'w.campaign3', period: 'weekly', label: 'Concluir 3 encontros de campanha', counter: 'campaign', target: 3, reward: { relic: 'comum', passXp: 300 } },
];
export const MONTHLY: MissionDef[] = [
  { id: 'm.play60', period: 'monthly', label: 'Jogar 60 partidas', counter: 'plays', target: 60, reward: { relic: 'epico' } },
  { id: 'm.win30', period: 'monthly', label: 'Vencer 30 partidas', counter: 'wins', target: 30, reward: { credits: 1500 } },
  { id: 'm.bases20', period: 'monthly', label: 'Colecionar 20 personagens-base novos', counter: 'newBases', target: 20, reward: { relic: 'lendario' } },
];
/** Permanent achievements: unique, once per account. */
export const PERMANENT: MissionDef[] = [
  { id: 'a.firstWin', period: 'permanent', label: 'Primeira vitória', counter: 'winsTotal', target: 1, reward: { credits: 100 } },
  { id: 'a.firstDeck', period: 'permanent', label: 'Primeiro deck válido', counter: 'decks', target: 1, reward: { credits: 100 } },
  { id: 'a.firstTrade', period: 'permanent', label: 'Primeira negociação', counter: 'trades', target: 1, reward: { credits: 100 } },
  { id: 'a.bases10', period: 'permanent', label: '10 personagens-base', counter: 'bases', target: 10, reward: { credits: 100 } },
  { id: 'a.bases35', period: 'permanent', label: '35 personagens-base', counter: 'bases', target: 35, reward: { credits: 300 } },
  { id: 'a.bases70', period: 'permanent', label: '70 personagens-base', counter: 'bases', target: 70, reward: { credits: 1000 } },
  { id: 'a.wins100', period: 'permanent', label: '100 vitórias', counter: 'winsTotal', target: 100, reward: { credits: 300 } },
  { id: 'a.campaigns7', period: 'permanent', label: 'Concluir as sete campanhas', counter: 'campaigns', target: 7, reward: { credits: 1000, relic: 'eclipse' } },
];
export const ALL_MISSIONS = [...DAILY, ...WEEKLY, ...MONTHLY, ...PERMANENT];
export const missionById = (id: string) => ALL_MISSIONS.find((m) => m.id === id);

/** Login calendar: 7 sequential rewards, one claim per UTC day, no reset for missed days, restarts after 7. */
export const LOGIN_CALENDAR: QReward[] = [{ credits: 50 }, { credits: 100 }, { relic: 'comum' }, { credits: 100 }, { essence: 20 }, { credits: 200 }, { relic: 'raro' }];

/** Season pass (free track): 50 levels × 100 XP. Odd 50 credits, even 10 essence; ×5 comum, ×10 raro, ×25 épico, ×50 lendário. */
export const PASS = { levels: 50, xpPerLevel: 100, xpPerMatch: 20 } as const;
export function passFreeReward(level: number): QReward | null {
  if (!Number.isInteger(level) || level < 1 || level > PASS.levels) return null;
  if (level % 50 === 0) return { relic: 'lendario' };
  if (level % 25 === 0) return { relic: 'epico' };
  if (level % 10 === 0) return { relic: 'raro' };
  if (level % 5 === 0) return { relic: 'comum' };
  return level % 2 ? { credits: 50 } : { essence: 10 };
}
export const passLevel = (xp: number) => Math.min(PASS.levels, Math.floor(Math.max(0, xp) / PASS.xpPerLevel));

/* ------------------------------------------------------------------ period keys (UTC) */
export const dayKey = (now: number) => new Date(now).toISOString().slice(0, 10);
export const monthKey = (now: number) => new Date(now).toISOString().slice(0, 7);
/** ISO-8601 week id, e.g. 2026-W50. */
export function weekKey(now: number) {
  const d = new Date(Math.floor(now / DAY) * DAY);
  const dow = (d.getUTCDay() + 6) % 7;                 // Monday = 0
  d.setUTCDate(d.getUTCDate() - dow + 3);              // Thursday of this week
  const y = d.getUTCFullYear();
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((d.getTime() - jan4.getTime()) / DAY - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ per-account document */
export interface PeriodBox { key: string; plays: number; wins: number; bonus: number; campaign: number; origins: string[]; claimed: string[] }
export interface QuestDoc {
  v: 1;
  days: PeriodBox[];                       // newest last, at most 7
  week: PeriodBox; month: PeriodBox & { baseline?: string[] };
  claimedPermanent: string[];
  totals: { campaigns: number };
  login: { claims: number; lastDay?: string };
  pass: { season: number; xp: number; claimed: number[]; npcXpDay?: string; npcXpCount?: number };
}
const box = (key: string): PeriodBox => ({ key, plays: 0, wins: 0, bonus: 0, campaign: 0, origins: [], claimed: [] });
export function emptyQuestDoc(now: number, season: number): QuestDoc {
  return { v: 1, days: [box(dayKey(now))], week: box(weekKey(now)), month: box(monthKey(now)), claimedPermanent: [], totals: { campaigns: 0 }, login: { claims: 0 }, pass: { season, xp: 0, claimed: [] } };
}

/** Rolls periods forward (keeps the last 7 daily boxes) and resets the pass on a new season. Mutates and returns doc. */
export function rollPeriods(doc: QuestDoc, now: number, season: number, ownedBases?: string[]): QuestDoc {
  const dk = dayKey(now);
  if (doc.days.at(-1)?.key !== dk) doc.days.push(box(dk));
  const cutoff = dayKey(now - 6 * DAY);
  doc.days = doc.days.filter((b) => b.key >= cutoff).slice(-7);
  if (doc.week.key !== weekKey(now)) doc.week = box(weekKey(now));
  if (doc.month.key !== monthKey(now)) doc.month = { ...box(monthKey(now)), baseline: ownedBases };
  else if (!doc.month.baseline && ownedBases) doc.month.baseline = ownedBases;
  if (doc.pass.season !== season) doc.pass = { season, xp: 0, claimed: [] };
  return doc;
}

export interface MatchEvent { win: boolean; bonusActive: boolean; origins: string[]; campaign?: boolean; passXpAllowed: boolean }
/** Applies one LEGITIMATE settled match (the server decides legitimacy). */
export function recordMatch(doc: QuestDoc, now: number, ev: MatchEvent) {
  const today = doc.days.at(-1)!;
  for (const b of [today, doc.week, doc.month]) {
    b.plays += 1; if (ev.win) b.wins += 1; if (ev.bonusActive) b.bonus += 1; if (ev.campaign && ev.win) b.campaign += 1;
    for (const o of ev.origins) if (!b.origins.includes(o)) b.origins.push(o);
  }
  if (ev.passXpAllowed) doc.pass.xp += PASS.xpPerMatch;
  return doc;
}

export interface Facts { bases: string[]; winsTotal: number; decks: number; trades: number }
/** Progress of a mission against a period box (or totals for permanent achievements). */
export function progressOf(doc: QuestDoc, m: MissionDef, f: Facts, b?: PeriodBox): number {
  switch (m.counter) {
    case 'plays': case 'wins': case 'bonus': case 'campaign': return b ? b[m.counter] : 0;
    case 'origins': return b ? b.origins.length : 0;
    case 'newBases': { const base = new Set(doc.month.baseline ?? f.bases); return f.bases.filter((x) => !base.has(x)).length; }
    case 'bases': return f.bases.length;
    case 'winsTotal': return f.winsTotal;
    case 'decks': return f.decks; case 'trades': return f.trades; case 'campaigns': return doc.totals.campaigns;
  }
}

export type ClaimError = 'NOT_FOUND' | 'NOT_DONE' | 'ALREADY_CLAIMED' | 'EXPIRED';
/** Validates a claim; returns the box to mark and the reward, or an error. `day` selects one of the last 7 daily boxes. */
export function checkClaim(doc: QuestDoc, missionId: string, f: Facts, day?: string): { error: ClaimError } | { mission: MissionDef; box?: PeriodBox; periodKey: string } {
  const m = missionById(missionId);
  if (!m) return { error: 'NOT_FOUND' };
  if (m.period === 'permanent') {
    if (doc.claimedPermanent.includes(m.id)) return { error: 'ALREADY_CLAIMED' };
    if (progressOf(doc, m, f) < m.target) return { error: 'NOT_DONE' };
    return { mission: m, periodKey: 'perm' };
  }
  const b = m.period === 'weekly' ? doc.week : m.period === 'monthly' ? doc.month : day ? doc.days.find((x) => x.key === day) : doc.days.at(-1);
  if (!b) return { error: 'EXPIRED' };
  if (b.claimed.includes(m.id)) return { error: 'ALREADY_CLAIMED' };
  if (progressOf(doc, m, f, b) < m.target) return { error: 'NOT_DONE' };
  return { mission: m, box: b, periodKey: b.key };
}

export function checkLoginClaim(doc: QuestDoc, now: number): { error: 'ALREADY_CLAIMED' } | { step: number; reward: QReward; day: string } {
  const d = dayKey(now);
  if (doc.login.lastDay === d) return { error: 'ALREADY_CLAIMED' };
  const step = doc.login.claims % LOGIN_CALENDAR.length;
  return { step, reward: LOGIN_CALENDAR[step], day: d };
}

export function checkPassClaim(doc: QuestDoc, level: number): { error: ClaimError } | { reward: QReward } {
  const r = passFreeReward(level);
  if (!r) return { error: 'NOT_FOUND' };
  if (doc.pass.claimed.includes(level)) return { error: 'ALREADY_CLAIMED' };
  if (passLevel(doc.pass.xp) < level) return { error: 'NOT_DONE' };
  return { reward: r };
}

/** Public, client-facing view (no hidden data here, but the client never computes rewards itself). */
export function questView(doc: QuestDoc, f: Facts, now: number) {
  const row = (m: MissionDef, b?: PeriodBox) => ({ id: m.id, label: m.label, target: m.target, reward: m.reward, period: m.period,
    progress: Math.min(m.target, progressOf(doc, m, f, b)), claimed: m.period === 'permanent' ? doc.claimedPermanent.includes(m.id) : !!b?.claimed.includes(m.id), day: b?.key });
  const login = checkLoginClaim(doc, now);
  const lvl = passLevel(doc.pass.xp);
  return {
    version: QUESTS_VERSION,
    days: doc.days.map((b) => ({ day: b.key, missions: DAILY.map((m) => row(m, b)) })).reverse(),
    weekly: { key: doc.week.key, missions: WEEKLY.map((m) => row(m, doc.week)) },
    monthly: { key: doc.month.key, missions: MONTHLY.map((m) => row(m, doc.month)) },
    permanent: PERMANENT.map((m) => row(m)),
    login: { claims: doc.login.claims, nextStep: doc.login.claims % LOGIN_CALENDAR.length, available: !('error' in login), calendar: LOGIN_CALENDAR },
    pass: { season: doc.pass.season, xp: doc.pass.xp, level: lvl, levels: PASS.levels, xpPerLevel: PASS.xpPerLevel, claimed: doc.pass.claimed,
      track: Array.from({ length: PASS.levels }, (_, i) => ({ level: i + 1, reward: passFreeReward(i + 1)!, claimed: doc.pass.claimed.includes(i + 1), unlocked: lvl >= i + 1 })) },
  };
}
