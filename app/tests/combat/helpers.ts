import { RULESET } from '../../src/combat/content.ts';
import { MODES } from '../../src/combat/modes.ts';
import { buildFighter, computeOrigins } from '../../src/combat/rules.ts';
import type { AbilityDef, Fighter, ModeConfig, OwnedUnit, PlayerEntry, Ruleset, Side } from '../../src/combat/types.ts';
import type { RoundInput, SideInput } from '../../src/combat/resolve.ts';

export const R = RULESET;
export const M = MODES.imperial;

/** Fighter from a character id, with optional stat overrides and replacement abilities (for isolated tests). */
export function F(id: string, o: Partial<Pick<Fighter, 'basePower' | 'baseDamage' | 'slot'>> & { abilities?: AbilityDef[] } = {}): Fighter {
  const f = buildFighter({ unitId: `u-${id}`, characterId: id }, o.slot ?? 0, R, M);
  return { ...f, ...o, abilities: o.abilities ?? f.abilities };
}
export const plain = (id: string, power: number, damage: number, abilities: AbilityDef[] = []) => F(id, { basePower: power, baseDamage: damage, abilities });

export function side(f: Fighter, invested: number, o: Partial<SideInput> = {}): SideInput {
  const hand = o.hand ?? [f];
  return { fighter: f, invested, ...(o.fury ? { fury: true } : {}), energyLeft: o.energyLeft ?? 15 - invested, life: o.life ?? 15, hand, deck: hand, usedChars: o.usedChars ?? [], prevResult: o.prevResult,
    origins: o.origins ?? computeOrigins(hand, R), synergies: o.synergies ?? [], statuses: o.statuses ?? [] };
}
export function input(p1: SideInput, p2: SideInput, o: Partial<RoundInput> = {}): RoundInput {
  return { round: o.round ?? 1, mode: o.mode ?? M, ruleset: o.ruleset ?? R, initiative: o.initiative ?? 'p1', sides: { p1, p2 }, perMatchUses: o.perMatchUses ?? {}, roll: o.roll ?? (() => true), mutators: o.mutators };
}

export const ab = (a: Omit<AbilityDef, 'priority' | 'name' | 'text'> & Partial<AbilityDef>): AbilityDef => ({ name: a.id, text: a.id, priority: 30, ...a });

/** A player owning one neutral unit per character (all 12). */
export function fullCollection(prefix: string): OwnedUnit[] { return Object.keys(R.characters).map(id => ({ unitId: `${prefix}-${id}`, characterId: id })); }
export const CHEAP8 = ['mao-leve', 'mk-09', 'brutus', 'frangolino', 'madame-rouge', 'kenshi', 'dr-glitch', 'nyx']; // 2+2+2+2+3+3+3+4 = 21
export function entry(prefix: string, chars = CHEAP8, kind: 'human' | 'npc' = 'human'): PlayerEntry {
  return { id: prefix, name: prefix, kind, deck: chars.map(c => `${prefix}-${c}`), collection: fullCollection(prefix) };
}
export function mode(o: Partial<ModeConfig>): ModeConfig { return { ...M, ...o }; }
export const S = (s: Side) => s;
export type { Ruleset };
