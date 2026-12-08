/**
 * RELIC REVEAL EFFECTS — pure presentation rules (no DOM, no state, no RNG).
 * Input: a reward that the authoritative host ALREADY computed and persisted. Output: which effects to play.
 * Effects only describe the real result: they never hint at, tease or fake a better outcome ("near miss"),
 * and skipping/quick/reduced modes never change the reward — only how it is shown.
 *
 * Spec (autorização de continuidade §7):
 *  Comum: white glow + particles · Incomum: green energy · Rara: blue burst + waves · Épica: violet rays + distortion
 *  Lendária: golden beams, triumphant presentation · Mítica: dimensional rupture, darkening, cinematic reveal
 *  Extras (combinable): IV 100% prismatic burst + symbol · IV 0% colour inversion + negative energy
 *  permanent skin: transformation · numbered edition: serial number · first copy of a character: new recruit
 *  Zed exclusive: crimson eclipse, shadows, bell tolls.
 */
import type { CompRarity, Reward } from '../economy/types.ts';

export type FxTag =
  | 'rar-comum' | 'rar-incomum' | 'rar-raro' | 'rar-epico' | 'rar-lendario' | 'rar-mitico'
  | 'perfect' | 'zero' | 'skin' | 'serial' | 'new' | 'zed' | 'item';
export type FxMode = 'full' | 'quick' | 'reduced';

export interface RevealFx {
  tags: FxTag[];             // CSS classes `fx-<tag>`; several combine
  tier: number;              // 0 item, 1..6 rarity
  headlines: string[];       // shown in this order; each corresponds to a real property of the reward
  durationMs: number;        // suggested hold before "Próxima" pulses (never auto-advances past the player)
  sfx: string[];             // in order
  particles: number;         // 0 in reduced mode
}

export const RARITY_TIER: Record<CompRarity, number> = { comum: 1, incomum: 2, raro: 3, epico: 4, lendario: 5, mitico: 6 };
const RARITY_FX: Record<CompRarity, { label: string; ms: number; particles: number }> = {
  comum: { label: 'Brilho branco', ms: 700, particles: 14 },
  incomum: { label: 'Energia verde', ms: 800, particles: 18 },
  raro: { label: 'Explosão azul', ms: 1000, particles: 24 },
  epico: { label: 'Raios violetas', ms: 1300, particles: 32 },
  lendario: { label: 'Feixes dourados', ms: 1800, particles: 44 },
  mitico: { label: 'Ruptura dimensional', ms: 2600, particles: 60 },
};
/** Characters with an exclusive presentation. Data, so future exclusives need no code. */
export const EXCLUSIVE_REVEALS: Record<string, { tag: FxTag; headline: string; extraMs: number; sfx: string[] }> = {
  zed: { tag: 'zed', headline: 'Eclipse carmesim', extraMs: 1400, sfx: ['bell', 'bell', 'bell'] },
};

export interface RevealContext {
  /** numbered edition serial of the revealed item/unit, if any (read from the persisted item) */
  serial?: { n: number; of?: number };
}

export function revealFx(r: Reward, c: RevealContext = {}, mode: FxMode = 'full'): RevealFx {
  const tags: FxTag[] = []; const headlines: string[] = []; const sfx: string[] = [];
  let ms = 600; let tier = 0; let particles = 10;
  if (r.t === 'unit') {
    tier = RARITY_TIER[r.rarity];
    const f = RARITY_FX[r.rarity];
    tags.push(`rar-${r.rarity}` as FxTag); ms = f.ms; particles = f.particles;
    sfx.push(`reveal-${tier}`);
    if (tier >= 5) headlines.push(r.rarity === 'mitico' ? 'Personagem mítico' : 'Personagem lendário');
    const ex = EXCLUSIVE_REVEALS[r.characterId];
    if (ex) { tags.push(ex.tag); headlines.push(ex.headline); ms += ex.extraMs; sfx.push(...ex.sfx); }
    if (r.isNew) { tags.push('new'); headlines.push('Novo recrutamento'); ms += 300; }
    if (r.perfect) { tags.push('perfect'); headlines.push('IV 100% · 15/15/15'); ms += 900; sfx.push('ability'); }
    if (r.zero) { tags.push('zero'); headlines.push('IV 0% · 0/0/0'); ms += 700; sfx.push('fury'); }
  } else {
    tags.push('item'); sfx.push('coin');
    if (r.t === 'skin') { tags.push('skin'); headlines.push('Skin permanente'); ms += 900; sfx.push('energy'); }
  }
  if (c.serial) { tags.push('serial'); headlines.push(`Edição numerada nº ${c.serial.n}${c.serial.of ? `/${c.serial.of}` : ''}`); ms += 500; }
  if (mode === 'reduced') { particles = 0; ms = Math.min(ms, 700); }
  if (mode === 'quick') { particles = 0; ms = 0; }
  return { tags, tier, headlines, durationMs: ms, sfx: mode === 'full' ? sfx : sfx.slice(0, 1), particles };
}

/** Summary-level flags for an opening (used by the relic intro: only from the persisted result, never a tease). */
export function openingHighlights(rewards: Reward[]): { mythic: number; perfect: number; zero: number; isNew: number; skins: number } {
  const u = rewards.filter((r): r is Extract<Reward, { t: 'unit' }> => r.t === 'unit');
  return { mythic: u.filter((r) => r.rarity === 'mitico').length, perfect: u.filter((r) => r.perfect).length, zero: u.filter((r) => r.zero).length,
    isNew: u.filter((r) => r.isNew).length, skins: rewards.filter((r) => r.t === 'skin').length };
}
