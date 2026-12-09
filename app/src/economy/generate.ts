/**
 * PURE REWARD GENERATION (no state). Used by authoritative ops AND by the economy simulator, so the simulation
 * exercises exactly the same draw code as the game. The caller supplies `draw(range, context)` (logged, unbiased).
 */
import type { AestheticTier, CompRarity, CosmeticRelicTier, IVs, RelicTier } from './types.ts';
import type { Catalog, EconCharacter, SkinDef } from './catalog.ts';
import { drawableSkins, stageTables, type EconConfig } from './tables.ts';

export type Draw = (range: number, context: string) => number;

/** Weighted pick with integer resolution 1/1e6 (weights may be decimal %). */
export function pickWeighted<T>(draw: Draw, items: [T, number][], context: string): T {
  const scaled = items.map(([v, w]) => [v, Math.round(w * 1e6)] as [T, number]).filter(([, w]) => w > 0);
  const tot = scaled.reduce((s, [, w]) => s + w, 0);
  if (tot <= 0) throw new Error(`empty pool: ${context}`);
  let x = draw(tot, context);
  for (const [v, w] of scaled) { if (x < w) return v; x -= w; }
  return scaled[scaled.length - 1][0];
}
export const rangeInt = (draw: Draw, [a, b]: [number, number], ctx: string) => a + draw(b - a + 1, ctx);

/** Recruitment IVs: Força/Impacto/Técnica independent uniform 0..15 ⇒ perfect (45/45) = 1/4096 exactly. */
export function rollIVs(draw: Draw, ctx: string): IVs { return { forca: draw(16, `${ctx}:iv.forca`), impacto: draw(16, `${ctx}:iv.impacto`), tecnica: draw(16, `${ctx}:iv.tecnica`) }; }
export const ivPct = (iv: IVs) => Math.round(((iv.forca + iv.impacto + iv.tecnica) / 45) * 1000) / 10;
export const isPerfect = (iv: IVs) => iv.forca === 15 && iv.impacto === 15 && iv.tecnica === 15;
export const isZero = (iv: IVs) => iv.forca === 0 && iv.impacto === 0 && iv.tecnica === 0;

const RARE_PLUS: CompRarity[] = ['raro', 'epico', 'lendario'];
export function drawCharacter(draw: Draw, cfg: EconConfig, cat: Catalog, tier: RelicTier, region: string | undefined, ctx: string, pity = false): EconCharacter {
  const { byR, avail, table } = stageTables(cfg, cat, tier, region);
  let r = pickWeighted<CompRarity>(draw, avail.map((x) => [x, table[x]]), `${ctx}:rarity`);
  // V5 pity: a comum/incomum result is rerolled among raro/épico/lendário only (mythic keeps its natural chance; never promoted).
  if (pity && (r === 'comum' || r === 'incomum')) { const ok = avail.filter((x) => RARE_PLUS.includes(x)); if (ok.length) r = pickWeighted<CompRarity>(draw, ok.map((x) => [x, table[x]]), `${ctx}:pity`); }
  const list = byR.get(r)!;
  return pickWeighted(draw, list.map((x) => [x.c, x.w]), `${ctx}:character`);
}

export type RewardSpec =
  | { t: 'unit'; characterId: string; rarity: CompRarity; iv: IVs; finishId: string; patternSeed: number }
  | { t: 'charFragments'; characterId: string; amount: number }
  | { t: 'credits'; amount: number }
  | { t: 'relicFragments'; key: string; amount: number }
  | { t: 'essence'; amount: number }
  | { t: 'skinFragment'; skinId: string }
  | { t: 'skin'; skinId: string }
  | { t: 'cosmetic'; kind: 'finish' | 'frame' | 'emblem' | 'effect'; defId: string };

/** Finish of a newly recruited unit (cosmetic only). Hypothesis: 90% Original, small chance of general finishes. */
const UNIT_FINISH: [string, number][] = [['original', 90], ['chrome', 5], ['gold', 2.5], ['prisma', 1.5], ['obsidiana', 0.7], ['cosmica', 0.3]];

export function makeUnitSpec(draw: Draw, c: EconCharacter, ctx: string): RewardSpec {
  return { t: 'unit', characterId: c.id, rarity: c.rarity, iv: rollIVs(draw, ctx), finishId: pickWeighted(draw, UNIT_FINISH, `${ctx}:finish`), patternSeed: draw(0x7fffffff, `${ctx}:pattern`) };
}

/** Contents of a recruitment relic. Character slots come FIRST (guarantee ≥1 full unit by construction). */
/** `pity` (optional, mutated): character slots since the last raro+ for this player (V5 §3). */
export function rollRecruitRelic(draw: Draw, cfg: EconConfig, cat: Catalog, tier: RelicTier, region?: string, pity?: { count: number }): RewardSpec[] {
  const t = cfg.relics[tier], it = cfg.items[tier];
  const out: RewardSpec[] = [];
  for (let i = 0; i < t.characters; i++) {
    const forced = !!pity && pity.count >= cfg.pityRareAfter;
    const c = drawCharacter(draw, cfg, cat, tier, region, `char${i}`, forced);
    if (pity) pity.count = c.rarity === 'comum' || c.rarity === 'incomum' ? pity.count + 1 : 0;
    out.push(makeUnitSpec(draw, c, `char${i}`));
  }
  for (let i = 0; i < t.items; i++) {
    const k = pickWeighted(draw, (Object.entries(it.weights) as [string, number][]).filter(([, w]) => w > 0), `item${i}:kind`);
    if (k === 'charFragments') out.push({ t: 'charFragments', characterId: drawCharacter(draw, cfg, cat, tier, region, `item${i}:frag`).id, amount: rangeInt(draw, it.charFragments, `item${i}:amt`) });
    else if (k === 'credits') out.push({ t: 'credits', amount: rangeInt(draw, it.credits, `item${i}:amt`) });
    else if (k === 'essence') out.push({ t: 'essence', amount: rangeInt(draw, it.essence ?? [5, 15], `item${i}:amt`) });
    else if (k === 'skinFragment') { const pool = drawableSkins(cat); out.push(pool.length ? { t: 'skinFragment', skinId: pickSkin(draw, pool, cfg.skinTierWeights, `item${i}:skin`).id } : { t: 'credits', amount: rangeInt(draw, it.credits, `item${i}:amt`) }); }
    else out.push({ t: 'relicFragments', key: 'eclipse', amount: 1 });
  }
  return out;
}

export function pickSkin(draw: Draw, pool: SkinDef[], weights: Partial<Record<AestheticTier, number>>, ctx: string): SkinDef {
  const tiers = (Object.entries(weights) as [AestheticTier, number][]).filter(([t, w]) => w > 0 && pool.some((s) => s.tier === t));
  const tier = pickWeighted(draw, tiers, `${ctx}:skinTier`);
  const list = pool.filter((s) => s.tier === tier);
  return list[draw(list.length, `${ctx}:skin`)];
}

export function rollCosmeticRelic(draw: Draw, cfg: EconConfig, cat: Catalog, tier: CosmeticRelicTier): RewardSpec[] {
  const t = cfg.cosmeticRelics[tier]; const out: RewardSpec[] = [];
  const skins = drawableSkins(cat);
  for (let i = 0; i < t.total; i++) {
    const ctx = `cslot${i}`;
    const k = pickWeighted(draw, Object.entries(t.slots) as [keyof typeof t.slots, number][], `${ctx}:kind`);
    switch (k) {
      case 'skinFragment': out.push({ t: 'skinFragment', skinId: pickSkin(draw, skins, cfg.skinTierWeights, ctx).id }); break;
      case 'skin': out.push({ t: 'skin', skinId: pickSkin(draw, skins, cfg.skinTierWeights, ctx).id }); break;
      case 'essence': out.push({ t: 'essence', amount: rangeInt(draw, t.essence, `${ctx}:amt`) }); break;
      case 'charFragments': out.push({ t: 'charFragments', characterId: drawCharacter(draw, cfg, cat, 'comum', undefined, ctx).id, amount: rangeInt(draw, t.charFragments, `${ctx}:amt`) }); break;
      case 'character': out.push(makeUnitSpec(draw, drawCharacter(draw, cfg, cat, 'comum', undefined, ctx), ctx)); break;
      default: {
        const defs = k === 'finish'
          ? cat.finishes.filter((f) => f.scope === 'geral' && f.id !== 'original').map((f) => f.id)
          : cat.cosmetics.filter((c) => c.kind === k).map((c) => c.id);
        out.push({ t: 'cosmetic', kind: k, defId: defs[draw(defs.length, `${ctx}:def`)] });
      }
    }
  }
  return out;
}

/** 3-any-fragment transform result. Never a fragment, never essence. */
export function rollTransform(draw: Draw, cfg: EconConfig, cat: Catalog, owned: Set<string>): SkinDef {
  const pool = drawableSkins(cat, cfg.workshop.transform.minTier);
  if (cfg.workshop.transform.duplicatePolicy === 'evitar-se-possivel') {
    const fresh = pool.filter((s) => !owned.has(s.id));
    if (fresh.length) return pickSkin(draw, fresh, cfg.workshop.transform.tierWeights, 'transform');
  }
  return pickSkin(draw, pool, cfg.workshop.transform.tierWeights, 'transform');
}
