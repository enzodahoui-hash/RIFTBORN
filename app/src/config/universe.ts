import type { OriginId, RarityId, FinishId } from '@/domain/types';

export interface OriginMeta { id: OriginId; name: string; tagline: string; primary: string; accent: string; dark: string; glow: string }
export const ORIGINS: Record<OriginId, OriginMeta> = {
  'sindicato':    { id: 'sindicato', name: 'Sindicato', tagline: 'Negócios, favores e dívidas.', primary: '#d83a3a', accent: '#e2b25a', dark: '#2a0b10', glow: '#ff5a4a' },
  'imperio':      { id: 'imperio', name: 'Império', tagline: 'Ordem, honra e coroas rachadas.', primary: '#3a63d8', accent: '#f0c860', dark: '#0b1230', glow: '#6c8cff' },
  'submundo':     { id: 'submundo', name: 'Submundo', tagline: 'O que a cidade esquece, nós lembramos.', primary: '#1fae96', accent: '#8be8d6', dark: '#04201c', glow: '#35e0c0' },
  'projeto-zero': { id: 'projeto-zero', name: 'Projeto Zero', tagline: 'Experimento aprovado. Consequências pendentes.', primary: '#37c8e8', accent: '#e8f8ff', dark: '#06222c', glow: '#7ae4ff' },
  'selvagens':    { id: 'selvagens', name: 'Selvagens', tagline: 'A floresta cobra pedágio.', primary: '#c98a1e', accent: '#7ea04a', dark: '#1d1606', glow: '#f2b23a' },
  'abismo':       { id: 'abismo', name: 'Abismo', tagline: 'Algo lá embaixo respondeu.', primary: '#7a4ff0', accent: '#4aa0ff', dark: '#10062a', glow: '#a47bff' },
};
export const ORIGIN_LIST = Object.values(ORIGINS);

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
