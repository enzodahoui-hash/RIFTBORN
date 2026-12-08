/**
 * SCARCITY / INSPECTION DATA — derived ONLY from recorded state. Never invents circulation numbers.
 * Statistical scarcity ≠ economic value: nothing here implies a price or guaranteed value.
 */
import type { EconState, Unit } from './types.ts';
import { isPerfect, ivPct } from './generate.ts';

export interface CharScarcity {
  characterId: string; issued: number; existing: number; destroyed: number; perfectIssued: number; perfectExisting: number;
  ivHistogram: Record<string, number>; byFinish: Record<string, number>; byEdition: Record<string, number>;
}
const BANDS: [string, number, number][] = [['0-19', 0, 20], ['20-39', 20, 40], ['40-59', 40, 60], ['60-79', 60, 80], ['80-94', 80, 95], ['95-99', 95, 100], ['100', 100, 101]];

export function characterScarcity(s: EconState, characterId: string): CharScarcity {
  const us = Object.values(s.units).filter((u) => u.characterId === characterId);
  const alive = us.filter((u) => !u.destroyed);
  const hist: Record<string, number> = Object.fromEntries(BANDS.map(([k]) => [k, 0]));
  const byFinish: Record<string, number> = {}, byEdition: Record<string, number> = {};
  for (const u of alive) {
    const p = ivPct(u.iv); const band = BANDS.find(([, lo, hi]) => p >= lo && p < hi)!; hist[band[0]]++;
    byFinish[u.finishId] = (byFinish[u.finishId] ?? 0) + 1;
    if (u.bound?.editionId) byEdition[u.bound.editionId] = (byEdition[u.bound.editionId] ?? 0) + 1;
  }
  return {
    characterId, issued: s.serials[characterId] ?? 0, existing: alive.length, destroyed: us.length - alive.length,
    perfectIssued: us.filter((u) => isPerfect(u.iv)).length, perfectExisting: alive.filter((u) => isPerfect(u.iv)).length,
    ivHistogram: hist, byFinish, byEdition,
  };
}

export interface UnitInspection {
  unit: Unit; ivPct: number; perfect: boolean; zero: boolean; scarcity: CharScarcity;
  sameFinishExisting: number; editionIssued?: number; editionCap?: number; universe: 'demo-local' | 'producao';
  disclaimer: string;
}
export function inspectUnit(s: EconState, unitId: string, editionCap?: number): UnitInspection | null {
  const u = s.units[unitId]; if (!u) return null;
  const sc = characterScarcity(s, u.characterId);
  return {
    unit: u, ivPct: ivPct(u.iv), perfect: isPerfect(u.iv), zero: u.iv.forca + u.iv.impacto + u.iv.tecnica === 0, scarcity: sc,
    sameFinishExisting: sc.byFinish[u.finishId] ?? 0,
    editionIssued: u.bound?.editionId ? s.editions[u.bound.editionId] : undefined, editionCap,
    universe: s.env === 'prod' ? 'producao' : 'demo-local',
    disclaimer: s.env === 'prod'
      ? 'Escassez estatística registrada pelo servidor. Não indica nem garante valor econômico.'
      : 'DEMONSTRAÇÃO: números contam apenas o universo local deste navegador (você + negociantes simulados). Não são circulação real. Escassez ≠ valor.',
  };
}
