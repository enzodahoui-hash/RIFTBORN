/** Per-account server documents (progress, rating, decks) with optimistic versions. Single writer: this module. */
import type { Db } from './db.ts';
import { emptyCampaign, type CampaignDoc } from '../src/meta/campaign.ts';

export interface Progress { orgXp: number; levelsGranted: number; matches: number; wins: number; npcDay?: string; npcPaid?: number; winDay?: string; tutorialDone?: boolean }
export interface Rating { mmr: number; games: number; wins: number; losses: number; draws: number; rp?: number; bestRp?: number }
export interface Deck { id: string; name: string; unitIds: string[]; updatedAt: number }
export interface Decks { decks: Deck[] }
type Kinds = { progress: Progress; rating: Rating; decks: Decks; quests: unknown; campaign: CampaignDoc; social: { blocked: string[] }; tourn: { prizeWeeks: string[] } };
const DEFAULTS: Kinds = { progress: { orgXp: 0, levelsGranted: 1, matches: 0, wins: 0 }, rating: { mmr: 1000, games: 0, wins: 0, losses: 0, draws: 0 }, decks: { decks: [] }, quests: null, campaign: emptyCampaign(), social: { blocked: [] }, tourn: { prizeWeeks: [] } };

export function getDoc<K extends keyof Kinds>(db: Db, account: string, kind: K): Kinds[K] {
  const r = db.prepare('SELECT doc FROM player_docs WHERE account_id = ? AND kind = ?').get(account, kind) as { doc: string } | undefined;
  return r ? (JSON.parse(r.doc) as Kinds[K]) : structuredClone(DEFAULTS[kind]);
}
/** Must be called inside a transaction by the caller when it is part of a larger unit of work. */
export function putDoc<K extends keyof Kinds>(db: Db, account: string, kind: K, doc: Kinds[K]) {
  db.prepare(`INSERT INTO player_docs (account_id, kind, doc, version, updated_at) VALUES (?, ?, ?, 1, ?)
    ON CONFLICT(account_id, kind) DO UPDATE SET doc = excluded.doc, version = version + 1, updated_at = excluded.updated_at`).run(account, kind, JSON.stringify(doc), Date.now());
}

/** Elo-style update (K=32). PROPOSTA PROVISÓRIA; the 8 V4 ladders reuse it per ladder key later. */
export function eloUpdate(a: number, b: number, scoreA: 0 | 0.5 | 1, k = 32): [number, number] {
  const ea = 1 / (1 + 10 ** ((b - a) / 400));
  const d = Math.round(k * (scoreA - ea));
  return [a + d, b - d];
}

/** V5 §6 visible ranks by rank points (separate from hidden MMR). */
export const RANKS = [['Escória', 0], ['Iniciante', 200], ['Mediano', 450], ['Avançado', 750], ['Superior', 1100], ['Mestre', 1500], ['Lenda', 2000], ['Desafiante', 2600]] as const;
export const rankOf = (rp = 0) => { let r: string = RANKS[0][0]; for (const [n, min] of RANKS) if (rp >= min) r = n; return r; };
