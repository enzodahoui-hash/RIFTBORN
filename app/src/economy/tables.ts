/**
 * VERSIONED ECONOMY CONFIG + ODDS CALCULATOR. Pure.
 * STATUS: EXPERIMENTAL (`econ-0.5.0-exp`). Every number here is a simulation hypothesis, NOT a production value.
 * Each relic opening stamps `ECON_CONFIG.version` so results are auditable against the exact table used.
 */
import type { AestheticTier, CompRarity, RelicTier, CosmeticRelicTier } from './types.ts';
import { COMP_RARITIES } from './types.ts';
import type { Catalog, EconCharacter, SkinDef } from './catalog.ts';

export interface RelicTierCfg { total: number; characters: number; items: number; priceCredits: number | null; label: string }
export type ItemKind = 'charFragments' | 'credits' | 'relicFragments';
export interface CosmeticSlotCfg { skinFragment: number; skin: number; essence: number; charFragments: number; character: number; finish: number; frame: number; emblem: number; effect: number }

export interface EconConfig {
  version: string;
  relics: Record<RelicTier, RelicTierCfg>;
  /** §7 table: per character draw, P(rarity) in % by relic tier. */
  rarityWeights: Record<RelicTier, Record<CompRarity, number>>;
  regionalBoost: number;                       // multiplier on in-rarity weight for the relic's origin
  eclipseOriginBoost: number;                  // Eclipse relic: Ordem do Eclipse thematic boost
  items: Record<RelicTier, { weights: Record<ItemKind, number>; charFragments: [number, number]; credits: [number, number] }>;
  fragmentsToUnit: Record<CompRarity, number>; // targeted acquisition (§10) — does not guarantee perfect IV
  relicFragmentsToEclipse: number;
  eclipseBattleChance: number;                 // tiny chance after an eligible battle (hypothesis)
  /** V3: mythics cannot be crafted from fragments (default false). */
  mythicCraftable: boolean;
  /** V4 §22 Alpha: characters granted once on account creation (must form a legal 25★ deck; never mythic). */
  starterCharacters: string[];
  /** V4 PROPOSTA PROVISÓRIA: server-settled match rewards. Ranked losses never COST credits (they only earn less). */
  matchRewards: Record<'npc' | 'casual' | 'ranqueada', { win: number; draw: number; loss: number }>;
  /** Anti-farm: NPC matches pay credits only up to this many per UTC day (XP continues). Forfeits pay nothing (see server/match.ts). */
  npcDailyCreditMatches: number;
  /** V4 §6 PROPOSTA PROVISÓRIA: unit XP per match for the 4 drawn characters; 5 competitive levels; mastery unlimited & cosmetic. */
  unitProgress: { xpWin: number; xpDraw: number; xpLoss: number; levelXp: number[]; masteryXp: number; maxLevel: number };
  cosmeticRelics: Record<CosmeticRelicTier, { total: number; slots: CosmeticSlotCfg; essence: [number, number]; charFragments: [number, number] }>;
  skinTierWeights: Partial<Record<AestheticTier, number>>;   // permanent skin & fragment draws (normal skins only)
  workshop: {
    activationEssence: Partial<Record<AestheticTier, number>>;
    transform: { inputs: 3; minTier: AestheticTier; tierWeights: Partial<Record<AestheticTier, number>>; duplicatePolicy: 'permitir' | 'evitar-se-possivel' };
    disenchantEssence: Partial<Record<AestheticTier, number>>;
  };
  discard: { credits: Record<CompRarity, number>; fragments: Record<CompRarity, number>; perfectMultiplier: number; protectRarityFrom: CompRarity };
  fees: { listing: number; auction: number; order: number; minFee: number };
  auction: { minIncrementPct: number; antiSnipeMs: number; maxDurationMs: number };
  reference: { minSamples: number; madK: number; ivBands: number[] };
}

const pct = (a: number[]): Record<CompRarity, number> => Object.fromEntries(COMP_RARITIES.map((r, i) => [r, a[i]])) as Record<CompRarity, number>;

export const ECON_CONFIG: EconConfig = {
  version: 'econ-0.7.0-exp',
  relics: {
    comum: { total: 3, characters: 1, items: 2, priceCredits: 150, label: 'Relicário Comum' },
    raro: { total: 4, characters: 2, items: 2, priceCredits: 400, label: 'Relicário Raro' },
    epico: { total: 5, characters: 3, items: 2, priceCredits: 900, label: 'Relicário Épico' },
    lendario: { total: 7, characters: 4, items: 3, priceCredits: 2400, label: 'Relicário Lendário' },
    eclipse: { total: 10, characters: 6, items: 4, priceCredits: null, label: 'Relicário Eclipse' },   // never sold (§5)
  },
  rarityWeights: {
    comum: pct([55, 27, 12, 4.5, 1.4, 0.1]),
    raro: pct([35, 35, 20, 7, 2.7, 0.3]),
    epico: pct([15, 25, 35, 18, 6, 1]),
    lendario: pct([5, 10, 25, 35, 22, 3]),
    eclipse: pct([1, 4, 15, 30, 40, 10]),
  },
  regionalBoost: 4,
  eclipseOriginBoost: 3,
  items: {
    comum: { weights: { charFragments: 60, credits: 40, relicFragments: 0 }, charFragments: [2, 4], credits: [15, 30] },
    raro: { weights: { charFragments: 60, credits: 38, relicFragments: 2 }, charFragments: [3, 6], credits: [30, 60] },
    epico: { weights: { charFragments: 60, credits: 35, relicFragments: 5 }, charFragments: [5, 9], credits: [60, 120] },
    lendario: { weights: { charFragments: 60, credits: 32, relicFragments: 8 }, charFragments: [8, 14], credits: [120, 220] },
    eclipse: { weights: { charFragments: 70, credits: 30, relicFragments: 0 }, charFragments: [12, 20], credits: [200, 400] },
  },
  fragmentsToUnit: pct([20, 30, 50, 80, 120, 200]),
  relicFragmentsToEclipse: 10,
  eclipseBattleChance: 0.002,
  mythicCraftable: false,
  starterCharacters: ['taro', 'karasu', 'rin', 'jin', 'bolota', 'tostex', 'escudeiro-bento', 'pingo', 'fantasminha-bento', 'pipa'],
  npcDailyCreditMatches: 20,
  matchRewards: { npc: { win: 30, draw: 15, loss: 8 }, casual: { win: 40, draw: 20, loss: 10 }, ranqueada: { win: 50, draw: 25, loss: 12 } },
  unitProgress: { xpWin: 40, xpDraw: 25, xpLoss: 15, levelXp: [0, 100, 300, 700, 1500], masteryXp: 500, maxLevel: 5 },
  cosmeticRelics: {
    comum: { total: 3, slots: { skinFragment: 40, skin: 1, essence: 35, charFragments: 14, character: 2, finish: 2, frame: 3, emblem: 3, effect: 0 }, essence: [5, 15], charFragments: [2, 4] },
    raro: { total: 4, slots: { skinFragment: 42, skin: 2, essence: 30, charFragments: 12, character: 4, finish: 3, frame: 3, emblem: 2, effect: 2 }, essence: [10, 25], charFragments: [3, 6] },
    epico: { total: 5, slots: { skinFragment: 42, skin: 4, essence: 26, charFragments: 10, character: 6, finish: 4, frame: 3, emblem: 2, effect: 3 }, essence: [20, 40], charFragments: [5, 9] },
  },
  skinTierWeights: { E2: 65, E3: 27, E4: 8 },
  workshop: {
    activationEssence: { E2: 40, E3: 90, E4: 200 },
    transform: { inputs: 3, minTier: 'E2', tierWeights: { E2: 60, E3: 30, E4: 10 }, duplicatePolicy: 'permitir' },
    disenchantEssence: { E2: 6, E3: 12, E4: 25 },
  },
  discard: { credits: pct([8, 15, 30, 60, 120, 300]), fragments: pct([2, 3, 5, 8, 12, 20]), perfectMultiplier: 1, protectRarityFrom: 'epico' },
  fees: { listing: 0.05, auction: 0.05, order: 0.05, minFee: 1 },
  auction: { minIncrementPct: 0.05, antiSnipeMs: 2 * 60_000, maxDurationMs: 7 * 24 * 3600_000 },
  reference: { minSamples: 5, madK: 5, ivBands: [0, 50, 80, 95, 100] },
};

export const rarityIndex = (r: CompRarity) => COMP_RARITIES.indexOf(r);

/* ------------------------------------------------------------------ odds */
export interface CharOdds { characterId: string; name: string; rarity: CompRarity; origin: string; perSlot: number; perRelicAtLeastOne: number }
export interface RarityOdds { rarity: CompRarity; tablePct: number; effectivePct: number; eligible: number }
export interface OddsReport { tier: RelicTier; region?: string; configVersion: string; catalogVersion: string; characterSlots: number; rarity: RarityOdds[]; characters: CharOdds[]; notes: string[] }

/** Pool for a recruitment character slot: released characters only (§6). */
export function recruitPool(cat: Catalog): EconCharacter[] { return cat.characters.filter((c) => c.status === 'lancado' && c.weight > 0); }

function inRarityWeight(cfg: EconConfig, c: EconCharacter, tier: RelicTier, region?: string): number {
  let w = c.weight;
  if (region && c.origin === region) w *= cfg.regionalBoost;
  if (tier === 'eclipse' && c.origin === 'ordem-do-eclipse') w *= cfg.eclipseOriginBoost;
  return w;
}

/**
 * Two-stage draw distribution. Stage 1: rarity by table; rarities without any eligible character are removed and the
 * remaining weights renormalised (documented, visible in the report). Stage 2: character by in-rarity weight.
 */
export function stageTables(cfg: EconConfig, cat: Catalog, tier: RelicTier, region?: string) {
  const pool = recruitPool(cat);
  const byR = new Map<CompRarity, { c: EconCharacter; w: number }[]>();
  for (const r of COMP_RARITIES) byR.set(r, []);
  for (const c of pool) byR.get(c.rarity)!.push({ c, w: inRarityWeight(cfg, c, tier, region) });
  const table = cfg.rarityWeights[tier];
  const avail = COMP_RARITIES.filter((r) => byR.get(r)!.length > 0 && table[r] > 0);
  const tot = avail.reduce((s, r) => s + table[r], 0);
  return { byR, avail, tot, table };
}

export function oddsReport(cfg: EconConfig, cat: Catalog, tier: RelicTier, region?: string): OddsReport {
  const { byR, avail, tot, table } = stageTables(cfg, cat, tier, region);
  const k = cfg.relics[tier].characters;
  const notes: string[] = [];
  const rarity = COMP_RARITIES.map((r) => ({ rarity: r, tablePct: table[r], effectivePct: avail.includes(r) ? (table[r] / tot) * 100 : 0, eligible: byR.get(r)!.length }));
  for (const r of rarity) if (r.tablePct > 0 && r.eligible === 0) notes.push(`Sem personagens lançados de raridade ${r.rarity}: ${r.tablePct}% redistribuídos proporcionalmente.`);
  const characters: CharOdds[] = [];
  for (const r of avail) {
    const list = byR.get(r)!; const wsum = list.reduce((s, x) => s + x.w, 0);
    for (const { c, w } of list) {
      const p = (table[r] / tot) * (w / wsum);
      characters.push({ characterId: c.id, name: c.name, rarity: r, origin: c.origin, perSlot: p, perRelicAtLeastOne: 1 - (1 - p) ** k });
    }
  }
  if (region) notes.push(`Relicário regional: peso ×${cfg.regionalBoost} para a origem dentro de cada raridade; outras origens continuam possíveis.`);
  if (tier === 'eclipse') notes.push(`Relicário Eclipse: peso ×${cfg.eclipseOriginBoost} para a Ordem do Eclipse dentro de cada raridade.`);
  return { tier, region, configVersion: cfg.version, catalogVersion: cat.version, characterSlots: k, rarity, characters, notes };
}

/** Regional relics are only valid if the origin has at least one released character. */
export function regionAvailability(cat: Catalog, region: string): { ok: boolean; reason?: string; count: number } {
  const n = recruitPool(cat).filter((c) => c.origin === region).length;
  return n > 0 ? { ok: true, count: n } : { ok: false, count: 0, reason: 'Nenhum personagem lançado desta origem no catálogo atual.' };
}

/** Normal, available skins eligible for random draws (relics, transform). Bound editions and unapproved skins excluded. */
export function drawableSkins(cat: Catalog, minTier?: AestheticTier): SkinDef[] {
  const order: AestheticTier[] = ['E1', 'E2', 'E3', 'E4', 'E5'];
  return cat.skins.filter((s) => s.binding === 'normal' && s.availability === 'disponivel' && (!minTier || order.indexOf(s.tier) >= order.indexOf(minTier)));
}

/** Per-skin probability for the 3-fragment transform (tier weights, uniform within tier, tiers without skins removed). */
export function transformOdds(cfg: EconConfig, cat: Catalog): { skinId: string; name: string; characterId: string; tier: AestheticTier; p: number }[] {
  const pool = drawableSkins(cat, cfg.workshop.transform.minTier);
  const tiers = Object.entries(cfg.workshop.transform.tierWeights).filter(([t, w]) => w! > 0 && pool.some((s) => s.tier === t)) as [AestheticTier, number][];
  const tot = tiers.reduce((s, [, w]) => s + w, 0);
  const out: { skinId: string; name: string; characterId: string; tier: AestheticTier; p: number }[] = [];
  for (const [t, w] of tiers) { const list = pool.filter((s) => s.tier === t); for (const s of list) out.push({ skinId: s.id, name: s.name, characterId: s.characterId, tier: t, p: (w / tot) / list.length }); }
  return out;
}

/** Static self-checks on a config (run in tests and before publishing a table). */
export function validateConfig(cfg: EconConfig): string[] {
  const out: string[] = [];
  for (const [t, r] of Object.entries(cfg.relics)) {
    if (r.characters < 1) out.push(`${t}: precisa garantir ≥1 personagem`);
    if (r.characters + r.items !== r.total) out.push(`${t}: personagens+itens ≠ total`);
    const s = Object.values(cfg.rarityWeights[t as RelicTier]).reduce((a, b) => a + b, 0);
    if (Math.abs(s - 100) > 1e-9) out.push(`${t}: tabela de raridade soma ${s}%`);
  }
  // no infinite loops: discarding a unit must yield fewer fragments than it costs to craft one
  for (const r of COMP_RARITIES) if (cfg.discard.fragments[r] >= cfg.fragmentsToUnit[r]) out.push(`${r}: descarte em fragmentos ≥ custo de recrutamento direcionado (ciclo)`);
  for (const t of Object.keys(cfg.workshop.disenchantEssence) as AestheticTier[]) {
    const d = cfg.workshop.disenchantEssence[t] ?? 0, a = cfg.workshop.activationEssence[t] ?? Infinity;
    if (d >= a) out.push(`${t}: desencantar rende ≥ custo de ativação (ciclo)`);
  }
  for (const [k, v] of Object.entries(cfg.fees)) if (k !== 'minFee' && (v < 0 || v >= 0.5)) out.push(`taxa ${k} fora de [0, 0.5)`);
  return out;
}
