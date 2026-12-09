import type { Fighter, IvModifiers, MatchState, ModeConfig, OriginId, OriginStatus, OwnedUnit, PlayerEntry, Ruleset, SynergyDef, TrainingModifiers } from './types.ts';
import { drawInt } from './rng.ts';

/* =========================================================== IV / training contracts (NEUTRAL) */

/** IV rules are NOT designed yet (brief §18/§31). The engine uses neutral modifiers unless a value is
 *  injected explicitly by the Battle Lab and marked source:'test'. */
export const NEUTRAL_IV: IvModifiers = Object.freeze({ attackPct: 0, attackFlat: 0, damage: 0, source: 'neutral' });
/**
 * V5 §2 (r0.5.0-exp): attack multiplier from a unit's IVs (0–15 each) and level (1–5). Força ≤ +1,5%, Impacto ≤ +0,75%,
 * Técnica ≤ +0,75%, level +0,25% per level above 1 (≤ +1%). Applied once after the base attack and floored by the engine.
 * Rulesets without `ivCurve` keep IVs neutral (replays never change).
 */
export function ivModsFor(r: Ruleset, iv: { forca: number; impacto: number; tecnica: number } | undefined, level = 1): IvModifiers {
  if (r.ivCurve !== 'v5-alpha' || !iv) return NEUTRAL_IV;
  const c = (x: number) => Math.max(0, Math.min(15, Math.floor(x))) / 15;
  const lv = Math.max(0, Math.min(4, Math.floor(level) - 1));
  const pct = 1.5 * c(iv.forca) + 0.75 * c(iv.impacto) + 0.75 * c(iv.tecnica) + 0.25 * lv;
  return { attackPct: Math.round(pct * 10000) / 10000, attackFlat: 0, damage: 0, source: 'iv' };
}
export const NEUTRAL_TRAINING: TrainingModifiers = Object.freeze({ power: 0, damage: 0, level: 0, source: 'neutral' });

/* =========================================================== deck validation (§3) */

export type DeckIssue =
  | { code: 'SIZE'; expected: number; got: number }
  | { code: 'NOT_OWNED'; unitId: string }
  | { code: 'DUPLICATE_UNIT'; unitId: string }
  | { code: 'DUPLICATE_CHARACTER'; characterId: string; unitIds: string[] }
  | { code: 'STARS'; limit: number; got: number }
  | { code: 'BANNED'; characterId: string }
  | { code: 'NOT_ALLOWED'; characterId: string }
  | { code: 'UNAVAILABLE'; unitId: string }
  | { code: 'UNKNOWN_CHARACTER'; characterId: string }
  | { code: 'LEGACY'; characterId: string };

export interface DeckReport { ok: boolean; issues: DeckIssue[]; stars: number; units: OwnedUnit[] }

export function validateDeck(deck: string[], collection: OwnedUnit[], mode: ModeConfig, ruleset: Ruleset): DeckReport {
  const issues: DeckIssue[] = [];
  const own = new Map(collection.map(u => [u.unitId, u]));
  if (deck.length !== mode.deckSize) issues.push({ code: 'SIZE', expected: mode.deckSize, got: deck.length });
  const seenUnit = new Set<string>(); const byChar = new Map<string, string[]>(); const units: OwnedUnit[] = [];
  let stars = 0;
  for (const id of deck) {
    if (seenUnit.has(id)) { issues.push({ code: 'DUPLICATE_UNIT', unitId: id }); continue; }
    seenUnit.add(id);
    const u = own.get(id);
    if (!u) { issues.push({ code: 'NOT_OWNED', unitId: id }); continue; }
    const c = ruleset.characters[u.characterId];
    if (!c) { issues.push({ code: 'UNKNOWN_CHARACTER', characterId: u.characterId }); continue; }
    if (u.locked) issues.push({ code: 'UNAVAILABLE', unitId: id });
    if (mode.bannedCharacters?.includes(c.id)) issues.push({ code: 'BANNED', characterId: c.id });
    if (mode.allowedCharacters && !mode.allowedCharacters.includes(c.id)) issues.push({ code: 'NOT_ALLOWED', characterId: c.id });
    if (mode.allowLegacy === false && c.status !== 'oficial') issues.push({ code: 'LEGACY', characterId: c.id });
    byChar.set(c.id, [...(byChar.get(c.id) ?? []), id]);
    stars += c.stars; // IVs, skins and finishes NEVER change the cost
    units.push(u);
  }
  for (const [characterId, ids] of byChar) if (ids.length > 1) issues.push({ code: 'DUPLICATE_CHARACTER', characterId, unitIds: ids });
  if (stars > mode.starLimit) issues.push({ code: 'STARS', limit: mode.starLimit, got: stars });
  return { ok: issues.length === 0, issues, stars, units };
}

export function describeIssue(i: DeckIssue, names: (id: string) => string = id => id): string {
  switch (i.code) {
    case 'SIZE': return `O deck precisa de exatamente ${i.expected} personagens (tem ${i.got}).`;
    case 'NOT_OWNED': return `Unidade ${i.unitId} não pertence a você.`;
    case 'DUPLICATE_UNIT': return `A mesma unidade aparece duas vezes.`;
    case 'DUPLICATE_CHARACTER': return `${names(i.characterId)} aparece ${i.unitIds.length} vezes (skins, acabamentos e IVs diferentes contam como o mesmo personagem).`;
    case 'STARS': return `Custo de ${i.got} estrelas excede o limite de ${i.limit} desta arena.`;
    case 'BANNED': return `${names(i.characterId)} está banido nesta modalidade.`;
    case 'NOT_ALLOWED': return `${names(i.characterId)} não é permitido nesta modalidade.`;
    case 'UNAVAILABLE': return `Unidade ${i.unitId} está indisponível (ex.: anunciada no mercado).`;
    case 'UNKNOWN_CHARACTER': return `Personagem desconhecido: ${i.characterId}.`;
    case 'LEGACY': return `${names(i.characterId)} é conteúdo legado do protótipo e não é aceito nesta modalidade.`;
  }
}

/* =========================================================== hand draw (§4) */

/** Uniform draw of `handSize` distinct cards WITHOUT replacement (partial Fisher–Yates over indices).
 *  Every ordered sequence is equally likely ⇒ every unordered combination (C(8,4)=70) is equally likely.
 *  Uses ONLY the authoritative match RNG; logged for audit. No input other than the deck order is used
 *  (no rarity, IV, loss streak or spending). */
export function drawHandIndices(m: Pick<MatchState, 'seed' | 'rngCounter' | 'rngLog'>, deckSize: number, handSize: number, context: string): number[] {
  const idx = Array.from({ length: deckSize }, (_, i) => i);
  for (let i = 0; i < handSize; i++) {
    const j = i + drawInt(m, deckSize - i, 'hand', `${context}#${i}`);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, handSize).sort((a, b) => a - b);
}

/* =========================================================== fighters */

export function buildFighter(u: OwnedUnit, slot: number, ruleset: Ruleset, mode: ModeConfig): Fighter {
  const c = ruleset.characters[u.characterId];
  const training = u.training ?? NEUTRAL_TRAINING;
  const abilities = c.abilities.filter(a => !mode.bannedAbilities?.includes(a)).map(a => ruleset.abilities[a]);
  return {
    slot, unitId: u.unitId, characterId: c.id, name: c.name, origin: c.origin, rarity: c.rarity, stars: c.stars,
    basePower: c.power + training.power, baseDamage: c.damage + training.damage,
    abilities, ivMods: u.ivMods ?? NEUTRAL_IV, training, used: false,
    cosmetic: { skin: u.skin, finish: u.finish },
  };
}

/* =========================================================== origin bonus (§7) */

/** Composition status from the DRAWN hand only. ≥2 DISTINCT characters of an origin ⇒ active.
 *  Same bonus for 2, 3 or 4 (no tiers). Persistent for the whole match. Blocking is per-round and
 *  handled separately during resolution. */
export function computeOrigins(hand: Fighter[], ruleset: Ruleset): OriginStatus[] {
  const by = new Map<OriginId, Set<string>>();
  for (const f of hand) by.set(f.origin, (by.get(f.origin) ?? new Set()).add(f.characterId));
  return [...by.entries()].map(([origin, chars]) => { const bonus = ruleset.origins[origin]; return { origin, count: chars.size, active: !!bonus && chars.size >= 2, characters: [...chars], bonus }; })
    .sort((a, b) => a.origin.localeCompare(b.origin));
}

/** Static synergy activation (scopes 'deck' and 'hand'); 'used' and 'round' are evaluated each round. */
export function synergyStaticActive(s: SynergyDef, deck: Fighter[], hand: Fighter[]): boolean {
  if (s.scope === 'deck') return s.characters.every(id => deck.some(f => f.characterId === id));
  if (s.scope === 'hand') return s.characters.every(id => hand.some(f => f.characterId === id));
  return s.characters.every(id => hand.some(f => f.characterId === id)); // used/round: characters must at least be in hand
}

/* =========================================================== energy (§10) */

/** Minimum reserve = rounds - currentRound. Max investable = energy - reserve. Minimum invest = 1. */
export function energyBounds(energy: number, round: number, rounds: number): { min: number; max: number; reserve: number } {
  const reserve = Math.max(0, rounds - round);
  return { min: 1, max: Math.max(0, energy - reserve), reserve };
}

/** Energy loss from effects respects the reserve still needed for the rounds AFTER `afterRound`.
 *  PROVISIONAL operational rule (brief §10) — pending approval. */
export function clampDrain(amount: number, energy: number, afterRound: number, rounds: number): number {
  const reserve = Math.max(0, rounds - afterRound);
  return Math.max(0, Math.min(amount, energy - reserve));
}
