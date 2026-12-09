// Domain model — pure types, no UI imports. Separation requested by the brief:
//   Character (shared definition)  vs  CardUnit (individual copy)
//   Competitive attributes (IVs, stats)  vs  Cosmetic attributes (skin, finish, pattern, serial)
// NOTHING here defines final rules. See docs/game-design/ for the (future) GDD.

/** The 6 prototype origins — archived as LEGACY development content (kept playable as filler; never deleted). */
export type LegacyOriginId = 'sindicato' | 'imperio' | 'submundo' | 'projeto-zero' | 'selvagens' | 'abismo';
/** The 7 official RIFTBORN origins. */
export type OfficialOriginId = 'ordem-do-eclipse' | 'vertice' | 'ferrum' | 'coroa-partida' | 'instinto' | 'veu' | 'desvio';
export type OriginId = LegacyOriginId | OfficialOriginId;
export const LEGACY_ORIGIN_IDS: readonly LegacyOriginId[] = ['sindicato', 'imperio', 'submundo', 'projeto-zero', 'selvagens', 'abismo'];
export const OFFICIAL_ORIGIN_IDS: readonly OfficialOriginId[] = ['ordem-do-eclipse', 'vertice', 'ferrum', 'coroa-partida', 'instinto', 'veu', 'desvio'];
export const isLegacyOrigin = (o: string): o is LegacyOriginId => (LEGACY_ORIGIN_IDS as readonly string[]).includes(o);
export type RarityId = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico';
export type FinishId = 'original' | 'chrome' | 'gold' | 'prisma' | 'obsidiana' | 'cosmica';
export type SkinId = 'original' | 'sobrevivente' | 'corrompida' | 'ascendida';

export interface AbilityDef { name: string; text: string }

/** Shared definition of a character (what a "species" is). */
export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  origin: OriginId;
  rarity: RarityId; // character rarity
  baseStars: number;
  basePower: number; // DEMO values
  baseDamage: number; // DEMO values
  ability: AbilityDef; // DEMO text
  lore: string;
  tagline: string;
  /** 'oficial' = RIFTBORN cast; 'legado' = archived prototype content */
  status?: 'oficial' | 'legado';
}

export interface SkinDef {
  id: SkinId;
  name: string;
  rarity: RarityId; // skin rarity (independent from character rarity)
  season: string;
  eventId?: string;
  narrative: string;
}

/** Competitive-side individual values (hidden-ish, per copy). Range 0..IV_MAX. */
export interface IVs { a: number; b: number; c: number }

/** Cosmetic-side per-copy attributes. Never affect competitive power by default. */
export interface CosmeticAttrs {
  skin: SkinId;
  finish: FinishId;
  variant: 'A' | 'B' | 'C'; // artistic variant
  patternSeed: number;
  serial?: { n: number; of: number };
  edition: string;
  season: string;
  limited: boolean;
}

export interface HistoryEntry { at: string; kind: 'forjada' | 'recrutada' | 'comprada' | 'trocada' | 'vencedora' | 'evento'; text: string }
export interface OwnerEntry { org: string; from: string; to?: string }

/** An individual copy of a character. */
export interface CardUnit {
  id: string;
  characterId: string;
  iv: IVs;
  cosmetic: CosmeticAttrs;
  acquiredAt: string;
  history: HistoryEntry[];
  owners: OwnerEntry[];
  stats: { battles: number; wins: number };
  demo: boolean; // true only for showcase/NPC cards; server-owned units are false
}

export interface MarketListing {
  id: string;
  unitId: string;
  seller: string;
  kind: 'fixo' | 'leilao';
  price: number;
  endsInMin?: number;
  bids?: number;
}
