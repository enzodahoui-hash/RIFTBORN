import type { OriginId } from '@/domain/types';

/**
 * Per-origin lighting rig for the PLACEHOLDER vector art ("painted pass").
 * The same rig drives character rendering (rim light, form shading, tinted ink) and
 * scene atmosphere (backlight bloom, light shafts, fog), so every card in an origin
 * shares one light story — the main thing that makes art read as "one world".
 *
 * side: which side the KEY light comes from (-1 = left, 1 = right). Rim light comes from the opposite back side.
 */
export interface LightRig {
  key: string;     // key light colour (lit planes)
  rim: string;     // rim/back light colour (edge glow, separates figure from background)
  back: string;    // bloom colour behind the figure
  shadow: string;  // colour shadows fall into (multiply)
  ink: string;     // outline colour (tinted, never pure black)
  fog: string;     // atmospheric fog near the ground
  side: -1 | 1;
}

export const LIGHT: Record<OriginId, LightRig> = {
  sindicato:      { key: '#ffd2a0', rim: '#ff5a3c', back: '#ff7a4a', shadow: '#3a0a22', ink: '#25060f', fog: '#5a1420', side: 1 },
  imperio:        { key: '#fff0c4', rim: '#ffd06a', back: '#ffe9a8', shadow: '#0d1a4a', ink: '#0a1030', fog: '#1d2f74', side: -1 },
  submundo:       { key: '#c8fff0', rim: '#35e0c0', back: '#1fae96', shadow: '#021c1a', ink: '#03140f', fog: '#0a3a32', side: -1 },
  'projeto-zero': { key: '#ffffff', rim: '#7ae4ff', back: '#b8f2ff', shadow: '#0a2a3c', ink: '#061a24', fog: '#7fd8ee', side: 1 },
  selvagens:      { key: '#ffe7a0', rim: '#ffb43a', back: '#ffc95a', shadow: '#2a1404', ink: '#1e0f03', fog: '#5a3a0c', side: -1 },
  abismo:         { key: '#d9c8ff', rim: '#a47bff', back: '#6a4aff', shadow: '#0a0430', ink: '#0b0420', fog: '#2a1470', side: 1 },
  // official origins — provisional rigs derived from the RIFTBORN palettes (used only by the placeholder scenes)
  'ordem-do-eclipse': { key: '#ffd0d4', rim: '#ff4a5e', back: '#d42a43', shadow: '#1a0508', ink: '#120306', fog: '#4a0c16', side: 1 },
  vertice:          { key: '#fff0c4', rim: '#ffd27a', back: '#d8a84c', shadow: '#1d1306', ink: '#140d04', fog: '#4a3410', side: -1 },
  ferrum:           { key: '#ffe2c4', rim: '#ff9a4a', back: '#e57b2c', shadow: '#1e0f04', ink: '#140a03', fog: '#4e2a0c', side: 1 },
  'coroa-partida':  { key: '#eef3ff', rim: '#7aa2ff', back: '#5a86ea', shadow: '#08112a', ink: '#060c1e', fog: '#1d2f74', side: -1 },
  instinto:         { key: '#eaffd8', rim: '#7ee05e', back: '#5fb84b', shadow: '#07180a', ink: '#051006', fog: '#1c4a18', side: -1 },
  veu:              { key: '#efe2ff', rim: '#b98aff', back: '#a065f2', shadow: '#140726', ink: '#0d0419', fog: '#341664', side: 1 },
  desvio:           { key: '#dcfcff', rim: '#4ae4f2', back: '#26c7d9', shadow: '#032024', ink: '#021518', fog: '#0a4048', side: -1 },
};
