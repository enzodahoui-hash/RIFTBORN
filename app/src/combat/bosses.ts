/**
 * V5 §4 PvE boss mechanics — the seven rules from the V5 table, expressed with the engine's existing effects.
 * Applied ONLY to the NPC side of a campaign final-boss encounter (never in PvP). Public: shown to the player before
 * and during the match. Numbers come verbatim from the V5 directive; they are experimental (r0.5.0-exp).
 */
import type { BossMutator } from './types.ts';

const m = (id: string, boss: string, text: string, ability: Omit<BossMutator['ability'], 'id' | 'name' | 'text' | 'priority' | 'blockable'> & { priority?: number }): BossMutator => ({
  id, boss, text, ability: { id: `boss-${id}`, name: boss, text, priority: ability.priority ?? 20, blockable: false, ...ability },
});

/** Keyed by campaign region id. */
export const BOSS_MUTATORS: Record<string, BossMutator> = {
  'ordem-do-eclipse': m('devorador', 'O Devorador de Ecos', 'Depois de perder uma rodada, ganha +3 de ataque na seguinte.',
    { trigger: 'reveal', conditions: [{ k: 'prevRound', result: 'lose' }], effects: [{ e: 'attack', amount: 3, target: 'self' }] }),
  vertice: m('sindico', 'O Síndico da Ruína', 'Ao vencer uma rodada, drena 1 de energia do jogador (sem violar a reserva mínima).',
    { trigger: 'win', conditions: [], effects: [{ e: 'drainEnergy', amount: 1 }] }),
  ferrum: m('abismo', 'Protocolo Abismo', 'Na primeira rodada, o poder do chefe não pode ser reduzido.',
    { trigger: 'reveal', conditions: [{ k: 'firstRound' }], effects: [{ e: 'protect', what: 'power' }] }),
  'coroa-partida': m('regente', 'Regente de Sal', 'Na última rodada, causa +1 de dano.',
    { trigger: 'reveal', conditions: [{ k: 'lastRound' }], effects: [{ e: 'damage', amount: 1, target: 'self' }] }),
  instinto: m('colosso', 'Colosso da Seiva', 'Ao perder uma rodada, cura 1 de vida (no máximo duas vezes).',
    { trigger: 'lose', conditions: [], effects: [{ e: 'heal', amount: 1 }], perMatch: 2 }),
  veu: m('boca', 'A Boca do Vazio', '+4 de ataque quando a vida dele no início da rodada for 6 ou menos.',
    { trigger: 'reveal', conditions: [{ k: 'lifeLte', n: 6 }], effects: [{ e: 'attack', amount: 4, target: 'self' }] }),
  desvio: m('maestro', 'Maestro dos Trilhos', '+3 de ataque nas rodadas pares.',
    { trigger: 'reveal', conditions: [{ k: 'evenRound' }], effects: [{ e: 'attack', amount: 3, target: 'self' }] }),
};
