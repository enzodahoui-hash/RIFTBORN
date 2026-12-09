/**
 * V5 §6 clan rules on top of the pure clan core (clans.ts). PURE (callers pass `now`). The server is the only writer.
 * - XP coletivo: 10 por partida legítima, 50 por missão resgatada; nível n exige 500×n XP a mais que o anterior.
 * - Missões semanais do clã (100 partidas / 50 vitórias / 20 encontros de campanha); recompensa igual para cada membro
 *   com ≥ 5 atividades na semana, uma vez por semana e por missão.
 * - Entrada por convite ou solicitação; expulsão auditada; transferência de liderança em duas etapas (proposta + aceite);
 *   líder inativo há 30 dias: o oficial ativo mais antigo pode assumir.
 * - Chat com bloqueio pessoal, denúncia e limite de envio. Territórios/guerras/alianças continuam desligados.
 * Valor das recompensas das missões do clã: PROPOSTA PROVISÓRIA (a V5 não fixa o valor).
 */
import type { Clan, ClanMember } from './clans.ts';
import { weekKey } from './quests.ts';
import type { QReward } from './quests.ts';

export const CLAN_V5 = {
  version: 'clans-0.2.0-exp',
  xpPerMatch: 10, xpPerMission: 50,
  minContributionForReward: 5,
  inactiveLeaderDays: 30,
  chatPerMinute: 5,
  maxRequests: 50,
} as const;

export interface ClanMissionDef { id: string; label: string; counter: 'matches' | 'wins' | 'campaign'; target: number; reward: QReward; provisional: true }
export const CLAN_MISSIONS: ClanMissionDef[] = [
  { id: 'c.matches100', label: '100 partidas do clã', counter: 'matches', target: 100, reward: { credits: 150 }, provisional: true },
  { id: 'c.wins50', label: '50 vitórias do clã', counter: 'wins', target: 50, reward: { credits: 150 }, provisional: true },
  { id: 'c.campaign20', label: '20 encontros de campanha vencidos', counter: 'campaign', target: 20, reward: { credits: 150 }, provisional: true },
];

export interface ClanWeek { key: string; xp: number; matches: number; wins: number; campaign: number; activity: Record<string, number>; claimed: Record<string, string[]> }
export interface ServerClan extends Clan {
  v5: {
    week: ClanWeek;
    requests: { playerId: string; name: string; at: number }[];
    pendingTransfer?: { from: string; to: string; at: number };
    lastActive: Record<string, number>;
    reports: { msgId: number; by: string; at: number; reason: string }[];
  };
}
export const emptyWeek = (now: number): ClanWeek => ({ key: weekKey(now), xp: 0, matches: 0, wins: 0, campaign: 0, activity: {}, claimed: {} });
export function upgrade(c: Clan, now: number): ServerClan {
  const s = c as ServerClan;
  if (!s.v5) s.v5 = { week: emptyWeek(now), requests: [], lastActive: Object.fromEntries(c.members.map((m) => [m.playerId, now])), reports: [] };
  if (s.v5.week.key !== weekKey(now)) s.v5.week = emptyWeek(now);
  return s;
}

/** Level from total XP with incremental cost 500×n (level 1 → 2 costs 500, 2 → 3 costs 1000, ...). */
export function clanLevelV5(xp: number): { level: number; into: number; next: number } {
  let level = 1, need = 500, left = Math.max(0, Math.floor(xp));
  while (left >= need) { left -= need; level += 1; need = 500 * level; }
  return { level, into: left, next: need };
}

const memberOf = (c: Clan, p: string): ClanMember | undefined => c.members.find((m) => m.playerId === p);

/** A legitimate settled match of a member. */
export function recordMemberMatch(c: ServerClan, p: string, win: boolean, campaignWin: boolean, now: number) {
  if (!memberOf(c, p)) return;
  const w = c.v5.week;
  w.matches += 1; if (win) w.wins += 1; if (campaignWin) w.campaign += 1;
  w.activity[p] = (w.activity[p] ?? 0) + 1;
  addXp(c, p, CLAN_V5.xpPerMatch);
  c.v5.lastActive[p] = now;
}
export function recordMemberMission(c: ServerClan, p: string, now: number) {
  if (!memberOf(c, p)) return;
  c.v5.week.activity[p] = (c.v5.week.activity[p] ?? 0) + 1;
  addXp(c, p, CLAN_V5.xpPerMission);
  c.v5.lastActive[p] = now;
}
function addXp(c: ServerClan, p: string, x: number) {
  c.xp += x; c.v5.week.xp += x;
  c.members = c.members.map((m) => (m.playerId === p ? { ...m, contribution: m.contribution + x } : m));
}

export type V5Error = 'NOT_MEMBER' | 'NOT_DONE' | 'ALREADY_CLAIMED' | 'LOW_ACTIVITY' | 'NOT_FOUND' | 'FORBIDDEN' | 'NO_TRANSFER' | 'LEADER_ACTIVE' | 'RATE_LIMITED' | 'FULL' | 'ALREADY_REQUESTED' | 'BANNED' | 'ALREADY_MEMBER';
export function checkMissionClaim(c: ServerClan, p: string, missionId: string): { error: V5Error } | { mission: ClanMissionDef } {
  const m = CLAN_MISSIONS.find((x) => x.id === missionId);
  if (!m) return { error: 'NOT_FOUND' };
  if (!memberOf(c, p)) return { error: 'NOT_MEMBER' };
  if (c.v5.week[m.counter] < m.target) return { error: 'NOT_DONE' };
  if ((c.v5.week.activity[p] ?? 0) < CLAN_V5.minContributionForReward) return { error: 'LOW_ACTIVITY' };
  if (c.v5.week.claimed[m.id]?.includes(p)) return { error: 'ALREADY_CLAIMED' };
  return { mission: m };
}
export function markClaimed(c: ServerClan, p: string, missionId: string) { (c.v5.week.claimed[missionId] ??= []).push(p); }

/** Join request (closed clans). Accepting goes through clans.ts invite+join by an authorised member. */
export function requestJoin(c: ServerClan, p: { id: string; name: string }, now: number): V5Error | null {
  if (memberOf(c, p.id)) return 'ALREADY_MEMBER';
  if (c.banned.includes(p.id)) return 'BANNED';
  if (c.v5.requests.some((r) => r.playerId === p.id)) return 'ALREADY_REQUESTED';
  if (c.v5.requests.length >= CLAN_V5.maxRequests) return 'FULL';
  c.v5.requests.push({ playerId: p.id, name: p.name, at: now });
  return null;
}

/** Two-step leadership transfer: the leader proposes, the target accepts. */
export function proposeTransfer(c: ServerClan, actor: string, target: string, now: number): V5Error | null {
  if (memberOf(c, actor)?.roleId !== 'leader') return 'FORBIDDEN';
  if (!memberOf(c, target) || target === actor) return 'NOT_MEMBER';
  c.v5.pendingTransfer = { from: actor, to: target, at: now };
  return null;
}
export function acceptTransfer(c: ServerClan, actor: string): V5Error | null {
  const t = c.v5.pendingTransfer;
  if (!t || t.to !== actor) return 'NO_TRANSFER';
  if (memberOf(c, t.from)?.roleId !== 'leader') { c.v5.pendingTransfer = undefined; return 'NO_TRANSFER'; }
  c.members = c.members.map((m) => (m.playerId === t.from ? { ...m, roleId: 'officer' } : m.playerId === t.to ? { ...m, roleId: 'leader' } : m));
  c.v5.pendingTransfer = undefined;
  return null;
}
/** Leader inactive ≥ 30 days: only the active officer with the oldest membership may take over. */
export function takeover(c: ServerClan, actor: string, now: number): V5Error | null {
  const leader = c.members.find((m) => m.roleId === 'leader');
  if (!leader) return 'NOT_FOUND';
  const idle = now - (c.v5.lastActive[leader.playerId] ?? leader.joinedAt);
  if (idle < CLAN_V5.inactiveLeaderDays * 86_400_000) return 'LEADER_ACTIVE';
  const officers = c.members.filter((m) => m.roleId === 'officer' && now - (c.v5.lastActive[m.playerId] ?? 0) < 7 * 86_400_000).sort((a, b) => a.joinedAt - b.joinedAt);
  if (officers[0]?.playerId !== actor) return 'FORBIDDEN';
  c.members = c.members.map((m) => (m.playerId === leader.playerId ? { ...m, roleId: 'officer' } : m.playerId === actor ? { ...m, roleId: 'leader' } : m));
  c.log = [...c.log, `Liderança assumida por ${memberOf(c, actor)!.name} (líder inativo há ${Math.floor(idle / 86_400_000)} dias)`];
  return null;
}

/** Sliding one-minute chat limit per member. */
export function chatAllowed(c: ServerClan, p: string, now: number) {
  return c.chat.filter((m) => m.playerId === p && now - m.at < 60_000).length < CLAN_V5.chatPerMinute;
}
