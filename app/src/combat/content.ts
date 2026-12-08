import type { AbilityDef, CharacterCombatDef, OriginBonusDef, Ruleset, SynergyDef, OriginId } from './types.ts';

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
export const ORIGIN_BONUSES: Record<OriginId, OriginBonusDef> = {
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

export const RULESET: Ruleset = deepFreeze({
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
  return out;
}

export function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o as object)) deepFreeze(v); }
  return o;
}
