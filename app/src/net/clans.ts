/** V5 §6 client: clans are SERVER data. The client displays and sends actions; the server checks every permission. */
import { createStore } from '@/state/store';
import { api, ApiError } from './api';
import { adoptReplica } from '@/econ-client/host';
import type { EconState } from '@/economy/types';
import type { ClanRole, Permission } from '@/meta/clans';
import type { QReward } from '@/meta/quests';

export interface ClanListRow { id: string; name: string; tag: string; open: boolean; members: number; level: number; weeklyXp: number; description: string }
export interface ClanMember { playerId: string; name: string; roleId: string; joinedAt: number; contribution: number; lastActive: number; weekActivity: number; blocked: boolean }
export interface ClanChat { id: number; playerId: string; text: string; at: number; hidden?: boolean }
export interface MyClan {
  id: string; name: string; tag: string; description: string; open: boolean; xp: number; level: { level: number; into: number; next: number };
  roles: ClanRole[]; members: ClanMember[]; chat: ClanChat[]; log: string[];
  requests: { playerId: string; name: string; at: number }[]; reports: { msgId: number; by: string; at: number; reason: string }[];
  pendingTransfer: { from: string; to: string; at: number } | null;
  week: { key: string; xp: number; matches: number; wins: number; campaign: number; mine: number };
  missions: { id: string; label: string; target: number; progress: number; claimed: boolean; reward: QReward }[];
  me: { id: string; roleId: string; perms: Permission[] };
  version: string; flags: { territories: boolean; wars: boolean; alliances: boolean };
}
export interface ClanView { clan: MyClan | null; invites: { id: string; name: string; tag: string }[] }

export const clanStore = createStore<{ v: ClanView | null }>('clan-cache', { v: null });
export async function loadClan() { const v = await api<ClanView>('GET', '/api/clan'); clanStore.set({ v }); return v; }
export async function searchClans(q: string) { return (await api<{ clans: ClanListRow[] }>('GET', `/api/clans?q=${encodeURIComponent(q)}`)).clans; }
export async function clanAct(op: string, args: Record<string, unknown> = {}): Promise<{ ok: true; result: any } | { ok: false; message: string }> {
  try {
    const r = await api<{ ok: true; result: any; clan: ClanView; state?: EconState }>('POST', '/api/clan/action', { op, ...args });
    if (r.state) adoptReplica(r.state);
    clanStore.set({ v: r.clan });
    return { ok: true, result: r.result };
  } catch (e) { return { ok: false, message: e instanceof ApiError ? e.message : 'Erro inesperado.' }; }
}
