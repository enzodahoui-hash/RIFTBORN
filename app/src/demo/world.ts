import type { MarketListing } from '@/domain/types';
import type { OriginId } from '@/domain/types';
import { mulberry32 } from '@/lib/rng';
import { CHARACTERS } from './characters';
import { makeUnit, UNIT_BY_ID } from './units';

// ALL OF THIS IS DEMONSTRATION DATA. No prices, probabilities or rewards are decisions.

// ---------- Market ----------
const SELLERS = ['Ferro & Tinta', 'Madrugada', 'Casa Marfim', 'Quarto Andar', 'Lanterna Azul', 'Ordem do Pêndulo', 'Fio Solto', 'Corvo Contábil'];
const rnd = mulberry32(4242);
export const MARKET_UNITS = CHARACTERS.flatMap((c, ci) => [0, 1].map(i => makeUnit(c, 100 + ci, 20 + i)));
export const MARKET_LISTINGS: MarketListing[] = MARKET_UNITS.slice(0, 18).map((u, i) => ({
  id: `l-${i}`, unitId: u.id, seller: SELLERS[Math.floor(rnd() * SELLERS.length)],
  kind: i % 5 === 0 ? 'leilao' : 'fixo',
  price: Math.round((200 + rnd() * 9000) / 10) * 10,
  endsInMin: i % 5 === 0 ? 20 + Math.floor(rnd() * 600) : undefined,
  bids: i % 5 === 0 ? Math.floor(rnd() * 14) : undefined,
}));
export const MARKET_UNIT_BY_ID = Object.fromEntries(MARKET_UNITS.map(u => [u.id, u]));
export const priceHistory = (seed: number, n = 30) => {
  const r = mulberry32(seed); let v = 1000 + r() * 3000; const out: number[] = [];
  for (let i = 0; i < n; i++) { v = Math.max(80, v * (0.93 + r() * 0.14)); out.push(Math.round(v)); }
  return out;
};
export const anyUnit = (id: string) => UNIT_BY_ID[id] ?? MARKET_UNIT_BY_ID[id];

// ---------- Recruitment regions ----------
export interface Region { id: string; name: string; origin: OriginId; blurb: string; encounter: string; characterIds: string[] }
export const REGIONS: Region[] = [
  { id: 'submundo-urbano', name: 'Submundo Urbano', origin: 'submundo', blurb: 'Becos, galerias e uma rede de favores que respira sob a cidade.', encounter: 'Você segue um barulho de moedas até uma porta sem número.', characterIds: ['nyx', 'mao-leve'] },
  { id: 'floresta-misteriosa', name: 'Floresta Misteriosa', origin: 'selvagens', blurb: 'Raízes que se movem quando ninguém olha e guardiões que cobram pedágio.', encounter: 'Algo pequeno e muito furioso bloqueia a trilha.', characterIds: ['brutus', 'frangolino'] },
  { id: 'ruinas-imperiais', name: 'Ruínas Imperiais', origin: 'imperio', blurb: 'Salões de mármore partido onde ainda ecoam as ordens de um império caído.', encounter: 'Uma figura de armadura antiga espera sob a coroa quebrada.', characterIds: ['o-exilado', 'kenshi'] },
  { id: 'laboratorio-tecnologico', name: 'Laboratório Tecnológico', origin: 'projeto-zero', blurb: 'Corredores brancos, luzes de contenção e um relatório que ninguém quis terminar.', encounter: 'Um alarme toca. Alguém comemora do outro lado do vidro.', characterIds: ['dr-glitch', 'mk-09'] },
  { id: 'dimensao-sobrenatural', name: 'Dimensão Sobrenatural', origin: 'abismo', blurb: 'Um horizonte invertido onde a maré sobe para o céu.', encounter: 'A água para. Algo olha de volta.', characterIds: ['mordek', 'vespera'] },
];

// ---------- Campaign ----------
export interface Chapter { id: string; n: number; title: string; blurb: string; origin: OriginId; status: 'concluido' | 'atual' | 'bloqueado'; objectives: { text: string; done: boolean }[]; rewards: string[]; npc: { name: string; characterId: string }; dialog: { who: 'npc' | 'you'; text: string }[] }
export const CHAPTERS: Chapter[] = [
  { id: 'c1', n: 1, title: 'A Placa na Porta', blurb: 'Fundar uma organização exige um nome, um motivo e alguém disposto a duvidar de você.', origin: 'submundo', status: 'concluido',
    objectives: [{ text: 'Fundar a organização', done: true }, { text: 'Vencer o primeiro duelo de teste', done: true }], rewards: ['Carta inicial (demo)', 'Moedas de fundação (demo)'],
    npc: { name: 'Mão Leve', characterId: 'mao-leve' }, dialog: [{ who: 'npc', text: 'Bonita placa. Posso... segurar um instante? Prometo devolver.' }, { who: 'you', text: 'Se sumir, a organização nasce com um problema.' }, { who: 'npc', text: 'Ótimo. Conheço todos eles.' }] },
  { id: 'c2', n: 2, title: 'Dívidas de Cinzaluz', blurb: 'O Sindicato oferece proteção. O Sindicato sempre oferece.', origin: 'sindicato', status: 'atual',
    objectives: [{ text: 'Enfrentar os cobradores de Madame Rouge', done: true }, { text: 'Negociar com Don Capone', done: false }, { text: 'Recrutar um aliado no Submundo', done: false }], rewards: ['Skin “Sobrevivente” (demo)', 'Pacote de recrutamento (demo)'],
    npc: { name: 'Don Capone', characterId: 'don-capone' }, dialog: [{ who: 'npc', text: 'Sente-se. Café? Ninguém recusa o meu café.' }, { who: 'you', text: 'Vim falar de negócios.' }, { who: 'npc', text: 'Todos vêm. Poucos saem lembrando o que foi combinado.' }] },
  { id: 'c3', n: 3, title: 'Ruínas e Juramentos', blurb: 'Um exilado guarda uma coroa quebrada e uma pergunta antiga.', origin: 'imperio', status: 'bloqueado',
    objectives: [{ text: 'Cruzar as Ruínas Imperiais', done: false }, { text: 'Derrotar Kenshi em duelo de honra', done: false }], rewards: ['Carta rara (demo)'],
    npc: { name: 'Kenshi', characterId: 'kenshi' }, dialog: [{ who: 'npc', text: 'Fale pouco. Escolha bem.' }, { who: 'you', text: 'E se eu escolher mal?' }, { who: 'npc', text: 'Então aprenderá em silêncio.' }] },
  { id: 'c4', n: 4, title: 'O Apagão do Zero', blurb: 'Algo no laboratório respondeu a uma pergunta que ninguém fez.', origin: 'projeto-zero', status: 'bloqueado',
    objectives: [{ text: 'Restaurar a energia do laboratório', done: false }], rewards: ['Skin “Corrompida” (demo)'],
    npc: { name: 'Dr. Glitch', characterId: 'dr-glitch' }, dialog: [{ who: 'npc', text: 'Ótima notícia! A má notícia vem em seguida.' }] },
  { id: 'c5', n: 5, title: 'Maré Alta', blurb: 'A cidade ouve, pela primeira vez, o que vive embaixo dela.', origin: 'abismo', status: 'bloqueado',
    objectives: [{ text: 'Descer ao Abismo', done: false }], rewards: ['Carta épica (demo)'],
    npc: { name: 'Mordek', characterId: 'mordek' }, dialog: [{ who: 'npc', text: 'A água lembra. Você lembra?' }] },
];

// ---------- Missions ----------
export const MISSIONS = [
  { id: 'm1', title: 'Duelo de Aquecimento', desc: 'Vença uma partida contra um NPC.', progress: 1, goal: 1, reward: '120 moedas (demo)', kind: 'diária' },
  { id: 'm2', title: 'Olho de Colecionador', desc: 'Inspecione 3 cartas diferentes.', progress: 2, goal: 3, reward: 'Fragmento de skin (demo)', kind: 'diária' },
  { id: 'm3', title: 'Esquadrão Misto', desc: 'Monte um deck com 3 origens distintas.', progress: 0, goal: 1, reward: '200 moedas (demo)', kind: 'semanal' },
  { id: 'm4', title: 'Voz da Cidade', desc: 'Participe de uma votação comunitária.', progress: 0, goal: 1, reward: 'Emblema temporário (demo)', kind: 'evento' },
  { id: 'm5', title: 'Capítulo em Aberto', desc: 'Avance a campanha até o fim do Capítulo 2.', progress: 2, goal: 3, reward: 'Skin Sobrevivente (demo)', kind: 'campanha' },
];

// ---------- Ranking ----------
export const RANKING = Array.from({ length: 12 }, (_, i) => {
  const r = mulberry32(900 + i);
  const names = ['Ferro & Tinta', 'Casa Marfim', 'Lanterna Azul', 'Ordem do Pêndulo', 'Quarto Andar', 'Fio Solto', 'Corvo Contábil', 'Madrugada', 'Os Sem Bandeira', 'Cinza & Cia', 'Vão Livre', 'Pé de Cabra'];
  return { pos: i + 1, org: names[i], leader: ['Aurélio', 'Bianca', 'Caetano', 'Dália', 'Eliseu', 'Flora', 'Gaspar', 'Helena', 'Ícaro', 'Joana', 'Klaus', 'Lia'][i], level: 60 - i * 3 + Math.floor(r() * 3), points: 3200 - i * 190 + Math.floor(r() * 80), emblem: (i % 8), hue: Math.floor(r() * 360) };
});

// ---------- Story / universe ----------
export interface StoryEvent { id: string; date: string; kind: 'capitulo' | 'noticia' | 'lancamento' | 'evento' | 'votacao'; title: string; text: string; origin?: OriginId; skin?: string; character?: string; status?: 'passado' | 'atual' | 'futuro' }
export const TIMELINE: StoryEvent[] = [
  { id: 'ev-fundacao', date: 'Ano 0', kind: 'capitulo', title: 'A Fundação de Cinzaluz', text: 'Cinco famílias, três feitiços e um transformador de energia. A cidade nasceu de um acordo mal impresso.', status: 'passado' },
  { id: 'ev-guerra', date: 'Temporada 1', kind: 'capitulo', title: 'A Guerra das Cinzas', text: 'Sindicato e Império disputam o Distrito Brasa. Quando a fumaça baixa, ninguém reconhece mais o próprio mapa.', origin: 'sindicato', skin: 'sobrevivente', status: 'passado' },
  { id: 'ev-apagao', date: 'Temporada 2', kind: 'capitulo', title: 'O Apagão do Zero', text: 'O Projeto Zero faz uma pergunta ao Abismo. O Abismo responde em todas as lâmpadas ao mesmo tempo.', origin: 'projeto-zero', skin: 'corrompida', status: 'passado' },
  { id: 'ev-eclipse', date: 'Temporada 3', kind: 'capitulo', title: 'Eclipse de Cinzaluz', text: 'O sol e o neon entram em acordo por onze minutos. Alguns personagens não voltam iguais.', origin: 'abismo', skin: 'ascendida', status: 'atual' },
  { id: 'ev-feira', date: 'Em breve', kind: 'evento', title: 'Feira dos Colecionadores', text: 'Uma semana de mercado aberto, leilões temáticos e uma vitrine para cartas que a cidade ainda não viu.', status: 'futuro' },
];
export const NEWS = [
  { id: 'n1', tag: 'Lançamento', title: 'Nyx retorna em versão Ascendida', text: 'Um halo violeta no beco errado. Skin associada ao Eclipse de Cinzaluz (demo).' },
  { id: 'n2', tag: 'Cidade', title: 'Blecaute na Rua dos Relojoeiros', text: 'Moradores relatam relógios andando para trás. O Império nega. O Sindicato vende relógios.' },
  { id: 'n3', tag: 'Evento', title: 'Torneio Relâmpago do Pêndulo', text: 'Organizações visitantes aceitas até o fim da semana (evento demonstrativo).' },
];
export const VOTES = [
  { id: 'v1', question: 'Quem deve receber a próxima skin Ascendida?', options: [{ id: 'a', label: 'Kenshi', votes: 4120 }, { id: 'b', label: 'Madame Rouge', votes: 3890 }, { id: 'c', label: 'Brutus', votes: 2010 }], note: 'Votação demonstrativa — resultados fictícios, guardados só neste navegador.' },
  { id: 'v2', question: 'O que a cidade deve reconstruir primeiro?', options: [{ id: 'a', label: 'A Torre do Relógio', votes: 5200 }, { id: 'b', label: 'O Mercado Coberto', votes: 4700 }, { id: 'c', label: 'O Observatório', votes: 1500 }], note: 'Votação demonstrativa.' },
];
export const DECISIONS_HISTORY = [
  { when: 'Temporada 2', text: 'A comunidade escolheu salvar o Observatório. O Distrito Brasa seguiu às escuras (demo).' },
  { when: 'Temporada 1', text: 'A comunidade escolheu apoiar o cessar-fogo. Don Capone cobrou a diferença (demo).' },
];
export const ACHIEVEMENTS = [
  { id: 'a1', name: 'Placa na Porta', text: 'Fundar uma organização.', done: true },
  { id: 'a2', name: 'Primeiro Brilho', text: 'Obter uma carta com acabamento especial.', done: true },
  { id: 'a3', name: 'Olho Clínico', text: 'Inspecionar 10 cartas.', done: false },
  { id: 'a4', name: 'Casa de Colecionador', text: 'Descobrir 9 personagens.', done: true },
  { id: 'a5', name: 'Voz da Cidade', text: 'Votar em um acontecimento.', done: false },
  { id: 'a6', name: 'Ponta de Lança', text: 'Vencer 10 duelos.', done: false },
];
