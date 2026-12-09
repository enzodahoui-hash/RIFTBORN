import type { AbilityDef, CharacterCombatDef, OriginBonusDef, Ruleset, SynergyDef, OriginId } from './types.ts';
import { V4_ABILITIES, V4_CHARACTERS, V4_ORIGIN_BONUSES } from './content-v4.ts';

/**
 * COMBAT CONTENT — data only (no code paths per card).
 * STATUS: EXPERIMENTAL. Stats, abilities, origin bonuses and synergies are hypotheses for simulation,
 * NOT approved balance. Origin bonus NUMBERS are explicitly pending approval (brief §7).
 * Any change → new ruleset id + changelog line (brief §20). Matches keep the ruleset they started with.
 */

const A = (a: AbilityDef) => a;

export const ABILITIES: Record<string, AbilityDef> = {
  // Sindicato
  'oferta-irrecusavel': A({ id: 'oferta-irrecusavel', name: 'Oferta Irrecusável', text: 'Ao vencer: o adversário perde 2 de energia (respeitando a reserva mínima).', trigger: 'win', conditions: [], effects: [{ e: 'drainEnergy', amount: 2 }], priority: 50 }),
  'cobranca': A({ id: 'cobranca', name: 'Cobrança', text: 'Com menos vida que o adversário: Dano +2.', trigger: 'reveal', conditions: [{ k: 'lifeCmp', op: 'lt' }], effects: [{ e: 'damage', amount: 2, target: 'self' }], priority: 40 }),
  'contrato-de-seda': A({ id: 'contrato-de-seda', name: 'Contrato de Seda', text: 'Poder do adversário -2 (mínimo 1).', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -2, target: 'opp', min: 1 }], priority: 30 }),
  // Império
  'juramento-quebrado': A({ id: 'juramento-quebrado', name: 'Juramento Quebrado', text: 'Se perdeu a rodada anterior: Ataque +20.', trigger: 'reveal', conditions: [{ k: 'prevRound', result: 'lose' }], effects: [{ e: 'attack', amount: 20, target: 'self' }], priority: 40 }),
  'coroa-sem-reino': A({ id: 'coroa-sem-reino', name: 'Coroa Sem Reino', text: 'Proteção: Poder não pode ser reduzido.', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'power' }], priority: 10 }),
  'corte-contado': A({ id: 'corte-contado', name: 'Corte Contado', text: 'Investindo 3 ou mais de energia: Poder +2.', trigger: 'reveal', conditions: [{ k: 'investedGte', n: 3 }], effects: [{ e: 'power', amount: 2, target: 'self' }], priority: 30 }),
  // Submundo
  'passo-sem-rastro': A({ id: 'passo-sem-rastro', name: 'Passo Sem Rastro', text: 'Bloqueia as habilidades da carta adversária nesta rodada.', trigger: 'reveal', conditions: [], effects: [{ e: 'blockAbility' }], priority: 5 }),
  'lamina-final': A({ id: 'lamina-final', name: 'Lâmina Final', text: 'Última rodada: Dano +2.', trigger: 'reveal', conditions: [{ k: 'lastRound' }], effects: [{ e: 'damage', amount: 2, target: 'self' }], priority: 40 }),
  'troco-errado': A({ id: 'troco-errado', name: 'Troco Errado', text: 'Ao perder: o adversário perde 1 de energia (respeitando a reserva mínima).', trigger: 'lose', conditions: [], effects: [{ e: 'drainEnergy', amount: 1 }], priority: 50 }),
  // Projeto Zero
  'falha-produtiva': A({ id: 'falha-produtiva', name: 'Falha Produtiva', text: '50% de chance: Ataque +15.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 15, target: 'self' }], chance: 0.5, priority: 40 }),
  'gambiarra': A({ id: 'gambiarra', name: 'Gambiarra', text: 'Ao perder: recupera 1 de energia.', trigger: 'lose', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }], priority: 50 }),
  'varredura-total': A({ id: 'varredura-total', name: 'Varredura Total', text: 'Bloqueia o bônus de origem adversário nesta rodada.', trigger: 'reveal', conditions: [], effects: [{ e: 'blockBonus' }], priority: 5 }),
  // Selvagens
  'muralha-viva': A({ id: 'muralha-viva', name: 'Muralha Viva', text: 'Dano recebido -2 (mínimo 1).', trigger: 'reveal', conditions: [], effects: [{ e: 'damageTaken', amount: -2, min: 1 }], priority: 40 }),
  'canto-de-guerra': A({ id: 'canto-de-guerra', name: 'Canto de Guerra', text: 'Com menos vida que o adversário: Poder +3.', trigger: 'reveal', conditions: [{ k: 'lifeCmp', op: 'lt' }], effects: [{ e: 'power', amount: 3, target: 'self' }], priority: 30 }),
  // Abismo
  'mare-ancestral': A({ id: 'mare-ancestral', name: 'Maré Ancestral', text: 'Ao vencer: Veneno 1 — o adversário perde 1 de vida ao fim de cada rodada seguinte (mínimo 3).', trigger: 'win', conditions: [], effects: [{ e: 'poison', amount: 1, min: 3 }], priority: 50 }),
  'agua-que-lembra': A({ id: 'agua-que-lembra', name: 'Água que Lembra', text: 'Ao perder: Regeneração 1 por 2 rodadas.', trigger: 'lose', conditions: [], effects: [{ e: 'regen', amount: 1, rounds: 2 }], priority: 50 }),
  'hora-entre-luzes': A({ id: 'hora-entre-luzes', name: 'Hora Entre Luzes', text: 'Última rodada: Ataque +25.', trigger: 'reveal', conditions: [{ k: 'lastRound' }], effects: [{ e: 'attack', amount: 25, target: 'self' }], priority: 40 }),
  'crepusculo': A({ id: 'crepusculo', name: 'Crepúsculo', text: 'Proteção: habilidades não podem ser bloqueadas.', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'ability' }], priority: 1, blockable: false }),
  'luz-emprestada': A({ id: 'luz-emprestada', name: 'Luz Emprestada', text: 'Ao vencer: recupera 2 de vida.', trigger: 'win', conditions: [], effects: [{ e: 'heal', amount: 2 }], priority: 50 }),
};

/** Origin bonuses — active with ≥2 distinct characters of the origin in the drawn hand. NUMBERS PENDING APPROVAL. */
const OB = (origin: OriginId, name: string, ab: Omit<AbilityDef, 'id' | 'name' | 'priority'> & { priority?: number }): OriginBonusDef =>
  ({ origin, name, provisional: true, ability: { id: `bonus-${origin}`, name, priority: 20, ...ab } });
export const ORIGIN_BONUSES: Partial<Record<OriginId, OriginBonusDef>> = {
  sindicato: OB('sindicato', 'Juros', { text: 'Cartas do Sindicato: Dano +1.', trigger: 'reveal', conditions: [], effects: [{ e: 'damage', amount: 1, target: 'self' }] }),
  imperio: OB('imperio', 'Disciplina', { text: 'Cartas do Império: Poder +1.', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 1, target: 'self' }] }),
  submundo: OB('submundo', 'Emboscada', { text: 'Cartas do Submundo: Ataque +8.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 8, target: 'self' }] }),
  'projeto-zero': OB('projeto-zero', 'Reciclagem', { text: 'Cartas do Projeto Zero: ao vencer, recupera 1 de energia.', trigger: 'win', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }] }),
  selvagens: OB('selvagens', 'Couro Grosso', { text: 'Cartas dos Selvagens: Dano recebido -1 (mínimo 1).', trigger: 'reveal', conditions: [], effects: [{ e: 'damageTaken', amount: -1, min: 1 }] }),
  abismo: OB('abismo', 'Maré Baixa', { text: 'Cartas do Abismo: Ataque adversário -6 (mínimo 0).', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -6, target: 'opp', min: 0 }] }),
};

/** Character synergies (narrative pairs). Architecture supports deck / hand / used / round scopes. */
export const SYNERGIES: SynergyDef[] = [
  { id: 'velhos-socios', name: 'Velhos Sócios', kind: 'aliados', characters: ['don-capone', 'madame-rouge'], scope: 'hand', appliesTo: ['don-capone', 'madame-rouge'], provisional: true,
    text: 'Don Capone e Madame Rouge na mesma mão: ambos ganham Ataque +6.',
    ability: { id: 'syn-velhos-socios', name: 'Velhos Sócios', text: 'Ataque +6.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 6, target: 'self' }], priority: 25 } },
  { id: 'lamina-e-coroa', name: 'Lâmina e Coroa', kind: 'lider', characters: ['o-exilado', 'kenshi'], scope: 'hand', appliesTo: ['kenshi'], provisional: true,
    text: 'Kenshi lutando com O Exilado na mão: Poder +1 (lealdade ao herdeiro).',
    ability: { id: 'syn-lamina-e-coroa', name: 'Lâmina e Coroa', text: 'Poder +1.', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 1, target: 'self' }], priority: 25 } },
  { id: 'criador-e-criacao', name: 'Criador e Criação', kind: 'criador', characters: ['dr-glitch', 'mk-09'], scope: 'used', appliesTo: ['mk-09'], provisional: true,
    text: 'MK-09 depois que Dr. Glitch já lutou nesta partida: Dano +1.',
    ability: { id: 'syn-criador-e-criacao', name: 'Criador e Criação', text: 'Dano +1.', trigger: 'reveal', conditions: [{ k: 'allyUsed', characterId: 'dr-glitch' }], effects: [{ e: 'damage', amount: 1, target: 'self' }], priority: 25 } },
  { id: 'rivais-do-cais', name: 'Rivais do Cais', kind: 'rivais', characters: ['nyx'], scope: 'round', appliesTo: ['nyx'], provisional: true,
    text: 'Nyx contra Mão Leve (rivais históricos): Ataque +10.',
    ability: { id: 'syn-rivais-do-cais', name: 'Rivais do Cais', text: 'Ataque +10 contra Mão Leve.', trigger: 'reveal', conditions: [{ k: 'opponentIs', characterId: 'mao-leve' }], effects: [{ e: 'attack', amount: 10, target: 'self' }], priority: 25 } },
];

const C = (c: CharacterCombatDef) => c;
/** Competitive stats. Star cost reflects the WHOLE competitive potential (stats + abilities). */
export const CHARACTERS_V: CharacterCombatDef[] = [
  C({ id: 'don-capone', name: 'Don Capone', origin: 'sindicato', rarity: 'lendario', stars: 4, power: 7, damage: 5, abilities: ['oferta-irrecusavel', 'cobranca'] }),
  C({ id: 'madame-rouge', name: 'Madame Rouge', origin: 'sindicato', rarity: 'epico', stars: 3, power: 5, damage: 5, abilities: ['contrato-de-seda'] }),
  C({ id: 'o-exilado', name: 'O Exilado', origin: 'imperio', rarity: 'mitico', stars: 5, power: 8, damage: 7, abilities: ['juramento-quebrado', 'coroa-sem-reino'] }),
  C({ id: 'kenshi', name: 'Kenshi', origin: 'imperio', rarity: 'raro', stars: 3, power: 6, damage: 5, abilities: ['corte-contado'] }),
  C({ id: 'nyx', name: 'Nyx', origin: 'submundo', rarity: 'lendario', stars: 4, power: 6, damage: 6, abilities: ['passo-sem-rastro', 'lamina-final'] }),
  C({ id: 'mao-leve', name: 'Mão Leve', origin: 'submundo', rarity: 'comum', stars: 2, power: 4, damage: 3, abilities: ['troco-errado'] }),
  C({ id: 'dr-glitch', name: 'Dr. Glitch', origin: 'projeto-zero', rarity: 'raro', stars: 3, power: 4, damage: 6, abilities: ['falha-produtiva', 'gambiarra'] }),
  C({ id: 'mk-09', name: 'MK-09', origin: 'projeto-zero', rarity: 'incomum', stars: 2, power: 5, damage: 4, abilities: ['varredura-total'] }),
  C({ id: 'brutus', name: 'Brutus', origin: 'selvagens', rarity: 'incomum', stars: 2, power: 6, damage: 3, abilities: ['muralha-viva'] }),
  C({ id: 'frangolino', name: 'Frangolino', origin: 'selvagens', rarity: 'comum', stars: 2, power: 3, damage: 5, abilities: ['canto-de-guerra'] }),
  C({ id: 'mordek', name: 'Mordek', origin: 'abismo', rarity: 'epico', stars: 4, power: 6, damage: 6, abilities: ['mare-ancestral', 'agua-que-lembra'] }),
  C({ id: 'vespera', name: 'Vespera', origin: 'abismo', rarity: 'mitico', stars: 5, power: 7, damage: 8, abilities: ['hora-entre-luzes', 'crepusculo', 'luz-emprestada'] }),
];

/** ARCHIVED ruleset (prototype cast only). Kept for replays, old tests and audit — never deleted. */
export const RULESET_R020: Ruleset = deepFreeze({
  id: 'r0.2.0-exp',
  date: '2026-12-08',
  characters: Object.fromEntries(CHARACTERS_V.map(c => [c.id, c])),
  abilities: ABILITIES,
  origins: ORIGIN_BONUSES,
  synergies: SYNERGIES,
  changelog: [
    'r0.2.0-exp (2026-12-08): primeira tabela competitiva experimental do motor (Etapa 02). Não aprovada.',
  ],
});

/* =========================================================== RIFTBORN — Ordem do Eclipse (r0.3.0-exp)
 * Stars/Power/Damage/Rarity and ability effects: approved by the user (autorização de continuidade §4–§5).
 * Exact numeric parameters remain EXPERIMENTAL (configurable here, measured in the Battle Lab / sim).
 * Lore/biographies are NOT defined by the package — the client shows "biografia pendente".
 */
export const ECLIPSE_ABILITIES: Record<string, AbilityDef> = {
  'nona-sombra': A({ id: 'nona-sombra', name: 'Nona Sombra', text: 'Ataque +6.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 6, target: 'self' }], priority: 40 }),
  'sentenca-do-eclipse': A({ id: 'sentenca-do-eclipse', name: 'Sentença do Eclipse', text: 'Se a vida do adversário for 7 ou menos: Dano +1.', trigger: 'reveal', conditions: [{ k: 'oppLifeLte', n: 7 }], effects: [{ e: 'damage', amount: 1, target: 'self' }], priority: 40 }),
  'vontade-inquebravel': A({ id: 'vontade-inquebravel', name: 'Vontade Inquebrável', text: 'Proteção: Poder não pode ser reduzido.', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'power' }], priority: 10 }),
  'lamina-lunar': A({ id: 'lamina-lunar', name: 'Lâmina Lunar', text: 'Poder +2.', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: 2, target: 'self' }], priority: 30 }),
  'corte-silencioso': A({ id: 'corte-silencioso', name: 'Corte Silencioso', text: 'Bloqueia as habilidades da carta adversária nesta rodada.', trigger: 'reveal', conditions: [], effects: [{ e: 'blockAbility' }], priority: 5 }),
  'juramento': A({ id: 'juramento', name: 'Juramento', text: 'Proteção: Dano não pode ser reduzido.', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'damage' }], priority: 10 }),
  'contra-ataque': A({ id: 'contra-ataque', name: 'Contra-ataque', text: 'Se perdeu a rodada anterior: Dano +2.', trigger: 'reveal', conditions: [{ k: 'prevRound', result: 'lose' }], effects: [{ e: 'damage', amount: 2, target: 'self' }], priority: 40 }),
  'disciplina-ancestral': A({ id: 'disciplina-ancestral', name: 'Disciplina Ancestral', text: 'Ao vencer: recupera 1 de energia.', trigger: 'win', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }], priority: 50 }),
  'sabedoria': A({ id: 'sabedoria', name: 'Sabedoria', text: 'Proteção: o bônus de origem não pode ser bloqueado.', trigger: 'reveal', conditions: [], effects: [{ e: 'protect', what: 'bonus' }], priority: 10 }),
  'furia-acorrentada': A({ id: 'furia-acorrentada', name: 'Fúria Acorrentada', text: 'Dano +2.', trigger: 'reveal', conditions: [], effects: [{ e: 'damage', amount: 2, target: 'self' }], priority: 40 }),
  'resistencia-demoniaca': A({ id: 'resistencia-demoniaca', name: 'Resistência Demoníaca', text: 'Dano recebido -2 (mínimo 1).', trigger: 'reveal', conditions: [], effects: [{ e: 'damageTaken', amount: -2, min: 1 }], priority: 40 }),
  'flor-venenosa': A({ id: 'flor-venenosa', name: 'Flor Venenosa', text: 'Ao vencer: Veneno 1 — o adversário perde 1 de vida ao fim de cada rodada restante (mínimo 2). Não acumula.', trigger: 'win', conditions: [], effects: [{ e: 'poison', amount: 1, min: 2, stack: false }], priority: 50 }),
  'nevoa-silenciosa': A({ id: 'nevoa-silenciosa', name: 'Névoa Silenciosa', text: 'Poder do adversário -2 (mínimo 3).', trigger: 'reveal', conditions: [], effects: [{ e: 'power', amount: -2, target: 'opp', min: 3 }], priority: 30 }),
  'cortavento': A({ id: 'cortavento', name: 'Cortavento', text: 'Ataque +5.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 5, target: 'self' }], priority: 40 }),
  'mensageiro': A({ id: 'mensageiro', name: 'Mensageiro', text: 'Ao perder: recupera 1 de energia.', trigger: 'lose', conditions: [], effects: [{ e: 'gainEnergy', amount: 1 }], priority: 50 }),
  'sorte-de-principiante': A({ id: 'sorte-de-principiante', name: 'Sorte de Principiante', text: 'Ataque +3.', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: 3, target: 'self' }], priority: 40 }),
};

/** Ordem do Eclipse: ≥2 distinct Eclipse characters among the 4 drawn ⇒ active for the match; applies to Eclipse cards only. */
export const ECLIPSE_BONUS: OriginBonusDef = OB('ordem-do-eclipse', 'Bônus da Ordem do Eclipse',
  { text: 'Cartas da Ordem do Eclipse: Ataque adversário -8 (mínimo 5).', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -8, target: 'opp', min: 5 }] });

const E = (c: Omit<CharacterCombatDef, 'origin' | 'status'>): CharacterCombatDef => ({ ...c, origin: 'ordem-do-eclipse', status: 'oficial' });
export const ECLIPSE_CHARACTERS: CharacterCombatDef[] = [
  E({ id: 'zed', name: 'Zed', rarity: 'mitico', stars: 5, power: 9, damage: 6, abilities: ['nona-sombra', 'sentenca-do-eclipse', 'vontade-inquebravel'] }),
  E({ id: 'kaori', name: 'Kaori', rarity: 'lendario', stars: 5, power: 8, damage: 5, abilities: ['lamina-lunar', 'corte-silencioso'] }),
  E({ id: 'renji', name: 'Renji', rarity: 'lendario', stars: 5, power: 8, damage: 6, abilities: ['juramento', 'contra-ataque'] }),
  E({ id: 'mestre-shigure', name: 'Mestre Shigure', rarity: 'lendario', stars: 5, power: 8, damage: 4, abilities: ['disciplina-ancestral', 'sabedoria'] }),
  E({ id: 'oniro', name: 'Oniro', rarity: 'epico', stars: 4, power: 7, damage: 7, abilities: ['furia-acorrentada', 'resistencia-demoniaca'] }),
  E({ id: 'kuro-hana', name: 'Kuro Hana', rarity: 'epico', stars: 4, power: 7, damage: 4, abilities: ['flor-venenosa'] }),
  E({ id: 'rin', name: 'Rin', rarity: 'raro', stars: 3, power: 7, damage: 3, abilities: ['nevoa-silenciosa'] }),
  E({ id: 'jin', name: 'Jin', rarity: 'raro', stars: 3, power: 7, damage: 3, abilities: ['cortavento'] }),
  E({ id: 'karasu', name: 'Karasu', rarity: 'incomum', stars: 2, power: 6, damage: 2, abilities: ['mensageiro'] }),
  E({ id: 'taro', name: 'Taro', rarity: 'comum', stars: 2, power: 5, damage: 3, abilities: ['sorte-de-principiante'] }),
];
/** Legacy prototype characters, same ids/stats as r0.2.0 (safe migration: no renames), status 'legado'. */
export const LEGACY_CHARACTERS: CharacterCombatDef[] = CHARACTERS_V.map(c => ({ ...c, status: 'legado' }));

/** ARCHIVED r0.3.0 (Eclipse + legacy). Kept for replays/audit. */
export const RULESET_R030: Ruleset = deepFreeze({
  id: 'r0.3.0-exp',
  date: '2026-12-08',
  characters: Object.fromEntries([...ECLIPSE_CHARACTERS, ...LEGACY_CHARACTERS].map(c => [c.id, c])),
  abilities: { ...ABILITIES, ...ECLIPSE_ABILITIES },
  origins: { ...ORIGIN_BONUSES, 'ordem-do-eclipse': ECLIPSE_BONUS },
  synergies: SYNERGIES,
  changelog: [
    'r0.2.0-exp (2026-12-08): primeira tabela competitiva experimental do motor (Etapa 02). Não aprovada.',
    'r0.3.0-exp (2026-12-08): entra a Ordem do Eclipse (10 personagens oficiais, estatísticas e habilidades aprovadas pelo usuário; parâmetros experimentais) e o bônus da origem (Ataque adversário -8, mín. 5). Os 12 personagens e 6 origens do protótipo passam a "legado" com os mesmos ids e números. Novos recursos do motor: condição oppLifeLte e veneno não acumulável (stack:false).',
  ],
});

/** ARCHIVED r0.4.0 (V4): kept for replays/audit. */
export const RULESET_R040: Ruleset = deepFreeze({
  id: 'r0.4.0-exp',
  date: '2026-12-08',
  characters: Object.fromEntries([...ECLIPSE_CHARACTERS, ...V4_CHARACTERS, ...LEGACY_CHARACTERS].map(c => [c.id, c])),
  abilities: { ...ABILITIES, ...ECLIPSE_ABILITIES, ...V4_ABILITIES },
  origins: { ...ORIGIN_BONUSES, 'ordem-do-eclipse': ECLIPSE_BONUS, ...V4_ORIGIN_BONUSES },
  synergies: SYNERGIES,
  changelog: [
    ...RULESET_R030.changelog,
    'r0.4.0-exp (2026-12-08): V4 — elenco de lançamento de 70 (10 por origem). Os 60 personagens fora do Eclipse e os bônus das 6 origens restantes entram como PROPOSTAS PROVISÓRIAS geradas por orçamento de estrelas (content-v4.ts); nada aprovado. Desvio sem estrelas no pacote: propostas.',
  ],
});

/** V5 Alpha default: Eclipse bonus -8 → -6 (min 5); -8 preserved in r0.4.0 (V5 §8). */
export const ECLIPSE_BONUS_V5: OriginBonusDef = OB('ordem-do-eclipse', 'Bônus da Ordem do Eclipse',
  { text: 'Cartas da Ordem do Eclipse: Ataque adversário -6 (mínimo 5).', trigger: 'reveal', conditions: [], effects: [{ e: 'attack', amount: -6, target: 'opp', min: 5 }] });

/**
 * CURRENT ruleset (V5 Alpha): same 70 launch characters and kits as r0.4.0; Eclipse bonus -6; IV/level attack multiplier
 * (`ivModsFor`) enabled — a unit's IVs add at most +3% attack and its level at most +1% (V5 §2). Legacy cast only for replays.
 */
export const RULESET: Ruleset = deepFreeze({
  ...RULESET_R040,
  id: 'r0.5.0-exp',
  date: '2026-12-09',
  origins: { ...RULESET_R040.origins, 'ordem-do-eclipse': ECLIPSE_BONUS_V5 },
  ivCurve: 'v5-alpha',
  changelog: [
    ...RULESET_R040.changelog,
    'r0.5.0-exp (2026-12-09): V5 Alpha — bônus do Eclipse -6 (mín. 5); IV e nível multiplicam o ataque após o cálculo base (Força até +1,5%, Impacto até +0,75%, Técnica até +0,75%, +0,25% por nível acima de 1, máx. +1%), arredondado para baixo. Dano inteiro inalterado.',
  ],
});

/** Archived rulesets by id (replays/audit). */
export const RULESETS: Record<string, Ruleset> = { [RULESET_R020.id]: RULESET_R020, [RULESET_R030.id]: RULESET_R030, [RULESET_R040.id]: RULESET_R040, [RULESET.id]: RULESET };

export const MAX_ABILITIES: Record<string, number> = { comum: 1, incomum: 1, raro: 2, epico: 2, lendario: 3, mitico: 3 };

/** Content lint: rarity ability limits, star range, ability references. Returns problems (empty = ok). */
export function validateRuleset(r: Ruleset): string[] {
  const out: string[] = [];
  for (const c of Object.values(r.characters)) {
    if (c.stars < 2 || c.stars > 5 || !Number.isInteger(c.stars)) out.push(`${c.id}: estrelas fora de 2..5`);
    if (c.abilities.length > MAX_ABILITIES[c.rarity]) out.push(`${c.id}: ${c.abilities.length} habilidades excede o limite de ${c.rarity}`);
    for (const a of c.abilities) if (!r.abilities[a]) out.push(`${c.id}: habilidade inexistente ${a}`);
    if (c.power < 0 || c.damage < 0) out.push(`${c.id}: atributo negativo`);
  }
  for (const a of Object.values(r.abilities)) {
    if (a.chance !== undefined && (a.chance <= 0 || a.chance >= 1)) out.push(`${a.id}: chance deve estar em (0,1)`);
    if (!a.text) out.push(`${a.id}: sem descrição`);
  }
  for (const s of r.synergies) for (const id of [...s.characters, ...s.appliesTo]) if (!r.characters[id]) out.push(`${s.id}: personagem inexistente ${id}`);
  for (const [k, b] of Object.entries(r.origins)) if (b && b.origin !== k) out.push(`bônus ${k}: origem divergente ${b.origin}`);
  return out;
}

export function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o as object)) deepFreeze(v); }
  return o;
}
