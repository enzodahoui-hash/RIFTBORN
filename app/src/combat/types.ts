/**
 * COMBAT DOMAIN — pure types. No UI, no DOM, no I/O.
 * This module is the "domain-core" of docs/game-design/architecture: it must run headless
 * (Node tests, simulator, future authoritative server) with identical results.
 * Imports use explicit `.ts` extensions so Node can execute the files directly.
 */
import type { OriginId, RarityId } from '../domain/types.ts';
export type { OriginId, RarityId };

export type Side = 'p1' | 'p2';
export const other = (s: Side): Side => (s === 'p1' ? 'p2' : 'p1');

/* ------------------------------------------------------------------ abilities */

/** Conditions an ability/bonus/synergy may require. Evaluated against a round snapshot (step 6–7). */
export type Condition =
  | { k: 'firstRound' }
  | { k: 'lastRound' }
  | { k: 'prevRound'; result: 'win' | 'lose' }
  | { k: 'lifeCmp'; op: 'lt' | 'gt' }                       // own life vs opponent life
  | { k: 'oppLifeLte'; n: number }                          // opponent life (round snapshot, before damage) ≤ n
  | { k: 'investedGte'; n: number }                          // energy invested this round ≥ n
  | { k: 'investedLte'; n: number }
  | { k: 'energyLeftGte'; n: number }                        // energy remaining after consumption
  | { k: 'allyInHand'; characterId: string }
  | { k: 'allyUsed'; characterId: string }                   // used in a previous round
  | { k: 'opponentIs'; characterId: string }                 // the revealed opposing card
  | { k: 'originActive'; origin: OriginId }                  // own origin bonus active (composition)
  | { k: 'evenRound' }                                      // V5 bosses: rounds 2 and 4
  | { k: 'lifeLte'; n: number }                             // own life at the start of the round ≤ n
  | { k: 'not'; c: Condition };

/**
 * Effects. `target` is relative to the card that owns the effect: 'self' = own card/player, 'opp' = opposing.
 * Numeric limits: `min` / `max` bound the AFFECTED value (e.g. "Poder -2, mín. 1").
 */
export type Effect =
  | { e: 'power'; amount: number; target: 'self' | 'opp'; min?: number }
  | { e: 'attack'; amount: number; target: 'self' | 'opp'; min?: number }
  | { e: 'attackPct'; pct: number; target: 'self' | 'opp' }
  | { e: 'damage'; amount: number; target: 'self' | 'opp'; min?: number; max?: number }    // damage this card deals if it wins
  | { e: 'damageTaken'; amount: number; min?: number }                                    // damage this card receives if it loses
  | { e: 'blockAbility' }                                    // opposing card's abilities are cancelled this round
  | { e: 'blockBonus' }                                      // opposing origin bonus cancelled this round
  | { e: 'protect'; what: 'power' | 'attack' | 'damage' | 'ability' | 'bonus' }
  | { e: 'heal'; amount: number }                            // own life (capped by mode.maxLife)
  | { e: 'gainEnergy'; amount: number }                      // own energy (capped by mode.maxEnergy)
  | { e: 'drainEnergy'; amount: number }                     // opponent loses energy (respects reserve rule)
  | { e: 'poison'; amount: number; min: number; rounds?: number; stack?: boolean } // opponent loses `amount` at each later round end, never below `min`; stack:false ⇒ one active application per ability
  | { e: 'regen'; amount: number; rounds?: number };          // own life at each later round end

/** When the effect resolves. 'reveal' = stat/blocking phase (steps 7–13). Others = after damage (step 16). */
export type Trigger = 'reveal' | 'win' | 'lose' | 'after';

export type AbilitySource = 'ability' | 'bonus' | 'synergy' | 'arena' | 'boss';
/** V5 §4 PvE boss mechanic: public rule attached to ONE side of a match (never used in PvP). */
export interface BossMutator { id: string; boss: string; text: string; ability: AbilityDef }

export interface AbilityDef {
  id: string;
  name: string;
  text: string;            // player-facing description (generated text must match effects)
  trigger: Trigger;
  conditions: Condition[]; // all must hold
  effects: Effect[];
  /** 0..1, shown to the player. Undefined = always. Rolled with the authoritative RNG. */
  chance?: number;
  priority: number;        // ordering only where order matters (documented in combat math doc)
  /** max activations per match (undefined = unlimited) */
  perMatch?: number;
  /** false = cannot be cancelled by blockAbility/blockBonus (rare, explicit) */
  blockable?: boolean;
  /** V4: provisional proposal, not approved */
  provisional?: boolean;
}

export interface OriginBonusDef {
  origin: OriginId;
  name: string;
  ability: AbilityDef;      // effects apply only to cards of this origin
  provisional: true;
}

export type SynergyScope = 'hand' | 'deck' | 'used' | 'round';
export interface SynergyDef {
  id: string;
  name: string;
  kind: 'irmaos' | 'lider' | 'criador' | 'aliados' | 'rivais';
  characters: string[];     // all must be present in `scope`
  scope: SynergyScope;
  appliesTo: string[];      // which character(s) receive the effect
  ability: AbilityDef;      // trigger/conditions/effects/duration semantics reuse the ability engine
  limitPerMatch?: number;
  text: string;
  provisional: true;
}

/* ------------------------------------------------------------------ content / balance */

/** 'oficial' = RIFTBORN cast; 'legado' = archived prototype content (kept playable as filler, never deleted). */
export type ContentStatus = 'oficial' | 'legado';

export interface CharacterCombatDef {
  id: string; name: string; origin: OriginId; rarity: RarityId;
  status?: ContentStatus;   // undefined = 'legado' for rulesets before r0.3.0
  stars: number;            // strategic cost 2..5 (IVs/skins never change it)
  power: number; damage: number;
  abilities: string[];      // ability ids (limits per rarity enforced by validateRuleset)
  /** V4: numbers/abilities are a PROVISIONAL proposal (not approved) — shown as such in the UI */
  provisional?: boolean;
}

/** Versioned, immutable balance table. A match copies what it needs at creation (snapshot). */
export interface Ruleset {
  id: string;               // e.g. "r0.2.0-exp"
  date: string;
  characters: Record<string, CharacterCombatDef>;
  abilities: Record<string, AbilityDef>;
  /** Only origins with an approved/experimental bonus appear (official origins without cast yet have none). */
  origins: Partial<Record<OriginId, OriginBonusDef>>;
  synergies: SynergyDef[];
  changelog: string[];
  /** IV/level → attack multiplier curve; absent ⇒ IVs neutral (older rulesets). */
  ivCurve?: 'v5-alpha';
}

/* ------------------------------------------------------------------ arenas / modes */

export interface ArenaEffect { id: string; name: string; text: string; ability: AbilityDef }
export interface ModeConfig {
  id: string; name: string; kind: 'pvp' | 'pve' | 'event' | 'lab';
  starLimit: number;
  deckSize: number;          // 8
  handSize: number;          // 4
  rounds: number;            // 4
  startLife: number; startEnergy: number;
  maxLife: number; maxEnergy: number;    // caps for healing / energy recovery
  decisionSeconds: number;               // authoritative timer (server); local NPC uses it too
  energyRegenPerRound: number;           // 0 in competitive
  allowedCharacters?: string[];          // undefined = all
  bannedCharacters?: string[];
  bannedAbilities?: string[];
  /** false ⇒ legacy (prototype) characters are refused by deck validation. Default: allowed (transition). */
  allowLegacy?: boolean;
  arenaEffects: ArenaEffect[];
  /** Fury: pay `cost` extra energy (not counted in attack) for +`damage` damage if the card wins. Absent ⇒ disabled. */
  fury?: { cost: number; damage: number };
  rewardsMultiplier: number;             // demo
  av: { music: 'combat' | 'menu'; theme: string };
  provisional: boolean;
  note?: string;
}

/* ------------------------------------------------------------------ IV / training contracts */

/** Contract for the (not yet designed) IV system. The engine only knows these hooks. */
export interface IvModifiers { attackPct: number; attackFlat: number; damage: number; source: 'neutral' | 'test' | 'iv' }
/** Contract for training/evolution (not yet designed). Permanent, applied to "base" stats. */
export interface TrainingModifiers { power: number; damage: number; level: number; source: 'neutral' | 'test' }

/* ------------------------------------------------------------------ players / decks */

export interface OwnedUnit { unitId: string; characterId: string; ivMods?: IvModifiers; training?: TrainingModifiers; locked?: boolean; skin?: string; finish?: string }
export interface PlayerEntry {
  id: string; name: string; kind: 'human' | 'npc';
  deck: string[];                 // unit ids
  collection: OwnedUnit[];        // units this player owns (ownership source of truth for validation)
  emblem?: number; color?: string;
}

/** A card in battle: a frozen snapshot, never mutated by the client. */
export interface Fighter {
  slot: number; unitId: string; characterId: string; name: string; origin: OriginId; rarity: RarityId;
  stars: number; basePower: number; baseDamage: number;     // base = ruleset + training (permanent)
  abilities: AbilityDef[]; ivMods: IvModifiers; training: TrainingModifiers;
  used: boolean; usedRound?: number;
  cosmetic?: { skin?: string; finish?: string };
}

/** `bonus` undefined ⇒ the origin has no bonus in this ruleset (never active). */
export interface OriginStatus { origin: OriginId; active: boolean; count: number; characters: string[]; bonus?: OriginBonusDef }

export interface PlayerState {
  id: string; name: string; kind: 'human' | 'npc'; emblem?: number; color?: string;
  life: number; energy: number;
  deck: Fighter[];                 // all 8 (public after the match? kept server-side)
  hand: Fighter[];                 // the 4 drawn — PUBLIC
  origins: OriginStatus[];         // composition-based status (persistent for the match)
  synergies: { id: string; active: boolean }[];
  statuses: Status[];
  autoActions: number; consecutiveAuto: number;
  roundsWon: number; damageDealt: number; energySpent: number;
}

export interface Status { id: string; kind: 'poison' | 'regen'; amount: number; min?: number; remaining: number | null; fromRound: number; source: string; abilityId?: string }

/* ------------------------------------------------------------------ actions / rounds */

export interface Action { matchId: string; round: number; side: Side; actionId: string; slot: number; energy: number; rulesetId: string; auto?: boolean; fury?: boolean }
export interface PendingChoice { actionId: string; slot: number; energy: number; auto: boolean; at: number; fury?: boolean }

export interface ModifierLog { stat: 'power' | 'attack' | 'attackPct' | 'damage' | 'damageTaken' | 'block' | 'protect' | 'life' | 'energy' | 'status'; side: Side; amount: number; source: AbilitySource; sourceId: string; sourceName: string; note?: string; cancelled?: string }

export interface CardCalc {
  side: Side; slot: number; characterId: string; energy: number; fury?: boolean;
  basePower: number; power: number; baseAttack: number; attack: number; damage: number;
  abilitiesBlocked: boolean; bonusBlocked: boolean;
}

export interface RoundRecord {
  round: number;
  initiative: Side; initiativeRoll: number;
  actions: Record<Side, { slot: number; energy: number; auto: boolean; actionId: string; fury?: boolean }>;
  calc: Record<Side, CardCalc>;
  winner: Side; tieBreak: 'none' | 'basePower' | 'initiative';
  damage: number;                     // effective damage applied by the winner
  lifeBefore: Record<Side, number>; lifeAfter: Record<Side, number>;
  energyBefore: Record<Side, number>; energyAfter: Record<Side, number>;
  modifiers: ModifierLog[];
  rolls: RngEntry[];
  koAfterDamage: boolean; koAfterEffects: boolean;
}

/* ------------------------------------------------------------------ RNG audit */

export interface RngEntry { n: number; kind: 'hand' | 'initiative' | 'chance' | 'auto' | 'ai'; context: string; value: number; range: number }

/* ------------------------------------------------------------------ match */

export type MatchStatus =
  | 'created' | 'validating' | 'drawing' | 'bonuses' | 'intro'
  | 'selecting' | 'waiting' | 'revealing' | 'resolving' | 'animating' | 'round_end'
  | 'ko' | 'finished' | 'rewarded' | 'aborted';

export interface MatchResult { outcome: 'win' | 'draw'; winner?: Side; reason: 'ko' | 'life' | 'energy' | 'draw' | 'simultaneous_ko' | 'forfeit' }

export interface MatchState {
  matchId: string; rulesetId: string; engineVersion: string; mode: ModeConfig;
  seed: number; rngCounter: number; rngLog: RngEntry[];
  status: MatchStatus; round: number;
  players: Record<Side, PlayerState>;
  pending: Record<Side, PendingChoice | null>;
  seenActionIds: string[];               // idempotency / replay protection
  rounds: RoundRecord[];
  result?: MatchResult;
  errors: string[];
  ruleset: Ruleset;                       // frozen snapshot reference (never replaced mid-match)
  perMatchUses: Record<string, number>;   // `${side}:${abilityId}` → activations
  events: { at: number; type: string; detail?: string }[];
  rewardsGranted: boolean;
  /** authoritative decision deadline (server clock, ms) for the current round */
  deadline: number | null;
  /** V5 PvE boss mechanics per side (public, fixed at creation) */
  mutators?: Partial<Record<Side, BossMutator>>;
}

export type EngineError =
  | 'WRONG_MATCH' | 'WRONG_ROUND' | 'WRONG_STATE' | 'ALREADY_CONFIRMED' | 'DUPLICATE_ACTION' | 'BAD_SLOT' | 'CARD_USED'
  | 'BAD_ENERGY' | 'ENERGY_RESERVE' | 'ENERGY_ZERO' | 'NOT_INTEGER' | 'RULESET_MISMATCH' | 'MATCH_OVER' | 'TIMER_EXPIRED' | 'BAD_SIDE' | 'BAD_FURY' | 'NO_FURY';
