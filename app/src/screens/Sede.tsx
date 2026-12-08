/**
 * SEDE — navigable HQ scene (main menu). Structure and behaviour are final-ready; art is catalog placeholder.
 * Scene + featured character are chosen from SEDE_STATES by the current narrative event, so events can swap them
 * without code changes (data only).
 */
import { useMemo, useRef } from 'preact/hooks';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { DEMO_UNITS } from '@/demo/units';
import { TIMELINE } from '@/demo/world';
import { ORIGINS } from '@/config/universe';
import { Icon } from '@/art/icons';
import { useFx } from '@/state/fx';
import { audio } from '@/audio/engine';
import { AssetImg } from '@/econ-client/ui';
import { useEcon } from '@/econ-client/useEcon';
import { ME } from '@/econ-client/host';

interface SedeState { eventId: string; sceneAsset: string; featured: { characterId: string; finish?: string }; mood: 'brasa' | 'eclipse' | 'aurora' }
/** Data-driven: narrative event → scene configuration. */
export const SEDE_STATES: SedeState[] = [
  { eventId: 'default', sceneAsset: 'scene.sede', featured: { characterId: 'o-exilado', finish: 'prisma' }, mood: 'brasa' },
  { eventId: 'ev-eclipse', sceneAsset: 'scene.sede', featured: { characterId: 'nyx' }, mood: 'eclipse' },
];

interface Spot { key: string; label: string; href: string; icon: string; x: number; y: number; status?: string; accent: string }
export function Sede() {
  const s = useEcon();
  const fx = useFx();
  const root = useRef<HTMLElement>(null);
  const live = TIMELINE.find((t) => t.status === 'atual')!;
  const st = SEDE_STATES.find((x) => x.eventId === live.id) ?? SEDE_STATES[0];
  const hero = useMemo(() => toCardView(DEMO_UNITS.find((u) => u.characterId === st.featured.characterId && (!st.featured.finish || u.cosmetic.finish === st.featured.finish)) ?? DEMO_UNITS.find((u) => u.characterId === st.featured.characterId) ?? DEMO_UNITS[0]), [st.eventId]);
  const o = ORIGINS[hero.origin];
  const relics = Object.values(s.relics).filter((r) => r.owner === ME && !r.opened).length;
  const frags = Object.values(s.cosmetics).filter((c) => c.owner === ME && !c.destroyed && c.kind === 'skinFragment').length;
  const units = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed).length;
  const auctions = Object.values(s.auctions).filter((a) => a.status === 'open').length;
  const spots: Spot[] = [
    { key: 'battle', label: 'Arena', href: '#/battle', icon: 'battle', x: 88, y: 20, status: 'Partida contra NPC', accent: '#ff6a4a' },
    { key: 'relics', label: 'Câmara dos Relicários', href: '#/relics', icon: 'relic', x: 9, y: 56, status: relics ? `${relics} guardado(s)` : 'Nenhum guardado', accent: '#e0b04a' },
    { key: 'workshop', label: 'Oficina de Skins', href: '#/workshop', icon: 'forge', x: 88, y: 56, status: `${frags} fragmento(s)`, accent: '#7ae4ff' },
    { key: 'market', label: 'Mercado', href: '#/market', icon: 'market', x: 88, y: 74, status: `${auctions} leilão(ões) abertos`, accent: '#f1c768' },
    { key: 'gallery', label: 'Galeria da Coleção', href: '#/gallery', icon: 'gallery', x: 9, y: 73, status: `${units} unidade(s)`, accent: '#c08bff' },
    { key: 'campaign', label: 'Campanha', href: '#/campaign', icon: 'campaign', x: 9, y: 90, accent: '#9cc8ff' },
    { key: 'decks', label: 'Decks', href: '#/decks', icon: 'decks', x: 88, y: 38, accent: '#a6e8b6' },
  ];
  const onMove = (e: PointerEvent) => {
    if (!fx.parallax || !root.current) return;
    const r = root.current.getBoundingClientRect();
    root.current.style.setProperty('--px', String((e.clientX - r.left) / r.width - 0.5));
    root.current.style.setProperty('--py', String((e.clientY - r.top) / r.height - 0.5));
  };
  return (
    <section ref={root} class={`sede sede--${st.mood} ${fx.animate ? 'is-alive' : ''}`} style={`--o1:${o.primary};--o2:${o.glow}`} onPointerMove={onMove as unknown as (e: Event) => void} aria-label="Sede da organização">
      <div class="sede__layers" aria-hidden="true">
        <span class="sede__sky" /><AssetImg id={st.sceneAsset} alt="" class="sede__scene" decorative /><span class="sede__city" /><span class="sede__hall" /><span class="sede__rays" /><span class="sede__motes" /><span class="sede__fg" />
      </div>
      <div class="sede__copy">
        <div class="eyebrow">Sede · {live.date}</div>
        <h1 class="display sede__title">{live.title}</h1>
        <p class="sede__text">{live.text}</p>
      </div>
      <a class="sede__hero" href="#/collection" aria-label={`Personagem em destaque: ${hero.name}`} onClick={() => audio.sfx('nav')}><Card view={hero} variant="cinematic" /></a>
      <nav class="sede__spots" aria-label="Ambientes da sede">
        {spots.map((p) => (
          <a key={p.key} class={`hotspot hs-${p.key}`} href={p.href} style={`--x:${p.x}%;--y:${p.y}%;--a:${p.accent}`} onClick={() => audio.sfx('nav')} onMouseEnter={() => audio.sfx('hover')}>
            <span class="hotspot__ring"><Icon name={p.icon} size={22} /></span>
            <span class="hotspot__label"><b>{p.label}</b>{p.status && <small>{p.status}</small>}</span>
          </a>))}
      </nav>
    </section>
  );
}
