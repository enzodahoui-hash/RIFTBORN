import type { OriginId, RarityId, FinishId } from '@/domain/types';

export interface OriginMeta { id: OriginId; name: string; tagline: string; primary: string; accent: string; dark: string; glow: string; legacy: boolean }
export const ORIGINS: Record<OriginId, OriginMeta> = {
  'sindicato':    { id: 'sindicato', name: 'Sindicato', tagline: 'Negócios, favores e dívidas.', primary: '#d83a3a', accent: '#e2b25a', dark: '#2a0b10', glow: '#ff5a4a', legacy: true },
  'imperio':      { id: 'imperio', name: 'Império', tagline: 'Ordem, honra e coroas rachadas.', primary: '#3a63d8', accent: '#f0c860', dark: '#0b1230', glow: '#6c8cff', legacy: true },
  'submundo':     { id: 'submundo', name: 'Submundo', tagline: 'O que a cidade esquece, nós lembramos.', primary: '#1fae96', accent: '#8be8d6', dark: '#04201c', glow: '#35e0c0', legacy: true },
  'projeto-zero': { id: 'projeto-zero', name: 'Projeto Zero', tagline: 'Experimento aprovado. Consequências pendentes.', primary: '#37c8e8', accent: '#e8f8ff', dark: '#06222c', glow: '#7ae4ff', legacy: true },
  'selvagens':    { id: 'selvagens', name: 'Selvagens', tagline: 'A floresta cobra pedágio.', primary: '#c98a1e', accent: '#7ea04a', dark: '#1d1606', glow: '#f2b23a', legacy: true },
  'abismo':       { id: 'abismo', name: 'Abismo', tagline: 'Algo lá embaixo respondeu.', primary: '#7a4ff0', accent: '#4aa0ff', dark: '#10062a', glow: '#a47bff', legacy: true },
  // Official RIFTBORN origins (palettes from config/riftborn.ts RIFT_ORIGINS; provisional, see open-questions R10)
  'ordem-do-eclipse': { id: 'ordem-do-eclipse', name: 'Ordem do Eclipse', tagline: 'Ilha das Sombras.', primary: '#d42a43', accent: '#ff6b78', dark: '#1a0508', glow: '#ff4a5e', legacy: false },
  'vertice':          { id: 'vertice', name: 'Vértice', tagline: 'Máfia e noir.', primary: '#d8a84c', accent: '#f3d58e', dark: '#1d1306', glow: '#ffd27a', legacy: false },
  'ferrum':           { id: 'ferrum', name: 'Ferrum', tagline: 'Ciência e indústria.', primary: '#e57b2c', accent: '#ffc27a', dark: '#1e0f04', glow: '#ff9a4a', legacy: false },
  'coroa-partida':    { id: 'coroa-partida', name: 'Coroa Partida', tagline: 'Reinos medievais.', primary: '#5a86ea', accent: '#b9cdfa', dark: '#08112a', glow: '#7aa2ff', legacy: false },
  'instinto':         { id: 'instinto', name: 'Instinto', tagline: 'Feras.', primary: '#5fb84b', accent: '#b6ec9b', dark: '#07180a', glow: '#7ee05e', legacy: false },
  'veu':              { id: 'veu', name: 'Véu', tagline: 'Horror sobrenatural.', primary: '#a065f2', accent: '#d6b9ff', dark: '#140726', glow: '#b98aff', legacy: false },
  'desvio':           { id: 'desvio', name: 'Desvio', tagline: 'Reino das Ruas.', primary: '#26c7d9', accent: '#9cf2fb', dark: '#032024', glow: '#4ae4f2', legacy: false },
};
/** All origins (official first). Legacy origins are archived development content, labelled as such in the UI. */
export const ORIGIN_LIST = [...Object.values(ORIGINS).filter(o => !o.legacy), ...Object.values(ORIGINS).filter(o => o.legacy)];

export interface RarityMeta { id: RarityId; name: string; tier: number; gems: number; main: string; light: string; dark: string }
export const RARITIES: Record<RarityId, RarityMeta> = {
  comum:    { id: 'comum', name: 'Comum', tier: 1, gems: 1, main: '#9a9aa6', light: '#d4d4dc', dark: '#4a4a56' },
  incomum:  { id: 'incomum', name: 'Incomum', tier: 2, gems: 2, main: '#4fb06a', light: '#a6e8b6', dark: '#1c5a30' },
  raro:     { id: 'raro', name: 'Raro', tier: 3, gems: 3, main: '#3b86e8', light: '#9cc8ff', dark: '#12356e' },
  epico:    { id: 'epico', name: 'Épico', tier: 4, gems: 4, main: '#9a52e8', light: '#d2a8ff', dark: '#3a1470' },
  lendario: { id: 'lendario', name: 'Lendário', tier: 5, gems: 5, main: '#e8a62a', light: '#ffe08a', dark: '#7a4a08' },
  mitico:   { id: 'mitico', name: 'Mítico', tier: 6, gems: 6, main: '#ee3d55', light: '#ffb0bc', dark: '#6e0f22' },
};
export const RARITY_LIST = Object.values(RARITIES);

export interface FinishMeta { id: FinishId; name: string; blurb: string; swatch: string }
export const FINISHES: Record<FinishId, FinishMeta> = {
  original:  { id: 'original', name: 'Original', blurb: 'Impressão limpa, papel e tinta.', swatch: 'linear-gradient(135deg,#6b6478,#cfc6e0)' },
  chrome:    { id: 'chrome', name: 'Chrome', blurb: 'Metal espelhado que persegue a luz.', swatch: 'linear-gradient(135deg,#475066,#f4f8ff 45%,#5b6580)' },
  gold:      { id: 'gold', name: 'Gold', blurb: 'Folha de ouro com brilho granulado.', swatch: 'linear-gradient(135deg,#8a5a10,#ffe28a 45%,#b8780f)' },
  prisma:    { id: 'prisma', name: 'Prisma', blurb: 'Holografia que se parte em espectro.', swatch: 'linear-gradient(135deg,#ff5a8a,#ffd35a,#4af0b0,#5a8aff,#c05aff)' },
  obsidiana: { id: 'obsidiana', name: 'Obsidiana', blurb: 'Vidro vulcânico, escuro e cortante.', swatch: 'linear-gradient(135deg,#050409,#2b1f4a 50%,#07050d)' },
  cosmica:   { id: 'cosmica', name: 'Cósmica', blurb: 'Um recorte do céu preso na carta.', swatch: 'radial-gradient(circle at 30% 30%,#7a4ff0,#12063a 60%,#02010a)' },
};
export const FINISH_LIST = Object.values(FINISHES);
