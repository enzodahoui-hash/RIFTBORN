import { createStore } from '@/state/store';
import { api } from './api';

/** Server-computed account progress (organization level, rating). Display only. */
export interface Me {
  account: { id: string; username: string; displayName: string; role: string } | null;
  progress: { orgXp: number; matches: number; wins: number; tutorialDone?: boolean; level: { level: number; xpInLevel: number; xpForNext: number; progress: number } } | null;
  rating: { mmr?: number; games: number; wins: number; losses: number; draws: number; rp?: number; rank: string } | null;
  activeMatch: string | null;
}
export const meStore = createStore<Me>('me-cache', { account: null, progress: null, rating: null, activeMatch: null });
export async function loadMe() { const r = await api<Me>('GET', '/api/me'); meStore.set({ account: r.account, progress: r.progress, rating: r.rating, activeMatch: r.activeMatch }); return r; }
