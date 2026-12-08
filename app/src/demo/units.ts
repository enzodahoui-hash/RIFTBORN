import type { CardUnit, FinishId, SkinId, CharacterDef, HistoryEntry } from '@/domain/types';
import { CHARACTERS, CHAR_BY_ID } from './characters';
import { mulberry32 } from '@/lib/rng';
import { PROVISIONAL } from '@/config/provisional';

/**
 * DEMO unit generator. The weights below only make the demo collection look varied.
 * They are NOT drop rates, NOT scarcity and NOT a design decision.
 */
const FINISH_DEMO_WEIGHTS: [FinishId, number][] = [['original', 40], ['chrome', 18], ['gold', 15], ['prisma', 12], ['obsidiana', 8], ['cosmica', 7]];
const SKIN_DEMO_WEIGHTS: [SkinId, number][] = [['original', 55], ['sobrevivente', 20], ['corrompida', 15], ['ascendida', 10]];
const ORGS = ['Cinza & Cia', 'Os Sem Bandeira', 'Lanterna Azul', 'Casa Marfim', 'Quarto Andar', 'Fio Solto', 'Ordem do Pêndulo'];
export const OWN_ORG_TOKEN = '__own__';

function pick<T>(rnd: () => number, table: [T, number][]): T {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [v, w] of table) { if ((r -= w) <= 0) return v; }
  return table[0][0];
}
const iso = (d: number) => new Date(Date.UTC(2026, 8, 1 + d)).toISOString().slice(0, 10);

export function makeUnit(c: CharacterDef, seed: number, index: number, forceFirstOriginal = false): CardUnit {
  const rnd = mulberry32(seed * 977 + index * 131);
  const max = PROVISIONAL.ivMax;
  const roll = () => Math.min(max, Math.floor((rnd() + rnd() + rnd()) / 3 * (max + 1) * 1.0 + rnd() * 2));
  const skin = forceFirstOriginal ? 'original' : pick(rnd, SKIN_DEMO_WEIGHTS);
  const finish = forceFirstOriginal ? 'original' : pick(rnd, FINISH_DEMO_WEIGHTS);
  const limited = finish !== 'original' && rnd() > 0.55;
  const of = limited ? [50, 100, 250, 500][Math.floor(rnd() * 4)] : 0;
  const acquired = Math.floor(rnd() * 90);
  const history: HistoryEntry[] = [
    { at: iso(acquired), kind: rnd() > 0.5 ? 'recrutada' : 'comprada', text: 'Entrou na organização (dado demonstrativo).' },
  ];
  if (rnd() > 0.4) history.push({ at: iso(acquired + 12), kind: 'vencedora', text: 'Participou de uma vitória em campanha (demo).' });
  return {
    id: `u-${c.id}-${index}`,
    characterId: c.id,
    iv: { a: roll(), b: roll(), c: roll() },
    cosmetic: {
      skin, finish, variant: (['A', 'B', 'C'] as const)[Math.floor(rnd() * 3)],
      patternSeed: Math.floor(rnd() * 99999) + 1,
      serial: limited ? { n: 1 + Math.floor(rnd() * of), of } : undefined,
      edition: limited ? 'Edição Fundadores' : 'Edição Base',
      season: skin === 'original' ? 'Temporada 0' : skin === 'sobrevivente' ? 'Temporada 1' : skin === 'corrompida' ? 'Temporada 2' : 'Temporada 3',
      limited,
    },
    acquiredAt: iso(acquired),
    history,
    owners: [
      ...(rnd() > 0.6 ? [{ org: ORGS[Math.floor(rnd() * ORGS.length)], from: iso(Math.max(0, acquired - 30)), to: iso(acquired) }] : []),
      { org: OWN_ORG_TOKEN, from: iso(acquired) },
    ],
    stats: { battles: Math.floor(rnd() * 40), wins: 0 },
    demo: true,
  };
}

// Legacy demo units keep their ids/seeds (append-only). Eclipse units (r0.3.0) are demo data too — not real ownership.
const DISCOVERED = new Set(['don-capone', 'madame-rouge', 'o-exilado', 'kenshi', 'nyx', 'mao-leve', 'dr-glitch', 'brutus', 'frangolino', 'mk-09',
  'zed', 'kaori', 'oniro', 'kuro-hana', 'rin', 'jin', 'karasu', 'taro']);
const COUNTS: Record<string, number> = { 'don-capone': 4, 'madame-rouge': 3, 'o-exilado': 2, 'kenshi': 5, 'nyx': 3, 'mao-leve': 6, 'dr-glitch': 4, 'brutus': 5, 'frangolino': 4, 'mk-09': 3,
  zed: 1, kaori: 1, oniro: 2, 'kuro-hana': 1, rin: 2, jin: 2, karasu: 3, taro: 3 };

function build(): CardUnit[] {
  const units: CardUnit[] = [];
  CHARACTERS.forEach((c, ci) => {
    if (!DISCOVERED.has(c.id)) return;
    for (let i = 0; i < (COUNTS[c.id] ?? 2); i++) {
      const u = makeUnit(c, ci + 11, i, i === 0 && ci % 3 === 0);
      u.stats.wins = Math.floor(u.stats.battles * (0.35 + ((u.iv.a + u.iv.b + u.iv.c) / 45) * 0.3));
      units.push(u);
    }
  });
  return units;
}
export const DEMO_UNITS: CardUnit[] = build();
export const UNIT_BY_ID: Record<string, CardUnit> = Object.fromEntries(DEMO_UNITS.map(u => [u.id, u]));
export const isDiscovered = (characterId: string) => DISCOVERED.has(characterId);
export const charOf = (u: CardUnit) => CHAR_BY_ID[u.characterId];
export const ivPct = (u: { iv: { a: number; b: number; c: number } }) => Math.round(((u.iv.a + u.iv.b + u.iv.c) / (PROVISIONAL.ivMax * 3)) * 100);
