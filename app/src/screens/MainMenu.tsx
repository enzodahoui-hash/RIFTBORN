/**
 * RIFTBORN main menu — V3 layered composition after the approved reference 01 (docs/art/referencias/v3/).
 * Built from real layers: individual arena backdrop (V3), animated storm/motes, the seven mythic Full Arts with
 * feathered masks and depth (config/menuComposition.ts, Zed centre), the logo blended without its rectangle,
 * illustrated mode banners, live side panels and the seven origin emblems. Nothing from the mockup is copied as data
 * (no balances, level, player name, chat lines or event titles): every number shown comes from a local store.
 * Unavailable modes are shown disabled with the reason; territorial wars stay off (GDD §12).
 */
import { useRef } from 'preact/hooks';
import { Icon } from '@/art/icons';
import { RiftGlyph } from '@/art/riftGlyphs';
import { BRAND } from '@/config/brand';
import { RIFT_ORIGINS, RIFT_ORIGIN_ORDER, riftArt, riftSrcSet, type RiftOriginId } from '@/config/riftborn';
import { resolveMenuComposition } from '@/config/menuComposition';
import { arenaByOrigin, rankEmblem, relicArt, sceneArt } from '@/config/assetCatalog';
import { RIFT_CANDIDATES } from '@/assets/riftborn.generated';
import { useFx } from '@/state/fx';
import { audio } from '@/audio/engine';
import { useEcon } from '@/econ-client/useEcon';
import { ME } from '@/econ-client/host';
import { useStore } from '@/state/store';
import { metaStore } from '@/meta-client/store';
import { META_CONFIG } from '@/meta/config';
import { tierFromXp } from '@/meta/pass';
import { seasonAt } from '@/meta/seasons';

interface Mode { key: string; label: string; sub: string; href?: string; art?: string; emblem?: string; off?: string }

export function MainMenu() {
  const s = useEcon();
  const meta = useStore(metaStore);
  const fx = useFx();
  const root = useRef<HTMLElement>(null);
  const { composition: comp, slots } = resolveMenuComposition(RIFT_CANDIDATES);
  const logo = sceneArt('logo');
  const backdrop = arenaByOrigin('veu');
  const season = seasonAt(Date.now());
  const tier = tierFromXp(meta.pass.xp);
  const perTier = META_CONFIG.pass.xpPerTier;
  const tierPct = tier >= META_CONFIG.pass.tiers ? 100 : Math.round(((meta.pass.xp % perTier) / perTier) * 100);
  const relics = Object.values(s.relics).filter((r) => r.owner === ME && !r.opened).length;
  const frags = Object.values(s.cosmetics).filter((c) => c.owner === ME && !c.destroyed && c.kind === 'skinFragment').length;
  const units = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed).length;
  const auctions = Object.values(s.auctions).filter((a) => a.status === 'open').length;
  const relicL = relicArt('lendario'), relicE = relicArt('eclipse');
  const art = (o: string) => arenaByOrigin(o)?.src;

  const modes: Mode[] = [
    { key: 'arena', label: 'Arena', sub: 'NPC, casual e ranqueada', href: '#/battle', art: art('ordem-do-eclipse') },
    { key: 'ranked', label: 'Ranking e torneios', sub: 'Ranqueada online e torneios', href: '#/ranking', art: art('ferrum'), emblem: rankEmblem('mestre')?.src },
    { key: 'campaign', label: 'Campanha', sub: 'Capítulos e chefões', href: '#/campaign', art: sceneArt('map')?.src },
    { key: 'map', label: 'Mapa das Origens', sub: '7 regiões', href: '#/map', art: art('instinto') },
    { key: 'clans', label: 'Clãs', sub: 'Missões e chat da equipe', href: '#/clans', art: art('coroa-partida') },
  ];
  const rooms = [
    { key: 'relics', label: 'Câmara dos Relicários', href: '#/relics', icon: 'relic', status: relics ? `${relics} guardado(s)` : 'Nenhum guardado' },
    { key: 'workshop', label: 'Oficina', href: '#/workshop', icon: 'forge', status: `${frags} fragmento(s)` },
    { key: 'market', label: 'Mercado', href: '#/market', icon: 'market', status: `${auctions} leilão(ões)` },
    { key: 'gallery', label: 'Coleção', href: '#/collection', icon: 'collection', status: `${units} unidade(s)` },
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
      {/* layer 0 — environment */}
      <div class="rmenu__env" aria-hidden="true">
        {backdrop && <img class="rmenu__backdrop" src={backdrop.src} width={backdrop.width} height={backdrop.height} alt="" decoding="async" fetchpriority="low" draggable={false} />}
        <span class="rmenu__storm" /><span class="rmenu__bolt rmenu__bolt--l" /><span class="rmenu__bolt rmenu__bolt--r" />
        <span class="rmenu__motes" /><span class="rmenu__vignette" />
      </div>

      {/* layer 1 — brand */}
      <header class="rmenu__brand">
        {logo
          ? <h1 id="rmenu-title" class="rmenu__title rmenu__title--logo" title={BRAND.status}>
              {/* provisional crop: blended (screen) so its black rectangle disappears; never wider than native; baked slogan clipped */}
              <span class="rmenu__logo" style={`--logo-w:${logo.width}px;--logo-ar:${logo.width}/${logo.height}`}><img src={logo.src} width={logo.width} height={logo.height} alt={BRAND.name} decoding="async" draggable={false} /></span>
            </h1>
          : <h1 id="rmenu-title" class="rmenu__title">{BRAND.name}</h1>}
        <p class="rmenu__slogan"><span lang="pt-BR">{BRAND.sloganPt}</span><span class="sr-only"> — {BRAND.slogan}</span></p>
      </header>

      {/* layer 2 — mythic group */}
      <div class="rmenu__stage">
        <div class={`rmenu__heroes rmenu__heroes--${slots.length}`} data-composition={comp.id} aria-label={`Personagens em destaque: ${comp.label}`}>
          {slots.map(({ pos, character: c, artPending }) => {
            const center = pos === 'center'; const back = pos.startsWith('back'); const o = RIFT_ORIGINS[c.origin as RiftOriginId]; const src = riftArt(c, 960);
            return (
              <figure key={c.id} class={`rmenu__hero rmenu__hero--${pos}`} data-hero={c.id} data-pending={artPending ? '1' : undefined} style={o ? `--hero-glow:${o.primary}` : undefined}>
                {!artPending && src
                  ? <img src={src} srcSet={riftSrcSet(c)} sizes={center ? '(max-width: 700px) 60vw, 30vw' : back ? '(max-width: 700px) 30vw, 18vw' : '(max-width: 700px) 40vw, 22vw'}
                      alt={`${c.name}, ${o?.name ?? c.origin}`} loading="eager" fetchpriority={center ? 'high' : 'low'} decoding="async" draggable={false} width={c.art!.width} height={c.art!.height} />
                  : <div class="rmenu__hero-pending" role="img" aria-label={`${c.name}: arte pendente`}>
                      <span class="rmenu__silhouette" aria-hidden="true" />
                      <RiftGlyph origin={c.origin as RiftOriginId} size={44} vector />
                      <span class="rmenu__pending-name">{c.name.split(/ — |, /)[0]}<small>Full Art pendente</small></span>
                    </div>}
                <figcaption>{c.name}</figcaption>
              </figure>);
          })}
        </div>
        <a class="rmenu__play" href="#/battle" onClick={() => audio.sfx('nav')} onMouseEnter={() => audio.sfx('hover')}>
          <span class="rmenu__gem" aria-hidden="true" /><Icon name="battle" size={34} /><span><b>Jogar</b><small>Arena · partida contra NPC</small></span><span class="rmenu__gem" aria-hidden="true" />
        </a>
      </div>

      {/* layer 3 — illustrated modes */}
      <nav class="rmenu__modes" aria-label="Modos de jogo">
        {modes.map((m) => {
          const style = m.art ? `--mode-art:url("${m.art}")` : undefined;
          const body = <>{m.emblem && <img class="rmenu__mode-emblem" src={m.emblem} alt="" aria-hidden="true" loading="lazy" decoding="async" />}<b>{m.label}</b><small>{m.sub}</small></>;
          return m.off
            ? <span key={m.key} class="rmenu__mode is-off" data-mode={m.key} style={style} aria-disabled="true" title={m.off}>{body}<em class="sr-only">{m.off}</em></span>
            : <a key={m.key} class="rmenu__mode" data-mode={m.key} style={style} href={m.href} onClick={() => audio.sfx('nav')}>{body}</a>;
        })}
      </nav>

      {/* layer 4 — live panels (real data only) */}
      <aside class="rmenu__side" aria-label="Destaques">
        <a class="rmenu__panel rmenu__panel--pass" href="#/pass">
          <span class="rmenu__panel-k">Passe de Temporada</span>
          <b>Temporada {season.number}: {season.name}</b>
          <span class="rmenu__bar" role="progressbar" aria-label="Progresso do nível atual do passe" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tierPct}><i style={`width:${tierPct}%`} /></span>
          <small>Nível {tier}/{META_CONFIG.pass.tiers} · {season.daysLeft} dia(s) restantes · só cosméticos</small>
          <span class="rmenu__tier" aria-hidden="true">{tier}</span>
        </a>
        <a class="rmenu__panel rmenu__panel--event" href="#/story">
          <span class="rmenu__panel-k">Temporada atual · dia {season.day}/{season.lengthDays}</span>
          <b>Eventos e votações</b>
          <small>Calendário local de demonstração</small><span class="tag">demo</span>
        </a>
        <a class="rmenu__panel rmenu__panel--relic" href="#/relics">
          <span class="rmenu__panel-k">Relicários</span>
          <b>{relics ? `${relics} esperando abertura` : 'Câmara dos Relicários'}</b>
          <small>Chances públicas · sem chaves</small>
          <span class="rmenu__relic-art" aria-hidden="true">
            {relicE && <img src={relicE.src} width={relicE.width} height={relicE.height} alt="" loading="lazy" decoding="async" />}
            {relicL && <img src={relicL.src} width={relicL.width} height={relicL.height} alt="" loading="lazy" decoding="async" />}
          </span>
        </a>
      </aside>

      <nav class="rmenu__rooms" aria-label="Ambientes da sede">
        {rooms.map((r) => <a key={r.key} class={`rmenu__room hs-${r.key}`} href={r.href} onClick={() => audio.sfx('nav')}><Icon name={r.icon} size={20} /><span><b>{r.label}</b><small>{r.status}</small></span></a>)}
      </nav>

      <footer class="rmenu__factions" aria-label="Origens de RIFTBORN">
        <span class="rmenu__factions-k">Origens de Riftborn</span>
        <ul>{RIFT_ORIGIN_ORDER.map((id) => (
          <li key={id}><a href={`#/map/${id}`} title={`${RIFT_ORIGINS[id].name} — ${RIFT_ORIGINS[id].theme}`} style={`--o:${RIFT_ORIGINS[id].primary}`}>
            <RiftGlyph origin={id} size={40} /><span>{RIFT_ORIGINS[id].name}</span></a></li>))}
        </ul>
      </footer>
    </section>
  );
}
