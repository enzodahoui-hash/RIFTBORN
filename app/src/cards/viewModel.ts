import type { CardUnit, FinishId, OriginId, RarityId, SkinId } from '@/domain/types';
import { CHAR_BY_ID, SKINS } from '@/demo/characters';
import { PROVISIONAL } from '@/config/provisional';
import { mulberry32 } from '@/lib/rng';
import { RULESET } from '@/combat/content.ts';

/** Origin bonus text (needs 2+ distinct characters of the origin among the 4 drawn cards). */
export function originBonusText(origin: string) {
  const b = RULESET.origins[origin as keyof typeof RULESET.origins];
  return b ? `Bônus “${b.name}”: ${b.ability.text} Ativo com 2+ personagens distintos desta origem na mão sorteada. (valor provisório)` : 'Sem bônus definido.';
}
/** Player-facing ability list for a character, read from the active ruleset (single source of truth). */
export function abilitiesOf(characterId: string) {
  const d = RULESET.characters[characterId];
  return d ? d.abilities.map(id => RULESET.abilities[id]).map(a => ({ id: a.id, name: a.name, text: a.chance !== undefined ? `${a.text}` : a.text, chance: a.chance })) : [];
}

/** View model consumed by <Card/>. UI never reads domain objects directly. */
export interface CardView {
  key: string; characterId: string; name: string; title: string; origin: OriginId; rarity: RarityId;
  skin: SkinId; skinName: string; skinRarity: RarityId; stars: number; power: number; damage: number;
  abilityName: string; abilityText: string; iv: { a: number; b: number; c: number }; ivPct: number;
  finish: FinishId; variant: 'A' | 'B' | 'C'; patternSeed: number; serial?: { n: number; of: number };
  edition: string; season: string; limited: boolean; demo: boolean;
  /** archived prototype character (ruleset status 'legado') */
  legacy: boolean;
}
export const IV_LABELS = ['Força', 'Impacto', 'Técnica'] as const;

/** Base stats come from the versioned ruleset. IVs are shown but have NO combat effect yet (neutral contract, §20). */
export function toCardView(u: CardUnit): CardView {
  const c = CHAR_BY_ID[u.characterId]; const sk = SKINS[u.cosmetic.skin];
  const max = PROVISIONAL.ivMax; const d = RULESET.characters[c.id]; const abs = abilitiesOf(c.id);
  return {
    key: u.id, characterId: c.id, name: c.name, title: c.title, origin: c.origin, rarity: c.rarity,
    skin: sk.id, skinName: sk.name, skinRarity: sk.rarity, stars: d?.stars ?? c.baseStars,
    power: d?.power ?? c.basePower, damage: d?.damage ?? c.baseDamage,
    abilityName: abs.length ? abs.map(a => a.name).join(' · ') : c.ability.name,
    abilityText: abs.length ? abs.map(a => a.text).join(' ') : c.ability.text, iv: u.iv,
    ivPct: Math.round(((u.iv.a + u.iv.b + u.iv.c) / (max * 3)) * 100),
    finish: u.cosmetic.finish, variant: u.cosmetic.variant, patternSeed: u.cosmetic.patternSeed, serial: u.cosmetic.serial,
    edition: u.cosmetic.edition, season: u.cosmetic.season, limited: u.cosmetic.limited, demo: u.demo, legacy: d ? d.status !== 'oficial' : c.status !== 'oficial',
  };
}

export interface PatternVars { ang: number; hue: number; scale: number; glitter: string; stars1: string; stars2: string; cracks: string }
const cache = new Map<number, PatternVars>();
/** Deterministic visual pattern from an integer seed (each copy looks individual). */
export function patternFromSeed(seed: number): PatternVars {
  const hit = cache.get(seed); if (hit) return hit;
  const r = mulberry32(seed);
  const ang = Math.floor(r() * 180); const hue = Math.floor(r() * 360); const scale = 10 + Math.floor(r() * 14);
  const dots = (n: number, size: number, alpha: number) =>
    Array.from({ length: n }, () => `radial-gradient(circle at ${(r() * 100).toFixed(1)}% ${(r() * 100).toFixed(1)}%, rgba(255,255,255,${alpha}) 0, rgba(255,255,255,${alpha}) ${size}px, transparent ${size + 1}px)`).join(',');
  const glitter = dots(26, 1.2, 0.95);
  const stars1 = dots(22, 1, 0.9); const stars2 = dots(9, 2, 0.95);
  // cracks as an inline SVG data URI
  let d = '';
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    let x = r() * 100, y = r() * 100; d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const dir = r() * Math.PI * 2;
    for (let k = 0; k < 4; k++) { x += Math.cos(dir + (r() - 0.5)) * (6 + r() * 12); y += Math.sin(dir + (r() - 0.5)) * (6 + r() * 12); d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='white' stroke-width='.35' stroke-linecap='round' stroke-linejoin='round'/></svg>`;
  const v = { ang, hue, scale, glitter, stars1, stars2, cracks: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` };
  cache.set(seed, v); return v;
}
