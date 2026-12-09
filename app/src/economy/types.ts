/**
 * ECONOMY DOMAIN TYPES — pure, no UI/network/storage. Relative `.ts` imports only (runs in Node tests).
 * Production rule: every operation below runs on the authoritative server. The browser build only hosts a
 * LOCAL DEMO economy (see app/src/econ-client) that is NOT production and is not tamper-proof.
 */
export type PlayerId = string;
export type CompRarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico';
export const COMP_RARITIES: CompRarity[] = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
export type RelicTier = 'comum' | 'raro' | 'epico' | 'lendario' | 'eclipse';
export const RELIC_TIERS: RelicTier[] = ['comum', 'raro', 'epico', 'lendario', 'eclipse'];
export type CosmeticRelicTier = 'comum' | 'raro' | 'epico';
export type RelicKind = 'recrutamento' | 'cosmetico';
/** Aesthetic scale, independent from competitive rarity. Names are NOT approved (placeholders E1..E5). */
export type AestheticTier = 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
export const AESTHETIC_TIERS: AestheticTier[] = ['E1', 'E2', 'E3', 'E4', 'E5'];

/** Where value came from. "premium" taints everything derived from it (no conversion into credits). */
export type Provenance = 'free' | 'premium';
export type AcqSource = 'inicial' | 'pve' | 'pvp' | 'missao' | 'evento' | 'conquista' | 'campanha' | 'chefao' | 'progressao' | 'compra-creditos'
  | 'relicario' | 'oficina' | 'fragmentos' | 'mercado' | 'troca' | 'leilao' | 'ordem' | 'loja-premium' | 'lab' | 'inicial';

export interface IVs { forca: number; impacto: number; tecnica: number }
export type LockKind = 'listing' | 'auction' | 'trade' | 'match' | 'protected';
export interface HistoryEv { at: number; kind: string; text: string; from?: PlayerId; to?: PlayerId; ref?: string }

/** An individual character copy. IVs are permanent; cosmetics never change combat. */
export interface Unit {
  id: string; characterId: string; owner: PlayerId;
  iv: IVs; serial: number;               // serial per character (emission order)
  rarity?: CompRarity;                   // copied from the catalogue at emission (market rules, V3)
  patternSeed: number;                   // permanent individual pattern
  finishId: string;
  level: number; training: number; mastery: number; // V4 §6: level 1–5 (competitive), mastery unlimited (cosmetic only)
  xp?: number;                           // total unit XP (server-settled matches only)
  bound?: { skinDefId: string; editionId?: string; serial?: number }; // special edition bound forever to this unit
  equippedSkin?: string;                 // CosmeticItem id (normal skin) — never transfers with the unit
  createdAt: number; source: AcqSource; tableVersion?: string; relicId?: string;
  locks: LockKind[]; destroyed?: boolean;
  history: HistoryEv[]; owners: { player: PlayerId; from: number; to?: number }[];
}

export type CosmeticKind = 'skin' | 'skinFragment' | 'finish' | 'frame' | 'emblem' | 'effect';
export interface CosmeticItem {
  id: string; kind: CosmeticKind; defId: string; owner: PlayerId;
  provenance: Provenance;                // premium-derived ⇒ not tradable (until monetization rules are approved)
  editionSerial?: number;                // numbered editions
  equippedOn?: string;                   // unit id (normal skins)
  locks: LockKind[]; createdAt: number; source: AcqSource; destroyed?: boolean;
  history: HistoryEv[];
}

export interface RelicItem {
  id: string; kind: RelicKind; tier: RelicTier | CosmeticRelicTier; region?: string; owner: PlayerId;
  source: AcqSource; provenance: Provenance; createdAt: number;
  opened?: { at: number; opKey: string; tableVersion: string; rewards: Reward[] };
}

export type Reward =
  | { t: 'unit'; unitId: string; characterId: string; rarity: CompRarity; perfect: boolean; zero: boolean; ivPct: number; /** first unit of this character the player ever held (presentation only) */ isNew?: boolean }
  | { t: 'charFragments'; characterId: string; amount: number }
  | { t: 'essence'; amount: number }
  | { t: 'skinFragment'; itemId: string; defId: string }
  | { t: 'skin'; itemId: string; defId: string }
  | { t: 'relicFragments'; key: string; amount: number }
  | { t: 'cosmetic'; itemId: string; kind: CosmeticKind; defId: string }
  | { t: 'credits'; amount: number };

/* ---------------------------------------------------------------- ledger */
/** Fungible assets. Never interchangeable unless an explicit operation converts them. */
export type Asset = 'credits' | 'premium' | 'essence' | 'essence-premium' | `charFrag:${string}` | `relicFrag:${string}` | `event:${string}`;
export interface Posting { account: string; asset: Asset; amount: number }
export interface JournalEntry { id: string; opKey: string; at: number; memo: string; postings: Posting[] }
export interface Hold { id: string; player: PlayerId; asset: Asset; amount: number; ref: string }

/* ---------------------------------------------------------------- market */
export type ItemRef = { type: 'unit'; id: string } | { type: 'cosmetic'; id: string };
export interface Listing { id: string; seller: PlayerId; item: ItemRef; price: number; createdAt: number; status: 'open' | 'sold' | 'cancelled'; buyer?: PlayerId }
export interface Bid { bidder: PlayerId; amount: number; at: number; holdId: string; status: 'leading' | 'outbid' | 'won' | 'released' }
export interface Auction {
  id: string; seller: PlayerId; item: ItemRef; startPrice: number; minIncrement: number; startsAt: number; endsAt: number;
  /** Originally scheduled end (anti-snipe extensions are capped relative to it). */
  scheduledEnd?: number;
  bids: Bid[]; status: 'open' | 'settled' | 'cancelled' | 'unsold'; createdAt: number;
}
export interface OrderCriteria { characterId?: string; rarity?: CompRarity; minIvPct?: number; minForca?: number; minImpacto?: number; minTecnica?: number; minLevel?: number; finishId?: string; editionId?: string }
export interface BuyOrder { id: string; buyer: PlayerId; criteria: OrderCriteria; maxPrice: number; holdId: string; createdAt: number; status: 'open' | 'filled' | 'cancelled'; filledWith?: string }
export interface TradeOffer { units: string[]; cosmetics: string[] }
export interface Trade {
  id: string; a: PlayerId; b: PlayerId; offer: Record<'a' | 'b', TradeOffer>; version: number;
  confirmed: Record<'a' | 'b', number | null>;   // confirmed version (reset on any modification)
  status: 'open' | 'done' | 'cancelled'; createdAt: number;
}
export interface Sale {
  id: string; at: number; channel: 'listing' | 'auction' | 'order'; item: ItemRef; seller: PlayerId; buyer: PlayerId; price: number; fee: number;
  bucket: string;                       // reference-price bucket (character + IV band + edition + finish…)
  suspicious?: string;                  // reason, excluded from reference prices
}

/* ---------------------------------------------------------------- state */
export interface PlayerRec { id: PlayerId; name: string; kind: 'human' | 'bot' | 'system'; linkGroup?: string; pityRare?: number }
export interface AuditEv { at: number; opKey: string; type: string; actor: string; detail: string }
export interface RngLogEntry { n: number; context: string; value: number; range: number }

export interface EconState {
  env: 'dev' | 'demo' | 'prod';          // lab operations are refused in 'prod'
  configVersion: string;
  seed: number; rngCounter: number; rngLog: RngLogEntry[];
  idCounter: number; now: number;
  players: Record<PlayerId, PlayerRec>;
  balances: Record<string, Partial<Record<Asset, number>>>;
  journal: JournalEntry[];
  holds: Record<string, Hold>;
  units: Record<string, Unit>;
  cosmetics: Record<string, CosmeticItem>;
  relics: Record<string, RelicItem>;
  serials: Record<string, number>;       // per character emission counter
  editions: Record<string, number>;      // issued count per numbered edition
  listings: Record<string, Listing>; auctions: Record<string, Auction>; orders: Record<string, BuyOrder>; trades: Record<string, Trade>;
  sales: Sale[];
  processed: Record<string, { fp: string; result: unknown }>;   // idempotency store
  audit: AuditEv[];
}

export type EconErrorCode =
  | 'IDEMPOTENCY_CONFLICT' | 'UNKNOWN_PLAYER' | 'NOT_OWNER' | 'NOT_FOUND' | 'LOCKED' | 'NOT_TRADABLE' | 'INSUFFICIENT_FUNDS'
  | 'BAD_AMOUNT' | 'ALREADY_OPENED' | 'NOT_ALLOWED_IN_ENV' | 'NOT_PURCHASABLE' | 'BAD_INPUT' | 'EDITION_SOLD_OUT' | 'NO_ELIGIBLE'
  | 'MYTHIC_RESTRICTED' | 'BOUND_ITEM' | 'EQUIPPED' | 'NEEDS_ACK' | 'PROTECTED' | 'SELF_TRADE' | 'RELATED_ACCOUNT' | 'BID_TOO_LOW' | 'AUCTION_CLOSED'
  | 'AUCTION_OPEN' | 'HAS_BIDS' | 'VERSION_MISMATCH' | 'ORDER_MISMATCH' | 'PREMIUM_TAINT' | 'NOT_RELEASED' | 'INVARIANT';
export class EconError extends Error { code: EconErrorCode; constructor(code: EconErrorCode, msg?: string) { super(msg ?? code); this.code = code; } }
