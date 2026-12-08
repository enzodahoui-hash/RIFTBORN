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

export const V2_BASE = '/art/riftborn/v2/';

export interface UiAsset { id: string; src: string; width: number; height: number; provisional: boolean; note: string; sha256: string }

const toUi = (a: V2Asset): UiAsset => ({ id: a.id, src: V2_BASE + a.file, width: a.width, height: a.height, provisional: a.status === 'provisorio_recorte', note: a.note, sha256: a.sha256 });
const byId = new Map(V2_ASSETS.map((a) => [a.id, a]));
export function uiAsset(id: string): UiAsset | null { const a = byId.get(id); return a ? toUi(a) : null; }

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

/** Arena backdrops (provisional, NOT interfaces). `cristal` does not imply an official origin (V2 LEIA-ME). */
export const ARENA_BG: Record<string, string> = {
  imperial: 'arena-eclipse', 'pve-treino': 'arena-eclipse', subterranea: 'arena-coroa', nexus: 'arena-cristal', imortais: 'arena-eclipse',
  'evento-mare': 'arena-cristal',
};

export const SCENE = { workshop: 'oficina-skins', map: 'mapa-conceitual', logo: 'riftborn-logo' } as const;

export const originEmblem = (origin: string) => (ORIGIN_EMBLEM[origin] ? uiAsset(ORIGIN_EMBLEM[origin]) : null);
export const rankEmblem = (tier: string) => uiAsset(tier);
export const relicArt = (tier: string) => (RELIC_ART[tier] ? uiAsset(RELIC_ART[tier]) : null);
export const arenaBg = (modeId: string) => (ARENA_BG[modeId] ? uiAsset(ARENA_BG[modeId]) : null);
export const sceneArt = (k: keyof typeof SCENE) => uiAsset(SCENE[k]);

/** Every mapping must point to an existing asset — used by tests and the dev asset audit. */
export function catalogProblems(): string[] {
  const out: string[] = [];
  const check = (label: string, map: Record<string, string>) => { for (const [k, id] of Object.entries(map)) if (!byId.has(id)) out.push(`${label}.${k} → ${id} inexistente`); };
  check('ORIGIN_EMBLEM', ORIGIN_EMBLEM); check('RELIC_ART', RELIC_ART); check('ARENA_BG', ARENA_BG); check('SCENE', SCENE);
  for (const t of RANK_TIERS) if (!byId.has(t.id)) out.push(`RANK ${t.id} sem emblema`);
  return out;
}
