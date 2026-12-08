/** View adapters: economy objects → the existing card view model (UI never reads core objects directly for rendering). */
import type { CardUnit, FinishId, SkinId } from '@/domain/types';
import { toCardView, type CardView } from '@/cards/viewModel';
import { CHAR_BY_ID } from '@/demo/characters';
import { AESTHETIC_NAMES, ORIGIN_NAME } from '@/economy/catalog.ts';
import { ivPct, isPerfect, isZero } from '@/economy/generate.ts';
import type { CosmeticItem, Unit, CompRarity } from '@/economy/types.ts';
import { ctx, econ } from './host';

const FIN6 = new Set(['original', 'chrome', 'gold', 'prisma', 'obsidiana', 'cosmica']);
const SKIN4 = new Set(['original', 'sobrevivente', 'corrompida', 'ascendida']);

export const charOfEcon = (id: string) => ctx.cat.characters.find((c) => c.id === id)!;
export const hasCardArt = (characterId: string) => !!CHAR_BY_ID[characterId];
export const skinName = (defId: string) => ctx.cat.skins.find((s) => s.id === defId)?.name ?? defId;
export const skinDefOf = (defId: string) => ctx.cat.skins.find((s) => s.id === defId);
export const finishName = (id: string) => ctx.cat.finishes.find((f) => f.id === id)?.name ?? id;
export const originName = (id: string) => ORIGIN_NAME[id] ?? id;
export const tierName = (t: string) => AESTHETIC_NAMES[t as keyof typeof AESTHETIC_NAMES] ?? t;
export const RARITY_PT: Record<CompRarity, string> = { comum: 'Comum', incomum: 'Incomum', raro: 'Rara', epico: 'Épica', lendario: 'Lendária', mitico: 'Mítica' };

/** Card view for a unit that has playable art (the 12 current characters). Zed has no art in the repo → null. */
export function unitCardView(u: Unit): CardView | null {
  if (!hasCardArt(u.characterId)) return null;
  const s = econ();
  const eq = u.equippedSkin ? s.cosmetics[u.equippedSkin] : undefined;
  const skinKey = (eq?.defId ?? '').split(':')[1] ?? 'original';
  const skin: SkinId = (SKIN4.has(skinKey) ? skinKey : 'original') as SkinId;
  const finish: FinishId = (FIN6.has(u.finishId) ? u.finishId : 'obsidiana') as FinishId;
  const ed = u.bound?.editionId ? ctx.cat.editions.find((e) => e.id === u.bound!.editionId) : undefined;
  const cu: CardUnit = {
    id: u.id, characterId: u.characterId, iv: { a: u.iv.forca, b: u.iv.impacto, c: u.iv.tecnica },
    cosmetic: { skin, finish, variant: 'A', patternSeed: u.patternSeed, serial: u.bound?.serial && ed?.cap ? { n: u.bound.serial, of: ed.cap } : undefined,
      edition: ed ? ed.name.replace(' (exemplo)', '') : `Emissão #${u.serial}`, season: 'Economia local (demo)', limited: !!ed },
    acquiredAt: new Date(u.createdAt).toISOString(), history: [], owners: [], stats: { battles: 0, wins: 0 }, demo: true,
  };
  return toCardView(cu);
}

export interface UnitSummary { id: string; name: string; rarity: CompRarity; origin: string; ivPct: number; perfect: boolean; zero: boolean; finish: string; serial: number; edition?: string; skin?: string; level: number; mastery: number; locks: string[] }
export function summarizeUnit(u: Unit): UnitSummary {
  const c = charOfEcon(u.characterId); const s = econ();
  return { id: u.id, name: c.name, rarity: c.rarity, origin: c.origin, ivPct: ivPct(u.iv), perfect: isPerfect(u.iv), zero: isZero(u.iv), finish: finishName(u.finishId), serial: u.serial,
    edition: u.bound ? `${skinName(u.bound.skinDefId)} nº ${u.bound.serial}` : undefined, skin: u.equippedSkin ? skinName(s.cosmetics[u.equippedSkin]?.defId ?? '') : undefined,
    level: u.level, mastery: u.mastery, locks: u.locks };
}
export function cosmeticLabel(c: CosmeticItem): string {
  if (c.kind === 'skin' || c.kind === 'skinFragment') { const d = skinDefOf(c.defId); return `${c.kind === 'skinFragment' ? 'Fragmento · ' : ''}${d?.name ?? c.defId} · ${charOfEcon(d?.characterId ?? '')?.name ?? '?'}`; }
  if (c.kind === 'finish') return `Acabamento ${finishName(c.defId)}`;
  return ctx.cat.cosmetics.find((x) => x.id === c.defId)?.name ?? c.defId;
}
export const fmt = (n: number) => n.toLocaleString('pt-BR');
export const pctFmt = (p: number, d = 2) => `${(p * 100).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d })}%`;
