/**
 * ECONOMY CATALOG — content as versioned data. Pure.
 *
 * HONESTY NOTES (see docs/game-design/open-questions.md):
 *  - The approved 7-origin list, the 70/45-character catalog and Zed's approved Full Art are NOT in this repository.
 *    The demo roster below = the 12 playable characters of the combat ruleset (r0.2.0-exp) + Zed as a catalog entry
 *    (Ordem do Eclipse, mythic) WITHOUT combat data. Nothing here is the definitive economy.
 *  - `scenario45()` is a HYPOTHETICAL launch roster (synthetic ids) used only by supply simulations.
 *  - Aesthetic tier names, skin names other than Zed's (user-provided), finish names and edition caps are placeholders.
 */
import type { AestheticTier, CompRarity } from './types.ts';
import { V4_CHARACTERS } from '../combat/content-v4.ts';

/** 'legado' = archived prototype character: existing units stay valid/tradable, but it is never drawn nor crafted. */
export type CharStatus = 'lancado' | 'nao-lancado' | 'expansao' | 'legado';
export interface EconOrigin { id: string; name: string; status: 'atual-demo' | 'candidata' | 'oficial' | 'legado'; note: string }
/** Seven candidate origins requested in Etapas 05/06 + the six origins that the current playable demo characters use. */
export const ECON_ORIGINS: EconOrigin[] = [
  { id: 'vertice', name: 'Vértice', status: 'candidata', note: 'Origem candidata (sem personagens lançados neste repositório).' },
  { id: 'ferrum', name: 'Ferrum', status: 'candidata', note: 'Origem candidata (sem personagens lançados neste repositório).' },
  { id: 'coroa-partida', name: 'Coroa Partida', status: 'candidata', note: 'Origem candidata (sem personagens lançados neste repositório).' },
  { id: 'instinto', name: 'Instinto', status: 'candidata', note: 'Origem candidata (sem personagens lançados neste repositório).' },
  { id: 'veu', name: 'Véu', status: 'candidata', note: 'Origem candidata (sem personagens lançados neste repositório).' },
  { id: 'desvio', name: 'Desvio', status: 'candidata', note: 'Origem candidata (sem personagens lançados neste repositório).' },
  { id: 'ordem-do-eclipse', name: 'Ordem do Eclipse', status: 'candidata', note: 'Ilha das Sombras. 10 personagens aprovados para o lançamento segundo o usuário — lista não está no repositório; só Zed cadastrado.' },
  { id: 'sindicato', name: 'Sindicato', status: 'atual-demo', note: 'Origem do protótipo atual (Etapa 01/02).' },
  { id: 'imperio', name: 'Império', status: 'atual-demo', note: 'Origem do protótipo atual (Etapa 01/02).' },
  { id: 'submundo', name: 'Submundo', status: 'atual-demo', note: 'Origem do protótipo atual (Etapa 01/02).' },
  { id: 'projeto-zero', name: 'Projeto Zero', status: 'atual-demo', note: 'Origem do protótipo atual (Etapa 01/02).' },
  { id: 'selvagens', name: 'Selvagens', status: 'atual-demo', note: 'Origem do protótipo atual (Etapa 01/02).' },
  { id: 'abismo', name: 'Abismo', status: 'atual-demo', note: 'Origem do protótipo atual (Etapa 01/02).' },
];
export const ORIGIN_NAME: Record<string, string> = Object.fromEntries(ECON_ORIGINS.map((o) => [o.id, o.name]));

export interface EconCharacter {
  id: string; name: string; origin: string; rarity: CompRarity; status: CharStatus;
  /** Relative weight INSIDE its rarity (second draw stage). 1 = standard. */
  weight: number;
  playable: boolean;            // has combat data in the current ruleset
  note?: string;
}

export const DEMO_CHARACTERS: EconCharacter[] = [
  { id: 'don-capone', name: 'Don Capone', origin: 'sindicato', rarity: 'lendario', status: 'lancado', weight: 1, playable: true },
  { id: 'madame-rouge', name: 'Madame Rouge', origin: 'sindicato', rarity: 'epico', status: 'lancado', weight: 1, playable: true },
  { id: 'o-exilado', name: 'O Exilado', origin: 'imperio', rarity: 'mitico', status: 'lancado', weight: 1, playable: true },
  { id: 'kenshi', name: 'Kenshi', origin: 'imperio', rarity: 'raro', status: 'lancado', weight: 1, playable: true },
  { id: 'nyx', name: 'Nyx', origin: 'submundo', rarity: 'lendario', status: 'lancado', weight: 1, playable: true },
  { id: 'mao-leve', name: 'Mão Leve', origin: 'submundo', rarity: 'comum', status: 'lancado', weight: 1, playable: true },
  { id: 'dr-glitch', name: 'Dr. Glitch', origin: 'projeto-zero', rarity: 'raro', status: 'lancado', weight: 1, playable: true },
  { id: 'mk-09', name: 'MK-09', origin: 'projeto-zero', rarity: 'incomum', status: 'lancado', weight: 1, playable: true },
  { id: 'brutus', name: 'Brutus', origin: 'selvagens', rarity: 'incomum', status: 'lancado', weight: 1, playable: true },
  { id: 'frangolino', name: 'Frangolino', origin: 'selvagens', rarity: 'comum', status: 'lancado', weight: 1, playable: true },
  { id: 'mordek', name: 'Mordek', origin: 'abismo', rarity: 'epico', status: 'lancado', weight: 1, playable: true },
  { id: 'vespera', name: 'Vespera', origin: 'abismo', rarity: 'mitico', status: 'lancado', weight: 1, playable: true },
  { id: 'zed', name: 'Zed', origin: 'ordem-do-eclipse', rarity: 'mitico', status: 'lancado', weight: 0.5, playable: false,
    note: 'Cadastro econômico apenas. Dados de combate e Full Art aprovada não estão no repositório (aguardando material).' },
];

/**
 * HYPOTHETICAL 45-character launch roster for supply simulation only. Synthetic ids. 10 are Ordem do Eclipse
 * (as approved by the user) with reduced in-rarity weight 0.5 (hypothesis H-E9). Rarity mix is an assumption (H-E8).
 */
export function scenario45(): EconCharacter[] {
  const mix: [CompRarity, number][] = [['comum', 10], ['incomum', 10], ['raro', 9], ['epico', 7], ['lendario', 5], ['mitico', 4]];
  const others = ['vertice', 'ferrum', 'coroa-partida', 'instinto', 'veu', 'desvio'];
  const out: EconCharacter[] = []; let i = 0;
  // Eclipse distribution among rarities (hypothesis): 1 comum, 1 incomum, 2 raro, 2 epico, 2 lendario, 2 mitico (Zed among them)
  const eclipseQuota: Record<CompRarity, number> = { comum: 1, incomum: 1, raro: 2, epico: 2, lendario: 2, mitico: 2 };
  for (const [r, n] of mix) for (let k = 0; k < n; k++) {
    const eclipse = k < eclipseQuota[r];
    const id = r === 'mitico' && k === 0 ? 'zed' : `hip-${String(++i).padStart(2, '0')}`;
    out.push({ id, name: id === 'zed' ? 'Zed' : `Hipotético ${i}`, origin: eclipse ? 'ordem-do-eclipse' : others[(i + k) % others.length], rarity: r, status: 'lancado', weight: eclipse ? 0.5 : 1, playable: false });
  }
  return out;
}

/* ------------------------------------------------------------------ cosmetics */
export const AESTHETIC_NAMES: Record<AestheticTier, string> = { E1: 'Estética I', E2: 'Estética II', E3: 'Estética III', E4: 'Estética IV', E5: 'Estética V' };
export type Availability = 'disponivel' | 'pendente-aprovacao' | 'sazonal-encerrada';
export interface SkinDef {
  id: string; characterId: string; name: string; tier: AestheticTier;
  binding: 'normal' | 'vinculada';       // 'vinculada' = special edition bound to a unit
  editionId?: string;
  season?: string; event?: string; chapter?: string; narrative: string; releaseAt?: string;
  availability: Availability; availabilityRule: string; identity: string; effects: string[];
  artKey: string;                        // asset-manifest id
}
export interface EditionDef { id: string; name: string; kind: 'numerada' | 'sazonal'; cap?: number; note: string }
export interface FinishDef { id: string; name: string; scope: 'geral' | string; tier: AestheticTier; layers: string[] }
export interface CosmeticDef { id: string; kind: 'frame' | 'emblem' | 'effect'; name: string; tier: AestheticTier; characterId?: string }

export const EDITIONS: EditionDef[] = [
  { id: 'fundadores', name: 'Edição Fundadores (exemplo)', kind: 'numerada', cap: 100, note: 'Teto anunciado: 100. Nunca reemitida acima do teto. Valor de teto é EXEMPLO de demonstração.' },
  { id: 'temporada-1', name: 'Temporada 1 (sazonal)', kind: 'sazonal', note: 'Sazonal: pode retornar. Não é apresentada como exclusiva permanente.' },
];
export const FINISH_DEFS: FinishDef[] = [
  { id: 'original', name: 'Original', scope: 'geral', tier: 'E1', layers: [] },
  { id: 'chrome', name: 'Chrome', scope: 'geral', tier: 'E2', layers: ['reflexo'] },
  { id: 'gold', name: 'Gold', scope: 'geral', tier: 'E3', layers: ['reflexo', 'textura'] },
  { id: 'prisma', name: 'Prisma', scope: 'geral', tier: 'E3', layers: ['holo', 'iluminacao'] },
  { id: 'obsidiana', name: 'Obsidiana', scope: 'geral', tier: 'E4', layers: ['material', 'reflexo'] },
  { id: 'cosmica', name: 'Cósmica', scope: 'geral', tier: 'E4', layers: ['particulas', 'animacao'] },
  { id: 'eclipse-carmesim', name: 'Eclipse Carmesim', scope: 'ordem-do-eclipse', tier: 'E5', layers: ['particulas', 'iluminacao', 'animacao', 'inspecao'] },
];

const SKIN_VARIANTS: { suf: string; name: string; tier: AestheticTier; season: string; narrative: string }[] = [
  { suf: 'sobrevivente', name: 'Sobrevivente', tier: 'E2', season: 'Temporada 1', narrative: 'Marcas da Guerra das Cinzas.' },
  { suf: 'corrompida', name: 'Corrompida', tier: 'E3', season: 'Temporada 2', narrative: 'Tocado pelo que veio de baixo.' },
  { suf: 'ascendida', name: 'Ascendida', tier: 'E4', season: 'Temporada 3', narrative: 'A versão que a lenda conta.' },
];
const ZED_SKINS: [string, string][] = [
  ['o-herdeiro', 'O Herdeiro'], ['noite-dos-99-sinos', 'A Noite dos 99 Sinos'], ['ultimo-herege', 'O Último Herege'],
  ['eclipse-absoluto', 'Eclipse Absoluto'], ['ultima-alvorada', 'A Última Alvorada'], ['sem-memorias', 'Sem Memórias'],
];

export function buildSkins(chars: EconCharacter[]): SkinDef[] {
  const out: SkinDef[] = [];
  for (const c of chars) {
    if (c.id === 'zed') {
      for (const [suf, name] of ZED_SKINS) out.push({ id: `zed:${suf}`, characterId: 'zed', name, tier: suf === 'eclipse-absoluto' ? 'E5' : 'E4', binding: 'normal',
        narrative: 'Skin narrativa de Zed citada pelo usuário. Narrativa, capítulo e data aguardam aprovação.', availability: 'pendente-aprovacao',
        availabilityRule: 'Indisponível até aprovação da narrativa (§19).', identity: 'Ordem do Eclipse', effects: [], artKey: `skin.zed.${suf}` });
      continue;
    }
    for (const v of SKIN_VARIANTS) out.push({ id: `${c.id}:${v.suf}`, characterId: c.id, name: v.name, tier: v.tier, binding: 'normal', season: v.season,
      narrative: v.narrative, availability: 'disponivel', availabilityRule: 'Relicários cosméticos e Oficina (demo).', identity: c.origin, effects: [], artKey: `skin.${c.id}.${v.suf}` });
    out.push({ id: `${c.id}:fundador`, characterId: c.id, name: 'Fundador (edição numerada)', tier: 'E5', binding: 'vinculada', editionId: 'fundadores',
      narrative: 'Edição especial vinculada permanentemente à unidade.', availability: 'disponivel', availabilityRule: 'Somente por concessão de evento (demo).',
      identity: c.origin, effects: ['assinatura-serial'], artKey: `skin.${c.id}.fundador` });
  }
  return out;
}
export const COSMETIC_DEFS: CosmeticDef[] = [
  { id: 'frame:cinzas', kind: 'frame', name: 'Moldura das Cinzas', tier: 'E2' },
  { id: 'frame:selo-carmesim', kind: 'frame', name: 'Moldura Selo Carmesim', tier: 'E4' },
  { id: 'emblem:farol', kind: 'emblem', name: 'Emblema do Farol', tier: 'E1' },
  { id: 'emblem:eclipse', kind: 'emblem', name: 'Emblema do Eclipse', tier: 'E3' },
  { id: 'effect:brasas', kind: 'effect', name: 'Efeito Brasas', tier: 'E3' },
  { id: 'effect:sombra-viva', kind: 'effect', name: 'Efeito Sombra Viva', tier: 'E5' },
];

export interface Catalog { version: string; characters: EconCharacter[]; skins: SkinDef[]; finishes: FinishDef[]; editions: EditionDef[]; cosmetics: CosmeticDef[] }
export function makeCatalog(characters: EconCharacter[], version: string): Catalog {
  return { version, characters, skins: buildSkins(characters), finishes: FINISH_DEFS, editions: EDITIONS, cosmetics: COSMETIC_DEFS };
}
export const DEMO_CATALOG: Catalog = makeCatalog(DEMO_CHARACTERS, 'cat-demo-0.5.0');
export const released = (cat: Catalog) => cat.characters.filter((c) => c.status === 'lancado');

/* ================================================================== RIFTBORN catalog (cat-riftborn-0.6.0)
 * Used by the local demo host since ruleset r0.3.0. The 10 Ordem do Eclipse characters are the launched, playable,
 * drawable cast (all equal in-rarity weight: each rarity has a single Eclipse candidate pool, so H-E9 no longer applies).
 * The 12 prototype characters are 'legado': old units remain valid and tradable; never drawn, never crafted.
 * DEMO_CATALOG above stays as the archived catalog (old tests and the econ simulation baseline use it).
 */
export const ECLIPSE_ECON: EconCharacter[] = [
  ['zed', 'Zed', 'mitico'], ['kaori', 'Kaori', 'lendario'], ['renji', 'Renji', 'lendario'], ['mestre-shigure', 'Mestre Shigure', 'lendario'],
  ['oniro', 'Oniro', 'epico'], ['kuro-hana', 'Kuro Hana', 'epico'], ['rin', 'Rin', 'raro'], ['jin', 'Jin', 'raro'],
  ['karasu', 'Karasu', 'incomum'], ['taro', 'Taro', 'comum'],
].map(([id, name, rarity]) => ({ id, name, origin: 'ordem-do-eclipse', rarity: rarity as CompRarity, status: 'lancado' as const, weight: 1, playable: true }));
export const LEGACY_ECON: EconCharacter[] = DEMO_CHARACTERS.filter((c) => c.id !== 'zed')
  .map((c) => ({ ...c, status: 'legado' as const, note: 'Protótipo arquivado (conteúdo legado de desenvolvimento): não é sorteado nem fabricado.' }));
export const RIFTBORN_ORIGINS: EconOrigin[] = ECON_ORIGINS.map((o) => o.id === 'ordem-do-eclipse'
  ? { ...o, status: 'oficial', note: 'Ilha das Sombras. 10 personagens lançados (r0.3.0).' }
  : o.status === 'atual-demo' ? { ...o, status: 'legado', note: 'Origem do protótipo arquivada como legado.' }
  : { ...o, status: 'oficial', note: '10 personagens de lançamento (V4; números provisórios).' });
/** V4: the other 60 launch characters (combat numbers are provisional proposals; economy treats them as launched). */
export const V4_ECON: EconCharacter[] = V4_CHARACTERS.map((c) => ({ id: c.id, name: c.name, origin: c.origin, rarity: c.rarity as CompRarity, status: 'lancado' as const, weight: 1, playable: true,
  note: 'Atributos e habilidades provisórios (V4).' }));
export const RIFTBORN_CATALOG: Catalog = makeCatalog([...ECLIPSE_ECON, ...V4_ECON, ...LEGACY_ECON], 'cat-riftborn-0.7.0');
