import type { AbilityDef, CharacterCombatDef, OriginBonusDef, OriginId, RarityId } from './types.ts';

/**
 * V4 — PROVISIONAL PROPOSALS for the 60 launch characters outside the Ordem do Eclipse, and for the six origin
 * bonuses still undefined. Requested by the user (V4 §3: "crie propostas provisórias balanceadas em arquivos
 * configuráveis, preservando tudo que já foi definido"). NOTHING here is approved:
 *   - stats follow a per-star BUDGET calibrated on the approved Eclipse cast (see STAR_BUDGET);
 *   - abilities only use effects the engine already resolves (no per-card code);
 *   - names/rarities/stars come from the RIFTBORN package; Desvio stars are missing in the package → proposed;
 *   - lore is NOT proposed (stays "pendente").
 * Every change → new ruleset id + changelog line. Measured by `npm run sim` (BALANCEAMENTO.md).
 */

/** Stat budget per (rarity, stars): base power/damage, max abilities used by the proposal. Edit here to rebalance. */
export const STAR_BUDGET: Record<string, { power: number; damage: number }> = {
  'mitico:5': { power: 9, damage: 6 },
  'lendario:5': { power: 8, damage: 5 },
  'epico:4': { power: 7, damage: 5 },
  'raro:3': { power: 7, damage: 3 },
  'incomum:3': { power: 6, damage: 4 },
  'incomum:2': { power: 6, damage: 2 },
  'comum:2': { power: 5, damage: 3 },
};
/** Archetype lean applied on top of the budget (keeps the same total). */
export const LEAN = { power: { power: 1, damage: -1 }, damage: { power: -1, damage: 1 }, even: { power: 0, damage: 0 } } as const;

const A = (a: Omit<AbilityDef, 'provisional'>): AbilityDef => ({ ...a, provisional: true });
const atk = (id: string, name: string, n: number) => A({ id, name, text: `Ataque +${n}.`, trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: n, target: 'self' }], priority: 40 });
const pow = (id: string, name: string, n: number) => A({ id, name, text: `Poder +${n}.`, trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: n, target: 'self' }], priority: 30 });
const dmg = (id: string, name: string, n: number) => A({ id, name, text: `Dano +${n}.`, trigger: 'reveal', conditions: [], effects: [{ e: 'damage', amount: n, target: 'self' }], priority: 40 });
const armor = (id: string, name: string, n: number) => A({ id, name, text: `Dano recebido -${n} (mínimo 1).`, trigger: 'reveal', conditions: [], effects: [{ e: 'damageTaken', amount: -n, min: 1 }], priority: 40 });
const oppPow = (id: string, name: string, n: number) => A({ id, name, text: `Poder do adversário -${n} (mínimo 3).`, trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -n, target: 'opp', min: 3 }], priority: 30 });
const oppAtk = (id: string, name: string, n: number, min: number) => A({ id, name, text: `Ataque adversário -${n} (mínimo ${min}).`, trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -n, target: 'opp', min }], priority: 40 });
const protect = (id: string, name: string, what: 'power' | 'attack' | 'damage' | 'ability' | 'bonus', label: string) => A({ id, name, text: `Proteção: ${label} não pode ser reduzido(a)/bloqueado(a).`, trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what }], priority: 10 });
const blockAb = (id: string, name: string) => A({ id, name, text: 'Bloqueia as habilidades da carta adversária nesta rodada.', trigger: 'reveal', conditions: [], effects: [{ e: 'blockAbility' }], priority: 5 });
const blockBo = (id: string, name: string) => A({ id, name, text: 'Bloqueia o bônus de origem adversário nesta rodada.', trigger: 'reveal', conditions: [], effects: [{ e: 'blockBonus' }], priority: 5 });
const winHeal = (id: string, name: string, n: number) => A({ id, name, text: `Ao vencer: recupera ${n} de vida.`, trigger: 'win', conditions: [], effects: [{ e: 'heal', amount: n }], priority: 50 });
const winEnergy = (id: string, name: string) => A({ id, name, text: 'Ao vencer: recupera 1 de energia.', trigger: 'win', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }], priority: 50 });
const loseEnergy = (id: string, name: string) => A({ id, name, text: 'Ao perder: recupera 1 de energia.', trigger: 'lose', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }], priority: 50 });
const winDrain = (id: string, name: string, n: number) => A({ id, name, text: `Ao vencer: o adversário perde ${n} de energia (respeitando a reserva mínima).`, trigger: 'win', conditions: [], effects: [{ e: 'drainEnergy', amount: n }], priority: 50 });
const poison = (id: string, name: string) => A({ id, name, text: 'Ao vencer: Veneno 1 — o adversário perde 1 de vida ao fim de cada rodada restante (mínimo 2). Não acumula.', trigger: 'win', conditions: [], effects: [{ e: 'poison', amount: 1, min: 2, stack: false }], priority: 50 });
const behindDmg = (id: string, name: string, n: number) => A({ id, name, text: `Com menos vida que o adversário: Dano +${n}.`, trigger: 'reveal', conditions: [{ k: 'lifeCmp', op: 'lt' }], effects: [{ e: 'damage', amount: n, target: 'self' }], priority: 40 });
const behindPow = (id: string, name: string, n: number) => A({ id, name, text: `Com menos vida que o adversário: Poder +${n}.`, trigger: 'reveal', conditions: [{ k: 'lifeCmp', op: 'lt' }], effects: [{ e: 'power', amount: n, target: 'self' }], priority: 30 });
const revenge = (id: string, name: string, n: number) => A({ id, name, text: `Se perdeu a rodada anterior: Dano +${n}.`, trigger: 'reveal', conditions: [{ k: 'prevRound', result: 'lose' }], effects: [{ e: 'damage', amount: n, target: 'self' }], priority: 40 });
const opener = (id: string, name: string, n: number) => A({ id, name, text: `Na primeira rodada: Ataque +${n}.`, trigger: 'reveal', conditions: [{ k: 'firstRound' }], effects: [{ e: 'attack', amount: n, target: 'self' }], priority: 40 });
const closer = (id: string, name: string, n: number) => A({ id, name, text: `Na última rodada: Ataque +${n}.`, trigger: 'reveal', conditions: [{ k: 'lastRound' }], effects: [{ e: 'attack', amount: n, target: 'self' }], priority: 40 });
const allIn = (id: string, name: string, k: number, n: number) => A({ id, name, text: `Investindo ${k}+ de energia: Ataque +${n}.`, trigger: 'reveal', conditions: [{ k: 'investedGte', n: k }], effects: [{ e: 'attack', amount: n, target: 'self' }], priority: 40 });
const finisher = (id: string, name: string, n: number) => A({ id, name, text: `Se a vida do adversário for 7 ou menos: Dano +${n}.`, trigger: 'reveal', conditions: [{ k: 'oppLifeLte', n: 7 }], effects: [{ e: 'damage', amount: n, target: 'self' }], priority: 40 });
const pack = (id: string, name: string, origin: OriginId, n: number) => A({ id, name, text: `Com o bônus de origem ativo: Ataque +${n}.`, trigger: 'reveal', conditions: [{ k: 'originActive', origin }], effects: [{ e: 'attack', amount: n, target: 'self' }], priority: 40 });

/** Provisional ability catalogue (ids prefixed by origin to stay unique and permanent). */
export const V4_ABILITIES: Record<string, AbilityDef> = Object.fromEntries([
  // Vértice — máfia e noir
  winDrain('vx-oferta', 'Oferta que Não se Recusa', 2), behindDmg('vx-cobranca', 'Cobrança Atrasada', 2), protect('vx-imunidade', 'Imunidade', 'ability', 'habilidades'),
  blockAb('vx-silencio', 'Lei do Silêncio'), allIn('vx-aposta', 'Aposta Alta', 4, 8), winEnergy('vx-lucro', 'Lucro Limpo'), atk('vx-gatilho', 'Gatilho Rápido', 4),
  // Ferrum — ciência e indústria
  atk('fx-nucleo', 'Núcleo Sobrecarregado', 6), armor('fx-blindagem', 'Blindagem', 2), loseEnergy('fx-reinicio', 'Protocolo de Reinício'),
  pow('fx-calibragem', 'Calibragem', 2), winEnergy('fx-reciclagem', 'Reciclagem'), allIn('fx-turbina', 'Turbina', 3, 6), dmg('fx-curto', 'Curto-circuito', 1),
  // Coroa Partida — reinos medievais
  pow('cx-coroa', 'Coroa sem Trono', 2), blockBo('cx-decreto', 'Decreto Real'), protect('cx-vontade', 'Vontade do Rei', 'power', 'o poder'),
  armor('cx-escudo', 'Muralha de Escudos', 2), revenge('cx-honra', 'Honra Ferida', 2), protect('cx-juramento', 'Juramento de Ferro', 'damage', 'o dano'), opener('cx-carga', 'Carga de Cavalaria', 8),
  // Instinto — feras
  dmg('ix-pisada', 'Pisada Ancestral', 2), armor('ix-couraca', 'Couraça Antiga', 2), pack('ix-manada', 'Manada', 'instinto', 6),
  behindPow('ix-furia', 'Instinto Feroz', 3), poison('ix-presa', 'Presa Venenosa'), winHeal('ix-faro', 'Faro de Sobrevivência', 2), atk('ix-bote', 'Bote', 4),
  // Véu — horror sobrenatural
  blockAb('wx-veu-negro', 'Véu Negro'), finisher('wx-ultimo-eclipse', 'Último Eclipse', 2), protect('wx-sombra', 'Sombra Eterna', 'attack', 'o ataque'),
  oppPow('wx-espelho', 'Reflexo Distorcido', 2), oppAtk('wx-assombro', 'Assombro', 6, 0), poison('wx-maldicao', 'Maldição Lenta'), loseEnergy('wx-retorno', 'Sempre Volta'),
  // Desvio — reino das ruas
  closer('dx-ultimo-vagao', 'Último Vagão', 10), winEnergy('dx-trilho', 'Trilho Livre'), blockBo('dx-malandragem', 'Malandragem'),
  opener('dx-emboscada', 'Emboscada no Beco', 8), revenge('dx-troco', 'Dar o Troco', 2), atk('dx-faisca', 'Faísca', 4), winDrain('dx-batedor', 'Batedor de Carteira', 1),
].map((a) => [a.id, a]));

/** Provisional origin bonuses (≥2 distinct characters of the origin among the 4 drawn). Reuse tested effect shapes. */
const OB = (origin: OriginId, name: string, ab: Omit<AbilityDef, 'id' | 'name' | 'priority'>): OriginBonusDef =>
  ({ origin, name, provisional: true, ability: { id: `bonus-${origin}`, name, priority: 20, provisional: true, ...ab } });
export const V4_ORIGIN_BONUSES: Partial<Record<OriginId, OriginBonusDef>> = {
  vertice: OB('vertice', 'Lei da Família', { text: 'Cartas do Vértice: Dano +1.', trigger: 'reveal', conditions: [], effects: [{ e: 'damage', amount: 1, target: 'self' }] }),
  ferrum: OB('ferrum', 'Linha de Montagem', { text: 'Cartas do Ferrum: ao vencer, recupera 1 de energia.', trigger: 'win', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }] }),
  'coroa-partida': OB('coroa-partida', 'Disciplina da Coroa', { text: 'Cartas da Coroa Partida: Poder +1.', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 1, target: 'self' }] }),
  instinto: OB('instinto', 'Couro Grosso', { text: 'Cartas do Instinto: Dano recebido -1 (mínimo 1).', trigger: 'reveal', conditions: [], effects: [{ e: 'damageTaken', amount: -1, min: 1 }] }),
  veu: OB('veu', 'Presságio', { text: 'Cartas do Véu: Ataque adversário -6 (mínimo 0).', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -6, target: 'opp', min: 0 }] }),
  desvio: OB('desvio', 'Atalho', { text: 'Cartas do Desvio: Ataque +8.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 8, target: 'self' }] }),
};

type Lean = keyof typeof LEAN;
/** [id, name, origin, rarity, stars, lean, abilities] — names/rarity/stars from the package (Desvio stars proposed). */
type Row = [string, string, OriginId, RarityId, number, Lean, string[]];
const ROWS: Row[] = [
  ['don-marfim', 'Dom Marfim', 'vertice', 'mitico', 5, 'even', ['vx-oferta', 'vx-cobranca', 'vx-imunidade']],
  ['madame-vespera', 'Madame Véspera', 'vertice', 'lendario', 5, 'damage', ['vx-silencio', 'vx-lucro']],
  ['salvatore-zero', 'Salvatore Zero', 'vertice', 'epico', 4, 'power', ['vx-aposta', 'vx-cobranca']],
  ['mimi-navalha', 'Mimi Navalha', 'vertice', 'epico', 4, 'damage', ['vx-gatilho']],
  ['padre-cobre', 'Padre Cobre', 'vertice', 'raro', 3, 'even', ['vx-lucro']],
  ['nico-dados', 'Nico Dados', 'vertice', 'raro', 3, 'even', ['vx-aposta']],
  ['o-contador', 'O Contador', 'vertice', 'incomum', 2, 'even', ['vx-lucro']],
  ['bolota', 'Bolota', 'vertice', 'comum', 2, 'even', ['vx-gatilho']],
  ['rosa-fumaca', 'Rosa Fumaça', 'vertice', 'incomum', 3, 'even', ['vx-silencio']],
  ['senhor-troco', 'Senhor Troco', 'vertice', 'comum', 2, 'even', ['vx-cobranca']],

  ['omega-13', 'Ômega-13', 'ferrum', 'mitico', 5, 'even', ['fx-nucleo', 'fx-blindagem', 'fx-reinicio']],
  ['iris-volt', 'Dra. Íris Volt', 'ferrum', 'lendario', 5, 'power', ['fx-calibragem', 'fx-reciclagem']],
  ['atlas-de-sucata', 'Atlas de Sucata', 'ferrum', 'epico', 4, 'damage', ['fx-blindagem', 'fx-curto']],
  ['pixel', 'Pixel', 'ferrum', 'epico', 4, 'power', ['fx-turbina']],
  ['capita-ampere', 'Capitã Ampere', 'ferrum', 'raro', 3, 'even', ['fx-turbina']],
  ['dr-parafuso', 'Dr. Parafuso', 'ferrum', 'raro', 3, 'even', ['fx-reciclagem']],
  ['bateria', 'Bateria', 'ferrum', 'incomum', 2, 'even', ['fx-reinicio']],
  ['tostex', 'Tostex', 'ferrum', 'comum', 2, 'even', ['fx-curto']],
  ['n-404', 'N-404', 'ferrum', 'incomum', 3, 'even', ['fx-blindagem']],
  ['estagiario-7', 'Estagiário 7', 'ferrum', 'comum', 2, 'power', ['fx-reinicio']],

  ['aurel', 'Aurel, Rei Sem Trono', 'coroa-partida', 'mitico', 5, 'even', ['cx-coroa', 'cx-decreto', 'cx-vontade']],
  ['seraphina-de-ferro', 'Seraphina de Ferro', 'coroa-partida', 'lendario', 5, 'even', ['cx-escudo', 'cx-juramento']],
  ['gaspard-carrasco', 'Gaspard Carrasco', 'coroa-partida', 'epico', 4, 'damage', ['cx-honra', 'cx-juramento']],
  ['lotus-carmesim', 'Lótus Carmesim', 'coroa-partida', 'epico', 4, 'power', ['cx-carga']],
  ['sir-pato', 'Sir Pato', 'coroa-partida', 'raro', 3, 'even', ['cx-escudo']],
  ['valeria-da-ponte', 'Valéria da Ponte', 'coroa-partida', 'raro', 3, 'even', ['cx-carga']],
  ['bardo-mudo', 'Bardo Mudo', 'coroa-partida', 'incomum', 2, 'even', ['cx-decreto']],
  ['escudeiro-bento', 'Escudeiro Bento', 'coroa-partida', 'comum', 2, 'even', ['cx-honra']],
  ['duquesa-cinza', 'Duquesa Cinza', 'coroa-partida', 'incomum', 3, 'even', ['cx-vontade']],
  ['aldo-da-guarda', 'Aldo da Guarda', 'coroa-partida', 'comum', 2, 'even', ['cx-escudo']],

  ['mamut-ancestral', 'Mamut Ancestral', 'instinto', 'mitico', 5, 'damage', ['ix-pisada', 'ix-couraca', 'ix-manada']],
  ['akira-presa-branca', 'Akira Presa Branca', 'instinto', 'lendario', 5, 'power', ['ix-bote', 'ix-presa']],
  ['capitao-croco', 'Capitão Croco', 'instinto', 'epico', 4, 'damage', ['ix-couraca', 'ix-faro']],
  ['naja-rubra', 'Naja Rubra', 'instinto', 'epico', 4, 'power', ['ix-presa']],
  ['rufus-punho-de-pedra', 'Rufus Punho de Pedra', 'instinto', 'raro', 3, 'even', ['ix-furia']],
  ['javali-jones', 'Javali Jones', 'instinto', 'raro', 3, 'even', ['ix-manada']],
  ['sapo-sensei', 'Sapo Sensei', 'instinto', 'incomum', 2, 'even', ['ix-faro']],
  ['galo-nervoso', 'Galo Nervoso', 'instinto', 'comum', 2, 'even', ['ix-furia']],
  ['luma-das-flores', 'Luma das Flores', 'instinto', 'incomum', 3, 'even', ['ix-faro']],
  ['pingo', 'Pingo', 'instinto', 'comum', 2, 'even', ['ix-bote']],

  ['nox', 'Nox, Último Eclipse', 'veu', 'mitico', 5, 'even', ['wx-veu-negro', 'wx-ultimo-eclipse', 'wx-sombra']],
  ['morgana-dos-espelhos', 'Morgana dos Espelhos', 'veu', 'lendario', 5, 'even', ['wx-espelho', 'wx-retorno']],
  ['homem-da-meia-noite', 'O Homem da Meia-Noite', 'veu', 'epico', 4, 'damage', ['wx-maldicao', 'wx-ultimo-eclipse']],
  ['incubo-de-vidro', 'Íncubo de Vidro', 'veu', 'epico', 4, 'power', ['wx-assombro']],
  ['dona-calavera', 'Dona Calavera', 'veu', 'raro', 3, 'even', ['wx-maldicao']],
  ['oswin-ceifador', 'Oswin Ceifador', 'veu', 'raro', 3, 'even', ['wx-espelho']],
  ['sombra-9', 'Sombra nº 9', 'veu', 'incomum', 2, 'even', ['wx-retorno']],
  ['fantasminha-bento', 'Fantasminha Bento', 'veu', 'comum', 2, 'even', ['wx-retorno']],
  ['cartomante-cega', 'A Cartomante Cega', 'veu', 'incomum', 3, 'even', ['wx-veu-negro']],
  ['o-gato-que-volta', 'O Gato que Volta', 'veu', 'comum', 2, 'even', ['wx-assombro']],

  ['zeca-do-trem', 'Zeca do Trem', 'desvio', 'mitico', 5, 'even', ['dx-ultimo-vagao', 'dx-trilho', 'dx-malandragem']],
  ['beco', 'Beco', 'desvio', 'lendario', 5, 'power', ['dx-emboscada', 'dx-batedor']],
  ['dona-gilda', 'Dona Gilda', 'desvio', 'epico', 4, 'damage', ['dx-troco', 'dx-trilho']],
  ['doutor-gambito', 'Doutor Gambito', 'desvio', 'epico', 4, 'power', ['dx-malandragem']],
  ['nina-faisca', 'Nina Faísca', 'desvio', 'raro', 3, 'even', ['dx-faisca']],
  ['mano-touro', 'Mano Touro', 'desvio', 'raro', 3, 'even', ['dx-troco']],
  ['rato-branco', 'Rato Branco', 'desvio', 'incomum', 2, 'even', ['dx-batedor']],
  ['carioca', 'Carioca', 'desvio', 'incomum', 2, 'even', ['dx-faisca']],
  ['velha-da-linha', 'Velha da Linha', 'desvio', 'comum', 2, 'even', ['dx-troco']],
  ['pipa', 'Pipa', 'desvio', 'comum', 2, 'power', ['dx-emboscada']],
];

/** Tuning 1 (sim r0.4.0-exp seed 2027): power below this floor made 2★ cards unplayable (Senhor Troco 5.7% rounds). */
export const MIN_POWER = 5;
export function budgetFor(rarity: RarityId, stars: number, lean: Lean): { power: number; damage: number } {
  const b = STAR_BUDGET[`${rarity}:${stars}`];
  if (!b) throw new Error(`sem orçamento para ${rarity}:${stars}`);
  if (b.power + LEAN[lean].power < MIN_POWER) throw new Error(`${rarity}:${stars}/${lean}: poder abaixo do piso ${MIN_POWER}`);
  return { power: b.power + LEAN[lean].power, damage: Math.max(1, b.damage + LEAN[lean].damage) };
}

export const V4_CHARACTERS: CharacterCombatDef[] = ROWS.map(([id, name, origin, rarity, stars, lean, abilities]) =>
  ({ id, name, origin, rarity, stars, ...budgetFor(rarity, stars, lean), abilities, status: 'oficial', provisional: true }));
