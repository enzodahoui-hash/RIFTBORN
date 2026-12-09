/**
 * V5 §4 — Temporada 1 "A Primeira Ruptura": 7 regiões × 3 capítulos × 3 encontros (2 NPC + chefe/elite) = 63.
 * PURE content + rules. Names of regions, chapters and final bosses come verbatim from the V5 directive; no lore is
 * invented here: encounter dialogue is marked as pending (`textPending`). Rewards are versioned data read only by the
 * server (`first completion` of a chapter pays once; repeats pay normal match rewards only).
 * PvE boss mechanics (V5-7): applied by the combat engine to the NPC side of the FINAL boss encounter of each region
 * (chapter 3, encounter 3) — see src/combat/bosses.ts. Elites of chapters 1–2 are regular NPCs.
 */
import type { QReward } from './quests.ts';

export const CAMPAIGN_VERSION = 'campaign-s1-0.2.0-exp';
export type Diff = 'facil' | 'normal' | 'dificil';
export interface Encounter { id: string; n: 1 | 2 | 3; kind: 'npc' | 'chefe'; difficulty: Diff; title: string; textPending: true; finalBoss: boolean; region: string }
export interface Chapter { id: string; region: string; n: 1 | 2 | 3; title: string; encounters: Encounter[]; reward: QReward }
export interface Region { id: string; name: string; boss: string; mechanic: string; mechanicActive: true; chapters: Chapter[] }

const RAW: [string, string, [string, string, string], string, string][] = [
  ['ordem-do-eclipse', 'Eclipse', ['Porto silencioso', 'Nona sombra', 'Memória partida'], 'O Devorador de Ecos', 'Após perder uma rodada, ganha +3 de ataque na seguinte'],
  ['vertice', 'Vértice', ['Dívida de sangue', 'Cassino vazio', 'Último contrato'], 'O Síndico da Ruína', 'Após vencer uma rodada, drena 1 de energia sem violar a reserva'],
  ['ferrum', 'Ferrum', ['Sinal perdido', 'Fundição rebelde', 'Núcleo zero'], 'Protocolo Abismo', 'Proteção de poder na primeira rodada'],
  ['coroa-partida', 'Coroa', ['Ponte quebrada', 'Trono roubado', 'Coroa em cinzas'], 'Regente de Sal', '+1 de dano na última rodada'],
  ['instinto', 'Instinto', ['Trilha ancestral', 'Caçada invertida', 'Raiz do mundo'], 'Colosso da Seiva', 'Cura 1 após derrota na rodada, no máximo duas vezes'],
  ['veu', 'Véu', ['Espelhos cegos', 'Cidade sem sono', 'Último eclipse'], 'A Boca do Vazio', '+4 de ataque quando a vida no início da rodada for ≤ 6'],
  ['desvio', 'Desvio', ['Linha interditada', 'Guerra do beco', 'Trem fantasma'], 'Maestro dos Trilhos', '+3 de ataque em rodadas pares'],
];
/** First-completion chapter rewards (V5 §4). Chapter 3 also gives 20 Eclipse fragments (once). */
const CH_REWARD: QReward[] = [
  { credits: 100, relic: 'comum', orgXp: 10 },
  { credits: 200, relic: 'raro', orgXp: 20 },
  { credits: 350, relic: 'epico', orgXp: 40, eclipseFrags: 20 },
];
const DIFFS: Diff[][] = [['facil', 'facil', 'normal'], ['normal', 'normal', 'dificil'], ['normal', 'dificil', 'dificil']];

export const REGIONS: Region[] = RAW.map(([id, name, chapters, boss, mechanic]) => ({
  id, name, boss, mechanic, mechanicActive: true,
  chapters: chapters.map((title, ci) => {
    const chId = `s1.${id}.c${ci + 1}`;
    return {
      id: chId, region: id, n: (ci + 1) as 1 | 2 | 3, title, reward: CH_REWARD[ci],
      encounters: ([1, 2, 3] as const).map((n) => ({
        id: `${chId}.e${n}`, n, kind: n === 3 ? 'chefe' : 'npc', difficulty: DIFFS[ci][n - 1],
        title: n === 3 ? (ci === 2 ? `Chefe final: ${boss}` : 'Elite do capítulo') : `Encontro ${n}`, textPending: true, finalBoss: n === 3 && ci === 2, region: id,
      })),
    } satisfies Chapter;
  }),
}));
export const ENCOUNTERS = REGIONS.flatMap((r) => r.chapters.flatMap((c) => c.encounters));
export const encounterById = (id: string) => ENCOUNTERS.find((e) => e.id === id);
export const chapterOf = (encId: string) => REGIONS.flatMap((r) => r.chapters).find((c) => c.encounters.some((e) => e.id === encId));
export const chapterById = (id: string) => REGIONS.flatMap((r) => r.chapters).find((c) => c.id === id);
export const regionOf = (chId: string) => REGIONS.find((r) => r.chapters.some((c) => c.id === chId));

export interface CampaignDoc { v: 1; done: string[]; chaptersPaid: string[]; regionsDone: string[] }
export const emptyCampaign = (): CampaignDoc => ({ v: 1, done: [], chaptersPaid: [], regionsDone: [] });

/** Encounters unlock in order inside a chapter; a chapter unlocks after the previous one; every region is open. */
export function isUnlocked(doc: CampaignDoc, encId: string): boolean {
  const ch = chapterOf(encId); if (!ch) return false;
  const reg = regionOf(ch.id)!;
  const prevCh = reg.chapters[ch.n - 2];
  if (prevCh && !prevCh.encounters.every((e) => doc.done.includes(e.id))) return false;
  const prevEnc = ch.encounters[encounterById(encId)!.n - 2];
  return !prevEnc || doc.done.includes(prevEnc.id);
}

/** Applies a WIN in an encounter. Returns what became newly complete (chapter reward to pay, region finished). */
export function applyWin(doc: CampaignDoc, encId: string): { newChapter?: Chapter; newRegion?: Region } {
  if (!encounterById(encId)) return {};
  if (!doc.done.includes(encId)) doc.done.push(encId);
  const ch = chapterOf(encId)!; const out: { newChapter?: Chapter; newRegion?: Region } = {};
  if (ch.encounters.every((e) => doc.done.includes(e.id)) && !doc.chaptersPaid.includes(ch.id)) { doc.chaptersPaid.push(ch.id); out.newChapter = ch; }
  const reg = regionOf(ch.id)!;
  if (reg.chapters.every((c) => doc.chaptersPaid.includes(c.id)) && !doc.regionsDone.includes(reg.id)) { doc.regionsDone.push(reg.id); out.newRegion = reg; }
  return out;
}

export function campaignView(doc: CampaignDoc) {
  return {
    version: CAMPAIGN_VERSION,
    regions: REGIONS.map((r) => ({ ...r, done: doc.regionsDone.includes(r.id),
      chapters: r.chapters.map((c) => ({ ...c, paid: doc.chaptersPaid.includes(c.id),
        encounters: c.encounters.map((e) => ({ ...e, done: doc.done.includes(e.id), unlocked: isUnlocked(doc, e.id) })) })) })),
    totals: { encounters: ENCOUNTERS.length, done: doc.done.length, chapters: doc.chaptersPaid.length, regions: doc.regionsDone.length },
  };
}
