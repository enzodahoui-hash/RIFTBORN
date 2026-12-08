/**
 * World map (V3 addendum): Ilha das Sombras is separate; seven regions are navigated through menus (no open world).
 * Pure: progress is derived from the player's real units and the official cast. No invented region names: the
 * secondary names on the reference image are provisional, so regions are labelled by their official origin.
 */
import { OFFICIAL_ORIGIN_IDS, type OfficialOriginId } from '../domain/types.ts';

export interface CastEntry { id: string; origin: string; status?: string }
export interface OwnedUnit { characterId: string; owner: string; destroyed?: boolean }
export interface RegionProgress { origin: OfficialOriginId; castSize: number; discovered: number; units: number; pct: number | null; castPending: boolean }

/** Region placement on the composed board (percent). Eclipse sits apart: the Ilha das Sombras. */
export const REGION_LAYOUT: Record<OfficialOriginId, { x: number; y: number; w: number; island: boolean }> = {
  'ordem-do-eclipse': { x: 4, y: 4, w: 34, island: true },
  vertice: { x: 44, y: 2, w: 34, island: false },
  ferrum: { x: 70, y: 26, w: 29, island: false },
  veu: { x: 6, y: 40, w: 28, island: false },
  'coroa-partida': { x: 36, y: 32, w: 32, island: false },
  desvio: { x: 22, y: 64, w: 30, island: false },
  instinto: { x: 60, y: 60, w: 34, island: false },
};

export function regionProgress(cast: CastEntry[], units: OwnedUnit[], player: string): RegionProgress[] {
  const mine = units.filter((u) => u.owner === player && !u.destroyed);
  return OFFICIAL_ORIGIN_IDS.map((origin) => {
    const ids = new Set(cast.filter((c) => c.origin === origin && c.status === 'oficial').map((c) => c.id));
    const own = mine.filter((u) => ids.has(u.characterId));
    const discovered = new Set(own.map((u) => u.characterId)).size;
    return { origin, castSize: ids.size, discovered, units: own.length, pct: ids.size ? Math.round((discovered / ids.size) * 100) : null, castPending: ids.size === 0 };
  });
}

/** World progress = distinct official characters discovered / official cast (null while there is no cast). */
export function worldProgress(regions: RegionProgress[]): { discovered: number; total: number; pct: number | null } {
  const total = regions.reduce((a, r) => a + r.castSize, 0), discovered = regions.reduce((a, r) => a + r.discovered, 0);
  return { discovered, total, pct: total ? Math.round((discovered / total) * 100) : null };
}
