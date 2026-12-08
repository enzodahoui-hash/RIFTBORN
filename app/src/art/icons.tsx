import type { JSX } from 'preact';

/** Custom icon set (24px grid, 2px stroke). Original drawings — no emoji, no external pack. */
const P: Record<string, JSX.Element> = {
  home: <><path d="M3 11 12 3l9 8" /><path d="M5 10v10h5v-6h4v6h5V10" /></>,
  battle: <><path d="M4 4l9 9M20 4l-9 9" /><path d="M3 21l5-5M21 21l-5-5" /><path d="M6.5 13.5l4 4M17.5 13.5l-4 4" /></>,
  collection: <><rect x="4" y="3" width="11" height="16" rx="2" /><path d="M8 21h10a2 2 0 0 0 2-2V8" /><path d="M7 8h5M7 12h5" /></>,
  decks: <><rect x="3" y="7" width="12" height="14" rx="2" /><path d="M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /></>,
  market: <><path d="M3 9l2-5h14l2 5" /><path d="M4 9v11h16V9" /><path d="M3 9c0 2 2 3 3 3s3-1 3-3c0 2 2 3 3 3s3-1 3-3c0 2 2 3 3 3s3-1 3-3" /></>,
  recruit: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7" /><path d="M19 3v4M17 5h4" /></>,
  campaign: <><path d="M5 21V4" /><path d="M5 5c4-2 6 2 10 0s4-1 4-1v9s0 0-4 1-6-2-10 0" /></>,
  missions: <><path d="M9 4h6l1 2h3v15H5V6h3z" /><path d="M9 13l2 2 4-4" /></>,
  ranking: <><path d="M7 21V12M12 21V4M17 21v-6" /><path d="M4 21h16" /></>,
  story: <><path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z" /><path d="M12 6v14" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M5 21c0-4 3-7 7-7s7 3 7 7" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  coin: <><circle cx="12" cy="12" r="9" /><path d="M9 9.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.2c0 3-6 1.8-6 4.8 0 1.2 1.3 2 3 2s3-1 3-2.5M12 5.5v2M12 16.5v2" /></>,
  gem: <><path d="M6 3h12l4 6-10 12L2 9z" /><path d="M2 9h20M9 3l-2 6 5 12 5-12-2-6" /></>,
  energy: <><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></>,
  life: <><path d="M12 21s-8-5.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.5-8 11-8 11z" /></>,
  star: <><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" /></>,
  shield: <><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" /></>,
  fury: <><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  unlock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 7.5-2" /></>,
  heart: <><path d="M12 20s-7.5-4.8-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.2-7.5 10-7.5 10z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></>,
  filter: <><path d="M3 5h18l-7 8v6l-4 2v-8z" /></>,
  close: <><path d="M5 5l14 14M19 5L5 19" /></>,
  check: <><path d="M4 12l5 5L20 6" /></>,
  sound: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /></>,
  mute: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 9l5 6M22 9l-5 6" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  map: <><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>,
  swap: <><path d="M4 8h14l-3-3M20 16H6l3 3" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  minus: <><path d="M5 12h14" /></>,
  sort: <><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  stack: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>,
  compare: <><rect x="3" y="4" width="8" height="16" rx="1.5" /><rect x="13" y="4" width="8" height="16" rx="1.5" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  more: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  play: <><path d="M7 4l13 8-13 8z" /></>,
  pause: <><path d="M8 4v16M16 4v16" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4" /></>,
  bell: <><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" /><path d="M10 21h4" /></>,
  flask: <><path d="M9 3h6M10 3v6L4 20h16l-6-11V3" /><path d="M7 15h10" /></>,
  trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8" /></>,
  vote: <><rect x="4" y="9" width="16" height="11" rx="1" /><path d="M8 9V5l8 0v4M9 14l2 2 4-4" /></>,
  scroll: <><path d="M6 4h12a2 2 0 0 1 2 2v12H8a2 2 0 0 1-2-2z" /><path d="M6 4a2 2 0 0 0-2 2v2h2M8 18a2 2 0 0 1-4 0M10 9h7M10 13h5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" /></>,
  gavel: <><path d="M14 4l6 6-3 3-6-6zM12 10L4 18l2 2 8-8M3 21h8" /></>,
  rotate: <><path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5" /></>,
  zoom: <><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21M8 11h6M11 8v6" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  sparkle: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  back: <><path d="M15 5l-7 7 7 7" /></>,
  chevron: <><path d="M9 5l7 7-7 7" /></>,
  flag: <><path d="M5 21V4M5 4h13l-3 4 3 4H5" /></>,
  skull: <><path d="M12 3a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V21h10v-4.5c1.500-1 3-2.500 3-5.500a8 8 0 0 0-8-8z" /><circle cx="9" cy="11" r="1.600" /><circle cx="15" cy="11" r="1.600" /></>,
  bag: <><path d="M5 8h14l1 13H4z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M5 21c0-4 3-7 7-7s7 3 7 7" /></>,
};

export type IconName = keyof typeof P;
export function Icon({ name, size = 20, class: cls, title }: { name: string; size?: number; class?: string; title?: string }) {
  const g = P[name];
  return (
    <svg class={`icon ${cls ?? ''}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : 'true'} focusable="false">
      {g ?? null}
    </svg>
  );
}
