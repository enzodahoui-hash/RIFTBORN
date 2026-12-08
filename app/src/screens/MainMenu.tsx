/**
 * RIFTBORN main menu — rebuilt from the approved reference (docs/art/referencias/menu-principal.webp) with real
 * components and data. Nothing from the mockup is copied as data (no balances, level, old title or chat lines).
 * Unavailable modes are shown disabled with the reason; territorial wars stay off (GDD §12).
 */
import { useRef } from 'preact/hooks';
import { Icon } from '@/art/icons';
import { RiftGlyph } from '@/art/riftGlyphs';
import { BRAND } from '@/config/brand';
import { MENU_FEATURED, RIFT_ORIGINS, RIFT_ORIGIN_ORDER, riftArt, riftById, riftSrcSet } from '@/config/riftborn';
import { TIMELINE } from '@/demo/world';
import { useFx } from '@/state/fx';
import { audio } from '@/audio/engine';
import { useEcon } from '@/econ-client/useEcon';
import { ME } from '@/econ-client/host';

interface Mode { key: string; label: string; sub: string; href?: string; icon: string; off?: string }
const MODES: Mode[] = [
  { key: 'arena', label: 'Arena', sub: 'Duelo contra NPC', href: '#/battle', icon: 'battle' },
  { key: 'campaign', label: 'Campanha', sub: 'Capítulos e chefões', href: '#/campaign', icon: 'campaign' },
  { key: 'ranked', label: 'Duelo Ranqueado', sub: 'Indisponível', icon: 'ranking', off: 'Requer multiplayer online, ainda não implementado.' },
  { key: 'clans', label: 'Clãs', sub: 'Em breve', icon: 'flag', off: 'Clãs básicos previstos para o lançamento; guerras territoriais só em expansão.' },
];

export function MainMenu() {
  const s = useEcon();
  const fx = useFx();
  const root = useRef<HTMLElement>(null);
  const live = TIMELINE.find((t) => t.status === 'atual')!;
  const heroes = MENU_FEATURED.map(riftById).filter((c) => c && riftArt(c));
  const relics = Object.values(s.relics).filter((r) => r.owner === ME && !r.opened).length;
  const frags = Object.values(s.cosmetics).filter((c) => c.owner === ME && !c.destroyed && c.kind === 'skinFragment').length;
  const units = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed).length;
  const auctions = Object.values(s.auctions).filter((a) => a.status === 'open').length;
  const rooms = [
    { key: 'relics', label: 'Câmara dos Relicários', href: '#/relics', icon: 'relic', status: relics ? `${relics} guardado(s)` : 'Nenhum guardado' },
    { key: 'workshop', label: 'Oficina', href: '#/workshop', icon: 'forge', status: `${frags} fragmento(s)` },
    { key: 'market', label: 'Mercado', href: '#/market', icon: 'market', status: `${auctions} leilão(ões)` },
    { key: 'gallery', label: 'Galeria', href: '#/gallery', icon: 'gallery', status: `${units} unidade(s)` },
    { key: 'decks', label: 'Decks', href: '#/decks', icon: 'decks', status: 'Montar e validar' },
  ];
  const onMove = (e: PointerEvent) => {
    if (!fx.parallax || !root.current) return;
    const r = root.current.getBoundingClientRect();
    root.current.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    root.current.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  return (
    <section ref={root} class={`rmenu ${fx.animate ? 'is-alive' : ''}`} onPointerMove={onMove as unknown as (e: Event) => void} aria-labelledby="rmenu-title">
      <div class="rmenu__bg" aria-hidden="true"><span class="rmenu__sky" /><span class="rmenu__moon" /><span class="rmenu__city" /><span class="rmenu__mist" /><span class="rmenu__motes" /></div>

      <header class="rmenu__brand">
        <h1 id="rmenu-title" class="rmenu__title" title={BRAND.status}>{BRAND.name}</h1>
        <p class="rmenu__slogan">{BRAND.slogan} <span aria-hidden="true">·</span> <span lang="pt-BR">{BRAND.sloganPt}</span></p>
      </header>

      <div class="rmenu__heroes" aria-label="Personagens em destaque: Ordem do Eclipse">
        {heroes.map((c, i) => (
          <figure key={c!.id} class={`rmenu__hero rmenu__hero--${['l', 'c', 'r'][i]}`}>
            <img src={riftArt(c!, 960)!} srcSet={riftSrcSet(c!)} sizes={i === 1 ? '(max-width: 700px) 70vw, 34vw' : '(max-width: 700px) 40vw, 26vw'}
              alt={`${c!.name}, ${RIFT_ORIGINS['ordem-do-eclipse'].name}`} loading="eager" fetchpriority={i === 1 ? 'high' : 'low'} decoding="async" draggable={false} width={c!.art!.width} height={c!.art!.height} />
            <figcaption>{c!.name}</figcaption>
          </figure>))}
      </div>

      <div class="rmenu__center">
        <a class="rmenu__play" href="#/battle" onClick={() => audio.sfx('nav')} onMouseEnter={() => audio.sfx('hover')}>
          <Icon name="battle" size={30} /><span><b>Jogar</b><small>Arena · partida contra NPC</small></span>
        </a>
        <nav class="rmenu__modes" aria-label="Modos de jogo">
          {MODES.map((m) => m.off
            ? <span key={m.key} class="rmenu__mode is-off" aria-disabled="true" title={m.off}><Icon name={m.icon} size={26} /><b>{m.label}</b><small>{m.sub}</small><em class="sr-only">{m.off}</em></span>
            : <a key={m.key} class="rmenu__mode" href={m.href} onClick={() => audio.sfx('nav')}><Icon name={m.icon} size={26} /><b>{m.label}</b><small>{m.sub}</small></a>)}
        </nav>
      </div>

      <aside class="rmenu__side" aria-label="Destaques">
        <div class="rmenu__panel is-soon"><span class="rmenu__panel-k">Passe de Temporada</span><b>Em definição</b><small>Trilha gratuita e premium só cosmética (GDD §11). Sem progresso fictício.</small></div>
        <a class="rmenu__panel" href="#/story"><span class="rmenu__panel-k">Evento atual · {live.date}</span><b>{live.title}</b><small>{live.text}</small><span class="tag">demo</span></a>
        <a class="rmenu__panel" href="#/relics"><span class="rmenu__panel-k">Relicários</span><b>{relics ? `${relics} esperando abertura` : 'Câmara dos Relicários'}</b><small>Chances públicas · sem chaves · economia local de demonstração</small></a>
      </aside>

      <nav class="rmenu__rooms" aria-label="Ambientes da sede">
        {rooms.map((r) => <a key={r.key} class={`rmenu__room hotspot hs-${r.key}`} href={r.href} onClick={() => audio.sfx('nav')}><Icon name={r.icon} size={20} /><span><b>{r.label}</b><small>{r.status}</small></span></a>)}
      </nav>

      <footer class="rmenu__factions" aria-label="Origens do jogo">
        <span class="rmenu__factions-k">Origens</span>
        <ul>{RIFT_ORIGIN_ORDER.map((id) => <li key={id} title={`${RIFT_ORIGINS[id].name} — ${RIFT_ORIGINS[id].theme}`}><RiftGlyph origin={id} size={28} /><span class="sr-only">{RIFT_ORIGINS[id].name}</span></li>)}</ul>
      </footer>
    </section>
  );
}
