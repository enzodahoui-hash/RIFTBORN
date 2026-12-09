/**
 * 12 — Clans. Pure, immutable operations over a Clan value. EXPERIMENTAL; LOCAL demo only (no server, no other real players).
 * Up to META_CONFIG.clans.maxMembers members, custom roles with explicit permissions, contribution XP, chat with moderation.
 * Territories / wars / alliances / diplomacy are DISABLED by flag (authorisation §9: "territórios depois").
 */
import { META_CONFIG } from './config.ts';

const C = META_CONFIG.clans;
export const PERMISSIONS = ['invite', 'kick', 'editRoles', 'assignRoles', 'moderateChat', 'editInfo', 'disband'] as const;
export type Permission = typeof PERMISSIONS[number];
export interface ClanRole { id: string; name: string; rank: number; perms: Permission[] }  // rank: lower = higher authority (leader = 0)
export interface ClanMember { playerId: string; name: string; roleId: string; joinedAt: number; contribution: number }
export interface ChatMsg { id: number; playerId: string; text: string; at: number; hidden?: boolean }
export interface Clan {
  id: string; name: string; tag: string; description: string; open: boolean; createdAt: number;
  roles: ClanRole[]; members: ClanMember[]; invites: string[]; banned: string[]; xp: number; chat: ChatMsg[]; log: string[];
}
export type ClanError = 'BAD_NAME' | 'BAD_TAG' | 'FULL' | 'ALREADY_MEMBER' | 'NOT_MEMBER' | 'NOT_INVITED' | 'BANNED' | 'FORBIDDEN'
  | 'OUTRANKED' | 'LEADER_MUST_TRANSFER' | 'NO_ROLE' | 'ROLE_IN_USE' | 'BAD_TEXT' | 'FEATURE_DISABLED' | 'NOT_FOUND';
export type Res = { ok: true; clan: Clan } | { ok: false; error: ClanError };
const ok = (clan: Clan): Res => ({ ok: true, clan });
const err = (error: ClanError): Res => ({ ok: false, error });

export const DEFAULT_ROLES: ClanRole[] = [
  { id: 'leader', name: 'Líder', rank: 0, perms: [...PERMISSIONS] },
  { id: 'officer', name: 'Oficial', rank: 1, perms: ['invite', 'kick', 'moderateChat', 'assignRoles'] },
  { id: 'member', name: 'Membro', rank: 9, perms: [] },
];
export const nameOk = (s: string) => s.trim().length >= C.nameMin && s.trim().length <= C.nameMax && /^[\p{L}\p{N} '\-]+$/u.test(s.trim());
export const tagOk = (s: string) => s.length >= C.tagMin && s.length <= C.tagMax && /^[A-Z0-9]+$/.test(s);

export function createClan(id: string, name: string, tag: string, founder: { id: string; name: string }, now: number): Res {
  if (!nameOk(name)) return err('BAD_NAME');
  if (!tagOk(tag)) return err('BAD_TAG');
  return ok({ id, name: name.trim(), tag, description: '', open: false, createdAt: now, roles: DEFAULT_ROLES.map((r) => ({ ...r, perms: [...r.perms] })),
    members: [{ playerId: founder.id, name: founder.name, roleId: 'leader', joinedAt: now, contribution: 0 }], invites: [], banned: [], xp: 0, chat: [], log: [`${founder.name} fundou o clã`] });
}
const member = (c: Clan, p: string) => c.members.find((m) => m.playerId === p);
const role = (c: Clan, id: string) => c.roles.find((r) => r.id === id);
export const can = (c: Clan, p: string, perm: Permission) => { const m = member(c, p); return !!m && !!role(c, m.roleId)?.perms.includes(perm); };
const rankOf = (c: Clan, p: string) => role(c, member(c, p)?.roleId ?? '')?.rank ?? 99;

export function invite(c: Clan, actor: string, target: string): Res {
  if (!can(c, actor, 'invite')) return err('FORBIDDEN');
  if (member(c, target)) return err('ALREADY_MEMBER');
  if (c.banned.includes(target)) return err('BANNED');
  return ok({ ...c, invites: c.invites.includes(target) ? c.invites : [...c.invites, target] });
}
export function join(c: Clan, p: { id: string; name: string }, now: number): Res {
  if (member(c, p.id)) return err('ALREADY_MEMBER');
  if (c.banned.includes(p.id)) return err('BANNED');
  if (!c.open && !c.invites.includes(p.id)) return err('NOT_INVITED');
  if (c.members.length >= C.maxMembers) return err('FULL');
  return ok({ ...c, invites: c.invites.filter((x) => x !== p.id), members: [...c.members, { playerId: p.id, name: p.name, roleId: 'member', joinedAt: now, contribution: 0 }], log: [...c.log, `${p.name} entrou`] });
}
export function leave(c: Clan, p: string): Res {
  const m = member(c, p); if (!m) return err('NOT_MEMBER');
  if (m.roleId === 'leader' && c.members.length > 1) return err('LEADER_MUST_TRANSFER');
  return ok({ ...c, members: c.members.filter((x) => x.playerId !== p), log: [...c.log, `${m.name} saiu`] });
}
export function kick(c: Clan, actor: string, target: string, ban = false): Res {
  if (!can(c, actor, 'kick')) return err('FORBIDDEN');
  const t = member(c, target); if (!t) return err('NOT_MEMBER');
  if (rankOf(c, target) <= rankOf(c, actor)) return err('OUTRANKED');
  return ok({ ...c, members: c.members.filter((x) => x.playerId !== target), banned: ban ? [...c.banned, target] : c.banned, log: [...c.log, `${t.name} foi removido${ban ? ' e banido' : ''}`] });
}
/** Create/replace a custom role. Nobody can create a role at or above their own authority, nor grant permissions they lack. */
export function upsertRole(c: Clan, actor: string, r: ClanRole): Res {
  if (!can(c, actor, 'editRoles')) return err('FORBIDDEN');
  if (r.id === 'leader' || r.rank <= rankOf(c, actor)) return err('OUTRANKED');
  if (!nameOk(r.name)) return err('BAD_NAME');
  const mine = role(c, member(c, actor)!.roleId)!.perms;
  if (r.perms.some((p) => !mine.includes(p) || !PERMISSIONS.includes(p))) return err('FORBIDDEN');
  const roles = role(c, r.id) ? c.roles.map((x) => (x.id === r.id ? { ...r, perms: [...r.perms] } : x)) : [...c.roles, { ...r, perms: [...r.perms] }];
  return ok({ ...c, roles });
}
export function deleteRole(c: Clan, actor: string, roleId: string): Res {
  if (!can(c, actor, 'editRoles')) return err('FORBIDDEN');
  if (['leader', 'member'].includes(roleId)) return err('FORBIDDEN');
  if (!role(c, roleId)) return err('NO_ROLE');
  if (c.members.some((m) => m.roleId === roleId)) return err('ROLE_IN_USE');
  return ok({ ...c, roles: c.roles.filter((r) => r.id !== roleId) });
}
export function assignRole(c: Clan, actor: string, target: string, roleId: string): Res {
  if (!can(c, actor, 'assignRoles')) return err('FORBIDDEN');
  const r = role(c, roleId); if (!r) return err('NO_ROLE');
  if (!member(c, target)) return err('NOT_MEMBER');
  if (roleId === 'leader') return err('FORBIDDEN'); // use transferLeadership
  if (r.rank <= rankOf(c, actor) || rankOf(c, target) <= rankOf(c, actor)) return err('OUTRANKED');
  return ok({ ...c, members: c.members.map((m) => (m.playerId === target ? { ...m, roleId } : m)) });
}
export function transferLeadership(c: Clan, actor: string, target: string): Res {
  if (member(c, actor)?.roleId !== 'leader') return err('FORBIDDEN');
  if (!member(c, target)) return err('NOT_MEMBER');
  return ok({ ...c, members: c.members.map((m) => (m.playerId === actor ? { ...m, roleId: 'officer' } : m.playerId === target ? { ...m, roleId: 'leader' } : m)) });
}
/** Contribution XP (e.g. from members' finished matches). Clan level is cosmetic/social — never combat power. */
export function contribute(c: Clan, p: string, xp: number): Res {
  if (!member(c, p)) return err('NOT_MEMBER');
  const x = Math.max(0, Math.floor(xp));
  return ok({ ...c, xp: c.xp + x, members: c.members.map((m) => (m.playerId === p ? { ...m, contribution: m.contribution + x } : m)) });
}
export const clanLevel = (c: Clan) => 1 + Math.floor(c.xp / C.xpPerLevel);

export const BLOCKED = /\b(https?:\/\/|www\.)/i;
export function postChat(c: Clan, p: string, text: string, now: number): Res {
  if (!member(c, p)) return err('NOT_MEMBER');
  const t = text.trim();
  if (!t || t.length > C.chatMax || BLOCKED.test(t)) return err('BAD_TEXT');
  const id = (c.chat.at(-1)?.id ?? 0) + 1;
  return ok({ ...c, chat: [...c.chat, { id, playerId: p, text: t, at: now }].slice(-200) });
}
export function hideChat(c: Clan, actor: string, msgId: number): Res {
  if (!can(c, actor, 'moderateChat')) return err('FORBIDDEN');
  if (!c.chat.some((m) => m.id === msgId)) return err('NOT_FOUND');
  return ok({ ...c, chat: c.chat.map((m) => (m.id === msgId ? { ...m, hidden: true } : m)) });
}
export function searchClans(list: Clan[], q: string): Clan[] {
  const s = q.trim().toLowerCase();
  return list.filter((c) => !s || c.name.toLowerCase().includes(s) || c.tag.toLowerCase().includes(s)).sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
}
/** Reserved features: always refused while their flag is off. */
export function territoryAction(_c: Clan): Res { return C.flags.territories ? err('NOT_FOUND') : err('FEATURE_DISABLED'); }
