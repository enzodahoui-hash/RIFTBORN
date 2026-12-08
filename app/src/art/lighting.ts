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
};
