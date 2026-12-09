import type { ModeConfig } from './types.ts';

/**
 * Arenas / modes — configuration only. Names and extra limits are PROVISIONAL and editable here.
 * APPROVED by the brief (Etapa 02): 25-star main competitive limit; life 15; energy 15; 4 cards; 4 rounds;
 * 15 s decision; no automatic energy recovery in competitive.
 * Fury ON in every mode (user decision 2026-12-09, UR-2): +3 energy for +2 damage — PROVISIONAL numbers.
 * No public online queues are implied by this list (brief §6): they are local/NPC modes until
 * population and matchmaking are evaluated.
 */
const base: Omit<ModeConfig, 'id' | 'name' | 'starLimit' | 'kind' | 'av'> = {
  deckSize: 8, handSize: 4, rounds: 4, startLife: 15, startEnergy: 15, maxLife: 15, maxEnergy: 15,
  decisionSeconds: 15, energyRegenPerRound: 0, arenaEffects: [], fury: { cost: 3, damage: 2 }, rewardsMultiplier: 1, provisional: true,
};

export const MODES: Record<string, ModeConfig> = {
  subterranea: { ...base, id: 'subterranea', name: 'Arena Subterrânea', kind: 'pvp', starLimit: 20, av: { music: 'combat', theme: 'submundo' }, note: 'Experimental: decks baratos.' },
  imperial: { ...base, id: 'imperial', name: 'Arena Imperial', kind: 'pvp', starLimit: 25, provisional: false, av: { music: 'combat', theme: 'imperio' }, note: 'Limite competitivo principal (aprovado: 25 estrelas).' },
  nexus: { ...base, id: 'nexus', name: 'Arena Nexus', kind: 'pvp', starLimit: 30, av: { music: 'combat', theme: 'projeto-zero' }, note: 'Experimental.' },
  imortais: { ...base, id: 'imortais', name: 'Arena dos Imortais', kind: 'pvp', starLimit: 40, av: { music: 'combat', theme: 'abismo' }, note: 'Experimental: praticamente sem limite.' },
  'evento-mare': {
    ...base, id: 'evento-mare', name: 'Evento: Maré Invertida', kind: 'event', starLimit: 22, decisionSeconds: 20, av: { music: 'combat', theme: 'abismo' },
    bannedCharacters: ['vespera'], note: 'Exemplo de evento com limite personalizado, banimento e efeito de arena.',
    arenaEffects: [{ id: 'mare-alta', name: 'Maré Alta', text: 'Todas as cartas: Dano +1.', ability: { id: 'arena-mare-alta', name: 'Maré Alta', text: 'Dano +1.', trigger: 'reveal', conditions: [], effects: [{ e: 'damage', amount: 1, target: 'self' }], priority: 15, blockable: false } }],
  },
  'pve-treino': { ...base, id: 'pve-treino', name: 'Treino contra NPC', kind: 'pve', starLimit: 25, decisionSeconds: 30, av: { music: 'combat', theme: 'imperio' }, note: 'PvE: cronômetro mais longo.' },
};
export const DEFAULT_MODE = 'imperial';
export const MODE_LIST = Object.values(MODES);
