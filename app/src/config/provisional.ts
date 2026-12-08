// PROVISIONAL values. Everything here is a placeholder for decisions that will
// come from the combat / economy questionnaires. UI components must read these
// through props or this module, never hard-code them.
export const PROVISIONAL = {
  deckSize: 8, // "provisoriamente" per brief
  ivMax: 15, // per component, 3 components (demo)
  maxStars: 5,
  battleRounds: 4,
  startLife: 12, // demo only for visual meters
  startEnergy: 12,
  compareMax: 2,
  note: 'Valores provisórios: não são regras do jogo.',
} as const;
