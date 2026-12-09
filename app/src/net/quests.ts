/** V5 §5 client: missions, login calendar and pass are SERVER data. The client only displays and asks to claim. */
import { createStore } from '@/state/store';
import { api, ApiError } from './api';
import { adoptReplica } from '@/econ-client/host';
import { loadMe } from './me';
import type { EconState } from '@/economy/types';
import type { QReward } from '@/meta/quests';

export interface MissionRow { id: string; label: string; target: number; progress: number; claimed: boolean; reward: QReward; period: string; day?: string }
export interface QuestView {
  version: string;
  days: { day: string; missions: MissionRow[] }[];
  weekly: { key: string; missions: MissionRow[] }; monthly: { key: string; missions: MissionRow[] }; permanent: MissionRow[];
  login: { claims: number; nextStep: number; available: boolean; calendar: QReward[] };
  pass: { season: number; xp: number; level: number; levels: number; xpPerLevel: number; claimed: number[]; track: { level: number; reward: QReward; claimed: boolean; unlocked: boolean }[] };
}
export const questsStore = createStore<{ v: QuestView | null }>('quests-cache', { v: null });
export async function loadQuests() { const v = await api<QuestView>('GET', '/api/quests'); questsStore.set({ v }); return v; }

export type ClaimArgs = { kind: 'mission'; id: string; day?: string } | { kind: 'login' } | { kind: 'pass'; level: number };
export async function claim(args: ClaimArgs): Promise<{ ok: true; granted: QReward & { relicId?: string; levelUps?: number[] } } | { ok: false; message: string }> {
  try {
    const r = await api<{ ok: true; granted: QReward & { relicId?: string; levelUps?: number[] }; quests: QuestView; state: EconState }>('POST', '/api/quests/claim', args);
    adoptReplica(r.state); questsStore.set({ v: r.quests });
    if (r.granted.orgXp) void loadMe().catch(() => undefined);
    return { ok: true, granted: r.granted };
  } catch (e) { return { ok: false, message: e instanceof ApiError ? e.message : 'Erro inesperado.' }; }
}

const TIER: Record<string, string> = { comum: 'Comum', raro: 'Raro', epico: 'Épico', lendario: 'Lendário', eclipse: 'Eclipse' };
export function rewardText(r: QReward): string {
  const p: string[] = [];
  if (r.credits) p.push(`${r.credits} créditos`);
  if (r.essence) p.push(`${r.essence} essência`);
  if (r.eclipseFrags) p.push(`${r.eclipseFrags} fragmentos Eclipse`);
  if (r.relic) p.push(`Relicário ${TIER[r.relic] ?? r.relic}`);
  if (r.orgXp) p.push(`${r.orgXp} XP da organização`);
  if (r.passXp) p.push(`${r.passXp} XP de passe`);
  return p.join(' + ');
}
