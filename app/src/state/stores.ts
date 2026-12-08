import { createStore } from './store';

export interface Settings {
  quality: 'auto' | 'low' | 'medium' | 'high' | 'ultra';
  reduceMotion: 'auto' | 'on' | 'off';
  heavyFx: boolean;
  volume: { master: number; music: number; sfx: number; ui: number };
  muted: boolean;
  musicOn: boolean;
  captions: boolean;
  highContrast: boolean;
  textScale: number;
  demoBadges: boolean;
}
export const settingsStore = createStore<Settings>('settings', {
  quality: 'auto', reduceMotion: 'auto', heavyFx: true,
  volume: { master: 0.7, music: 0.5, sfx: 0.8, ui: 0.6 }, muted: false, musicOn: false, captions: false,
  highContrast: false, textScale: 1, demoBadges: true,
});

export interface Profile {
  founded: boolean; orgName: string; leaderName: string; avatar: number; emblem: number; primary: string; secondary: string; motto: string;
  // DEMO progression values — final progression is an open design decision
  level: number; xp: number; xpNext: number; coins: number; gems: number; energyTokens: number;
}
export const profileStore = createStore<Profile>('profile', {
  founded: false, orgName: 'Cinza & Cia', leaderName: 'Líder', avatar: 0, emblem: 0, primary: '#d9a441', secondary: '#7c52ff', motto: '',
  level: 12, xp: 340, xpNext: 800, coins: 12480, gems: 86, energyTokens: 5,
});

// Stored colours are interpolated into inline styles: accept only #rrggbb (prevents CSS injection via tampered localStorage).
const HEX = /^#[0-9a-f]{6}$/i;
{ const p0 = profileStore.get(); const fix: Partial<Profile> = {};
  if (!HEX.test(p0.primary)) fix.primary = '#d9a441'; if (!HEX.test(p0.secondary)) fix.secondary = '#7c52ff';
  if (typeof p0.emblem !== 'number') fix.emblem = 0; if (typeof p0.avatar !== 'number') fix.avatar = 0;
  if (Object.keys(fix).length) profileStore.set(fix); }

export interface Library { favorites: string[]; protectedIds: string[]; wishlist: string[]; votes: Record<string, string>; inspected: string[] }
export const libraryStore = createStore<Library>('library', { favorites: [], protectedIds: [], wishlist: [], votes: {}, inspected: [] });

export interface SavedDeck { id: string; name: string; slots: (string | null)[] }
export interface Decks { decks: SavedDeck[]; activeId: string | null; modeId?: string }
export const decksStore = createStore<Decks>('decks', { decks: [], activeId: null });

export const toggleIn = (list: string[], id: string) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
