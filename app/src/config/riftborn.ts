/**
 * RIFTBORN universe (pacote v1) — VISUAL/CATALOG layer only.
 * The combat ruleset still uses the prototype origins (`OriginId` in domain/types.ts); nothing here changes
 * rules, stats, abilities, IVs or the economy. Palettes and emblem glyphs are provisional (no final art).
 */
import { RIFT_CANDIDATES, type RiftCandidate } from '@/assets/riftborn.generated';

export type RiftOriginId = 'ordem-do-eclipse' | 'vertice' | 'ferrum' | 'coroa-partida' | 'instinto' | 'veu' | 'desvio';
export interface RiftOrigin { id: RiftOriginId; name: string; theme: string; primary: string; accent: string; dark: string }

export const RIFT_ORIGINS: Record<RiftOriginId, RiftOrigin> = {
  'ordem-do-eclipse': { id: 'ordem-do-eclipse', name: 'Ordem do Eclipse', theme: 'Ilha das Sombras', primary: '#d42a43', accent: '#ff6b78', dark: '#1a0508' },
  'vertice':          { id: 'vertice', name: 'Vértice', theme: 'Máfia e noir', primary: '#d8a84c', accent: '#f3d58e', dark: '#1d1306' },
  'ferrum':           { id: 'ferrum', name: 'Ferrum', theme: 'Ciência e indústria', primary: '#e57b2c', accent: '#ffc27a', dark: '#1e0f04' },
  'coroa-partida':    { id: 'coroa-partida', name: 'Coroa Partida', theme: 'Reinos medievais', primary: '#5a86ea', accent: '#b9cdfa', dark: '#08112a' },
  'instinto':         { id: 'instinto', name: 'Instinto', theme: 'Feras', primary: '#5fb84b', accent: '#b6ec9b', dark: '#07180a' },
  'veu':              { id: 'veu', name: 'Véu', theme: 'Horror sobrenatural', primary: '#a065f2', accent: '#d6b9ff', dark: '#140726' },
  'desvio':           { id: 'desvio', name: 'Desvio', theme: 'Reino das Ruas', primary: '#26c7d9', accent: '#9cf2fb', dark: '#032024' },
};
export const RIFT_ORIGIN_ORDER: RiftOriginId[] = ['ordem-do-eclipse', 'vertice', 'ferrum', 'coroa-partida', 'instinto', 'veu', 'desvio'];

const BASE = '/art/riftborn/';
/** Public URL of an approved, served Full Art (null for staging/pending art: never exposed publicly). */
export function riftArt(c: RiftCandidate, width?: 480 | 960): string | null {
  if (!c.art?.served) return null;
  const f = c.art.file.replace(/\.webp$/, '');
  return `${BASE}${width ? `${f}-${width}` : f}.webp`;
}
export function riftSrcSet(c: RiftCandidate): string | undefined {
  if (!c.art?.served) return undefined;
  return `${riftArt(c, 480)} 480w, ${riftArt(c, 960)} 960w, ${riftArt(c)} ${c.art.width}w`;
}
export const riftById = (id: string) => RIFT_CANDIDATES.find((c) => c.id === id);

/**
 * Menu showcase: Ordem do Eclipse characters APPROVED for launch whose individual art is APPROVED.
 * Zed is excluded until his version is validated (art in staging). Editable without code changes elsewhere.
 */
export const MENU_FEATURED = ['renji', 'kaori', 'mestre-shigure'] as const;

/** Provisional rarity label → visual tier (frame). Not the competitive rarity of the ruleset. */
export const RIFT_RARITY_TIER: Record<string, number> = { 'Comum': 1, 'Incomum': 2, 'Rara': 3, 'Épica': 4, 'Lendária': 5, 'Mítica': 6 };
