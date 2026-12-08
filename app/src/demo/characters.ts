import { V4_CHARACTERS } from '@/combat/content-v4.ts';
import type { CharacterDef, SkinDef, SkinId } from '@/domain/types';

// DEMO DATA — names, origins, attributes and abilities are provisional concepts.
export const CHARACTERS: CharacterDef[] = [
  { id: 'don-capone', name: 'Don Capone', title: 'O Padrinho do Quarteirão', origin: 'sindicato', rarity: 'lendario', baseStars: 4, basePower: 7, baseDamage: 5,
    ability: { name: 'Oferta Irrecusável', text: 'Quando o confronto pesa contra ele, a pressão do adversário vira vantagem do Sindicato. (Texto demonstrativo)' },
    tagline: 'Sorri enquanto cobra.', lore: 'Dono de metade dos balcões de Cinzaluz e de todos os favores que ninguém lembra de ter pedido. Nunca levanta a voz — não precisa.' },
  { id: 'madame-rouge', name: 'Madame Rouge', title: 'A Dívida Elegante', origin: 'sindicato', rarity: 'epico', baseStars: 3, basePower: 5, baseDamage: 5,
    ability: { name: 'Contrato de Seda', text: 'Prende o adversário a um acordo que só ela sabe ler até o fim. (Texto demonstrativo)' },
    tagline: 'Perigosa em salto e em cláusula.', lore: 'Gerente do cassino mais bonito da cidade, e do mais caro de sair. Seu sorriso é uma assinatura.' },
  { id: 'o-exilado', name: 'O Exilado', title: 'Coroa Sem Reino', origin: 'imperio', rarity: 'mitico', baseStars: 5, basePower: 8, baseDamage: 7,
    ability: { name: 'Juramento Quebrado', text: 'Transforma cada derrota passada em peso na próxima investida. (Texto demonstrativo)' },
    tagline: 'Perdeu o trono, não a postura.', lore: 'Herdeiro de um império que o declarou morto. Sua armadura ainda lembra o brilho de quem mandava.' },
  { id: 'kenshi', name: 'Kenshi', title: 'A Lâmina Disciplinada', origin: 'imperio', rarity: 'raro', baseStars: 3, basePower: 6, baseDamage: 5,
    ability: { name: 'Corte Contado', text: 'Um golpe preparado em silêncio, liberado no momento exato. (Texto demonstrativo)' },
    tagline: 'Cada passo, medido.', lore: 'Duelista da guarda imperial que trocou o regimento por uma regra: nunca desembainhar sem motivo.' },
  { id: 'nyx', name: 'Nyx', title: 'Sombra de Aluguel', origin: 'submundo', rarity: 'lendario', baseStars: 4, basePower: 6, baseDamage: 6,
    ability: { name: 'Passo Sem Rastro', text: 'Desaparece da leitura do adversário no instante mais caro. (Texto demonstrativo)' },
    tagline: 'Ninguém a viu. Todos a sentiram.', lore: 'Dizem que é uma pessoa, uma lenda e uma tubulação com opinião. Cobra adiantado.' },
  { id: 'mao-leve', name: 'Mão Leve', title: 'O Carteirista Filósofo', origin: 'submundo', rarity: 'comum', baseStars: 2, basePower: 4, baseDamage: 3,
    ability: { name: 'Troco Errado', text: 'Leva algo pequeno que faz muita falta depois. (Texto demonstrativo)' },
    tagline: 'Pede desculpas depois.', lore: 'Vive dizendo que roubar é uma forma de redistribuição. Ainda não convenceu o juiz.' },
  { id: 'dr-glitch', name: 'Dr. Glitch', title: 'Hipótese Instável', origin: 'projeto-zero', rarity: 'raro', baseStars: 3, basePower: 4, baseDamage: 6,
    ability: { name: 'Falha Produtiva', text: 'Um erro de cálculo que, por acaso, favorece o laboratório. (Texto demonstrativo)' },
    tagline: 'Funcionou, não pergunte como.', lore: 'Cientista que descobriu cedo que a realidade aceita gambiarra. A realidade ainda não decidiu se vai cobrar.' },
  { id: 'mk-09', name: 'MK-09', title: 'Protocolo de Contenção', origin: 'projeto-zero', rarity: 'incomum', baseStars: 2, basePower: 5, baseDamage: 4,
    ability: { name: 'Varredura Total', text: 'Mapeia o campo e responde com precisão fria. (Texto demonstrativo)' },
    tagline: 'Sem pressa. Sem erro.', lore: 'Autômato de contenção do Projeto Zero, ainda esperando uma ordem que cancele a anterior.' },
  { id: 'brutus', name: 'Brutus', title: 'O Muro que Anda', origin: 'selvagens', rarity: 'incomum', baseStars: 2, basePower: 6, baseDamage: 3,
    ability: { name: 'Muralha Viva', text: 'Segura o impacto como quem espera o ônibus. (Texto demonstrativo)' },
    tagline: 'Pensa devagar. Bate certo.', lore: 'Guardião de uma clareira que ninguém pediu para guardar. Faz um ótimo ensopado.' },
  { id: 'frangolino', name: 'Frangolino', title: 'O Pequeno Furioso', origin: 'selvagens', rarity: 'comum', baseStars: 2, basePower: 3, baseDamage: 5,
    ability: { name: 'Canto de Guerra', text: 'Um grito pequeno que acorda uma fúria enorme. (Texto demonstrativo)' },
    tagline: 'Pequeno. Barulhento. Respeitado.', lore: 'Não tem tamanho, tem moral. A floresta inteira aprendeu a não rir dele em voz alta.' },
  { id: 'mordek', name: 'Mordek', title: 'Sacerdote das Marés Mortas', origin: 'abismo', rarity: 'epico', baseStars: 4, basePower: 6, baseDamage: 6,
    ability: { name: 'Maré Ancestral', text: 'Chama algo de baixo para pesar a balança. (Texto demonstrativo)' },
    tagline: 'A água lembra tudo.', lore: 'Líder de um culto que jura ser só um grupo de leitura. Os livros respiram.' },
  { id: 'vespera', name: 'Vespera', title: 'Entidade do Crepúsculo', origin: 'abismo', rarity: 'mitico', baseStars: 5, basePower: 7, baseDamage: 8,
    ability: { name: 'Hora Entre Luzes', text: 'Faz o instante antes da noite durar mais do que deveria. (Texto demonstrativo)' },
    tagline: 'Não é dia. Não é noite.', lore: 'Nasceu no minuto exato em que o sol e a lâmpada da esquina discordaram.' },
];
/* RIFTBORN — Ordem do Eclipse (r0.3.0). Numbers mirror the ruleset (approved table); ability text comes from the
 * ruleset at render time. Titles/biographies are NOT in the package: shown as pending, never invented. */
const ORIGIN_TITLE: Record<string, string> = { vertice: 'Vértice', ferrum: 'Ferrum', 'coroa-partida': 'Coroa Partida', instinto: 'Instinto', veu: 'Véu', desvio: 'Desvio' };
const PENDING_LORE = 'Biografia pendente — o pacote RIFTBORN ainda não traz texto narrativo aprovado para este personagem.';
const eclipse = (id: string, name: string, rarity: CharacterDef['rarity'], s: number, p: number, d: number, ab: string): CharacterDef =>
  ({ id, name, title: 'Ordem do Eclipse', origin: 'ordem-do-eclipse', rarity, baseStars: s, basePower: p, baseDamage: d, status: 'oficial',
    ability: { name: ab, text: 'Ver habilidades do conjunto de regras ativo.' }, tagline: 'Ordem do Eclipse.', lore: PENDING_LORE });
CHARACTERS.push(
  eclipse('zed', 'Zed', 'mitico', 5, 9, 6, 'Nona Sombra'),
  eclipse('kaori', 'Kaori', 'lendario', 5, 8, 5, 'Lâmina Lunar'),
  eclipse('renji', 'Renji', 'lendario', 5, 8, 6, 'Juramento'),
  eclipse('mestre-shigure', 'Mestre Shigure', 'lendario', 5, 8, 4, 'Disciplina Ancestral'),
  eclipse('oniro', 'Oniro', 'epico', 4, 7, 7, 'Fúria Acorrentada'),
  eclipse('kuro-hana', 'Kuro Hana', 'epico', 4, 7, 4, 'Flor Venenosa'),
  eclipse('rin', 'Rin', 'raro', 3, 7, 3, 'Névoa Silenciosa'),
  eclipse('jin', 'Jin', 'raro', 3, 7, 3, 'Cortavento'),
  eclipse('karasu', 'Karasu', 'incomum', 2, 6, 2, 'Mensageiro'),
  eclipse('taro', 'Taro', 'comum', 2, 5, 3, 'Sorte de Principiante'),
);
// V4 — the other 60 launch characters (numbers are PROVISIONAL proposals from combat/content-v4.ts; lore pending).
for (const v of V4_CHARACTERS) CHARACTERS.push({ id: v.id, name: v.name, title: ORIGIN_TITLE[v.origin] ?? v.origin, origin: v.origin, rarity: v.rarity,
  baseStars: v.stars, basePower: v.power, baseDamage: v.damage, status: 'oficial',
  ability: { name: 'Proposta provisória', text: 'Ver habilidades do conjunto de regras ativo.' }, tagline: 'Proposta provisória (V4).', lore: PENDING_LORE });
for (const c of CHARACTERS) if (!c.status) c.status = 'legado';
export const CHAR_BY_ID: Record<string, CharacterDef> = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

export const SKINS: Record<SkinId, SkinDef> = {
  original:     { id: 'original', name: 'Original', rarity: 'comum', season: 'Temporada 0', narrative: 'A versão que a cidade conheceu antes de tudo mudar.' },
  sobrevivente: { id: 'sobrevivente', name: 'Sobrevivente', rarity: 'raro', season: 'Temporada 1 · Guerra das Cinzas', eventId: 'ev-guerra', narrative: 'Marcado pela Guerra das Cinzas: curativos, poeira e uma postura que se recusou a cair.' },
  corrompida:   { id: 'corrompida', name: 'Corrompida', rarity: 'epico', season: 'Temporada 2 · O Apagão do Zero', eventId: 'ev-apagao', narrative: 'Depois do Apagão do Zero, algo respondeu ao chamado. As veias brilham no tom errado.' },
  ascendida:    { id: 'ascendida', name: 'Ascendida', rarity: 'lendario', season: 'Temporada 3 · Eclipse de Cinzaluz', eventId: 'ev-eclipse', narrative: 'Tocado pelo Eclipse, ganhou um halo que ninguém sabe se é bênção ou aviso.' },
};
export const SKIN_LIST = Object.values(SKINS);
