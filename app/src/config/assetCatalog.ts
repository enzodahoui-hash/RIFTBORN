/**
 * CENTRAL ASSET CATALOGUE — the one place screens ask for UI art by semantic key.
 * Swapping an asset = re-running an importer (or editing a mapping here); screens never hard-code paths.
 *
 * Every V2 entry is a PROVISIONAL crop (`provisorio_recorte`): shown at most at its native pixel size
 * (`maxWidth`), never upscaled, always with its status available for an honest label. When an asset is missing
 * the caller renders its own vector fallback (RiftGlyph, Icon, gradient) — `null` means "use the fallback".
 * Pure module (no DOM) so it is unit-tested in tests/riftborn/assets.test.ts.
 */
import { V2_ASSETS, type V2Asset } from '../assets/riftborn-v2.generated.ts';
import { V3_ASSETS, type V3Asset } from '../assets/riftborn-v3.generated.ts';

export const V2_BASE = '/art/riftborn/v2/';
export const V3_BASE = '/art/riftborn/v3/';

export interface UiAsset { id: string; src: string; width: number; height: number; provisional: boolean; note: string; sha256: string }

const toUi = (a: V2Asset): UiAsset => ({ id: a.id, src: V2_BASE + a.file, width: a.width, height: a.height, provisional: a.status === 'provisorio_recorte', note: a.note, sha256: a.sha256 });
const fromV3 = (a: V3Asset): UiAsset => ({ id: a.id, src: V3_BASE + a.file, width: a.width, height: a.height, provisional: a.status !== 'fundo_individual', note: a.status === 'recorte_provisorio_fundo_opaco' ? 'recorte provisório com fundo opaco' : a.status === 'recorte_provisorio' ? 'recorte provisório' : 'fundo individual V3', sha256: a.sha256 });
const byId = new Map(V2_ASSETS.map((a) => [a.id, a]));
const byId3 = new Map(V3_ASSETS.map((a) => [a.id, a]));
/** V3 prevails over V2 when both exist (V3 LEIA-ME). */
export function uiAsset(id: string): UiAsset | null { const b = byId3.get(id); if (b) return fromV3(b); const a = byId.get(id); return a ? toUi(a) : null; }

/* ---------------------------------------------------------------- semantic mappings (edit here to swap) */

/** Official origin emblems (V2). Keys = official origin ids. */
export const ORIGIN_EMBLEM: Record<string, string> = {
  'ordem-do-eclipse': 'ordem-do-eclipse', vertice: 'vertice', ferrum: 'ferrum', 'coroa-partida': 'coroa-partida',
  instinto: 'instinto', veu: 'veu', desvio: 'desvio',
};

/** Competitive tiers, lowest → highest (GDD §9 / user list). Emblem ids match the V2 manifest. */
export const RANK_TIERS = [
  { id: 'escoria', name: 'Escória' }, { id: 'iniciante', name: 'Iniciante' }, { id: 'mediano', name: 'Mediano' },
  { id: 'avancado', name: 'Avançado' }, { id: 'superior', name: 'Superior' }, { id: 'mestre', name: 'Mestre' },
  { id: 'lenda', name: 'Lenda' }, { id: 'desafiante', name: 'Desafiante' },
] as const;
export type RankTierId = typeof RANK_TIERS[number]['id'];

/** Recruitment relic tier (economy CompRarity-like keys used by the relic core) → art. "Eclipse" prevails over "Mítico". */
export const RELIC_ART: Record<string, string> = {
  comum: 'relicario-comum', raro: 'relicario-raro', epico: 'relicario-epico', lendario: 'relicario-lendario', eclipse: 'relicario-eclipse',
  cosmetico: 'relicario-cosmetico',
};

/** V3 individual arena backgrounds per OFFICIAL origin (Desvio = provisional crop). Backdrops, NOT interfaces. */
export const ARENA_BY_ORIGIN: Record<string, string> = {
  'ordem-do-eclipse': 'arena3-eclipse', vertice: 'arena3-vertice', ferrum: 'arena3-ferrum', 'coroa-partida': 'arena3-coroa-partida',
  instinto: 'arena3-instinto', veu: 'arena3-veu', desvio: 'arena3-desvio-provisorio',
};
/** Default backdrop per combat mode (interchangeable in the battle setup). */
export const ARENA_BG: Record<string, string> = {
  imperial: 'arena3-eclipse', 'pve-treino': 'arena3-eclipse', subterranea: 'arena3-ferrum', nexus: 'arena3-vertice', imortais: 'arena3-coroa-partida',
  'evento-mare': 'arena3-veu',
};
/** Resource icons (V3 provisional crops, opaque black background → draw with mix-blend-mode: screen on dark panels). */
export const RESOURCE_ICON: Record<string, string> = {
  credits: 'recurso-creditos', premium: 'recurso-moeda-premium', essence: 'recurso-essencia-cosmetica', charFrag: 'recurso-fragmento-personagem',
  relicFrag: 'recurso-fragmento-relicario', skinFrag: 'recurso-fragmento-skin', energy: 'recurso-energia', life: 'recurso-vida',
};

export const SCENE = { workshop: 'oficina-skins', map: 'mapa-conceitual', logo: 'riftborn-logo' } as const;

export const originEmblem = (origin: string) => (ORIGIN_EMBLEM[origin] ? uiAsset(ORIGIN_EMBLEM[origin]) : null);
export const rankEmblem = (tier: string) => uiAsset(tier);
export const relicArt = (tier: string) => (RELIC_ART[tier] ? uiAsset(RELIC_ART[tier]) : null);
export const arenaBg = (modeId: string) => (ARENA_BG[modeId] ? uiAsset(ARENA_BG[modeId]) : null);
export const arenaByOrigin = (origin: string) => (ARENA_BY_ORIGIN[origin] ? uiAsset(ARENA_BY_ORIGIN[origin]) : null);
export const resourceIcon = (k: string) => (RESOURCE_ICON[k] ? uiAsset(RESOURCE_ICON[k]) : null);
export const sceneArt = (k: keyof typeof SCENE) => uiAsset(SCENE[k]);

/** Every mapping must point to an existing asset — used by tests and the dev asset audit. */
export function catalogProblems(): string[] {
  const out: string[] = [];
  const check = (label: string, map: Record<string, string>) => { for (const [k, id] of Object.entries(map)) if (!byId.has(id) && !byId3.has(id)) out.push(`${label}.${k} → ${id} inexistente`); };
  check('ORIGIN_EMBLEM', ORIGIN_EMBLEM); check('RELIC_ART', RELIC_ART); check('ARENA_BG', ARENA_BG); check('SCENE', SCENE);
  check('ARENA_BY_ORIGIN', ARENA_BY_ORIGIN); check('RESOURCE_ICON', RESOURCE_ICON);
  for (const t of RANK_TIERS) if (!byId.has(t.id)) out.push(`RANK ${t.id} sem emblema`);
  return out;
}
