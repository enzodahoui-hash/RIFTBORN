/**
 * SINGLE INVENTORY (V5 §1.2). Every unit the player sees in Collection, Decks, Arena, Gallery, Market and
 * Workshop is a server-owned `Unit` from the economy replica, addressed by its unitId. The old demo
 * collection (`demo/units.ts`) is not used by any real flow.
 */
import { useEffect, useState } from 'preact/hooks';
import type { CardUnit, FinishId, SkinId, HistoryEntry } from '@/domain/types';
import type { Unit, EconState } from '@/economy/types.ts';
import { econ, subscribe, ME, ctx } from '@/econ-client/host';
import { RULESET } from '@/combat/content.ts';

const FINISHES: FinishId[] = ['original', 'chrome', 'gold', 'prisma', 'obsidiana', 'cosmica'];
const SKIN_BY_TIER: Record<string, SkinId> = { sobrevivente: 'sobrevivente', corrompida: 'corrompida', ascendida: 'ascendida' };
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const HIST: Record<string, HistoryEntry['kind']> = { emissao: 'recrutada', transferencia: 'trocada', nivel: 'vencedora', edicao: 'evento', descarte: 'evento' };

function skinOf(s: EconState, u: Unit): SkinId {
  const id = u.bound?.skinDefId ?? (u.equippedSkin ? s.cosmetics[u.equippedSkin]?.defId : undefined);
  if (!id) return 'original';
  return (Object.keys(SKIN_BY_TIER).find((k) => id.includes(k)) as SkinId | undefined) ?? 'original';
}

/** Server unit → view model used by the card components. Nothing here changes rules or ownership. */
export function toCardUnit(u: Unit, s: EconState = econ()): CardUnit {
  const finish = (FINISHES as string[]).includes(u.finishId) ? (u.finishId as FinishId) : 'original';
  const ed = u.bound?.editionId ? ctx.cat.editions.find((e) => e.id === u.bound!.editionId) : undefined;
  return {
    id: u.id, characterId: u.characterId,
    iv: { a: u.iv.forca, b: u.iv.impacto, c: u.iv.tecnica },
    cosmetic: {
      skin: skinOf(s, u), finish, variant: (['A', 'B', 'C'] as const)[u.patternSeed % 3], patternSeed: u.patternSeed,
      serial: u.bound?.serial && ed?.cap ? { n: u.bound.serial, of: ed.cap } : undefined,
      edition: ed?.name ?? `Emissão nº ${u.serial}`, season: 'Alpha', limited: !!u.bound,
    },
    acquiredAt: day(u.createdAt),
    history: u.history.slice(-12).map((h) => ({ at: day(h.at), kind: HIST[h.kind] ?? 'evento', text: h.text })),
    owners: u.owners.map((o) => ({ org: o.player === ME ? '__own__' : s.players[o.player]?.name ?? 'Jogador', from: day(o.from), to: o.to ? day(o.to) : undefined })),
    stats: { battles: 0, wins: 0 },   // per-unit match stats are not tracked by the server yet (shown as level/XP instead)
    demo: false,
  };
}

let cacheFor: EconState | null = null; let cacheMe = ''; let cache: CardUnit[] = []; let byId: Record<string, CardUnit> = {};
/** Units owned by the logged-in account (not destroyed), newest first. Memoised per replica version. */
export function myUnits(): CardUnit[] {
  const s = econ();
  if (s !== cacheFor || ME !== cacheMe) {
    cacheFor = s; cacheMe = ME;
    cache = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed).sort((a, b) => b.createdAt - a.createdAt).map((u) => toCardUnit(u, s));
    byId = Object.fromEntries(cache.map((u) => [u.id, u]));
  }
  return cache;
}
export const myUnit = (id: string): CardUnit | undefined => { myUnits(); return byId[id]; };
/** Raw server unit (level, xp, locks) for any unit visible in the replica. */
export const rawUnit = (id: string): Unit | undefined => econ().units[id];
/** Usable in a deck/match: owned, not listed/auctioned/in trade, not a legacy character. */
export function isUsable(id: string): boolean {
  const u = econ().units[id];
  return !!u && u.owner === ME && !u.destroyed && !u.locks.some((l) => l === 'listing' || l === 'auction' || l === 'trade') && RULESET.characters[u.characterId]?.status !== 'legado';
}
export const ownedCharacters = () => new Set(myUnits().map((u) => u.characterId));

export function useMyUnits(): CardUnit[] {
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((n) => n + 1)), []);
  return myUnits();
}
