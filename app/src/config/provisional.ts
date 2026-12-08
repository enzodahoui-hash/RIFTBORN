// PROVISIONAL values. Everything here is a placeholder for decisions that will
// come from the combat / economy questionnaires. UI components must read these
// through props or this module, never hard-code them.
export const PROVISIONAL = {
  deckSize: 8, // "provisoriamente" per brief
  ivMax: 15, // per component, 3 components (demo)
  maxStars: 5,
  battleRounds: 4,
  startLife: 15, // mirrors MODES (combat/modes.ts); the engine reads modes, not this
  startEnergy: 15,
  compareMax: 2,
  note: 'Valores provisórios: não são regras do jogo.',
} as const;
