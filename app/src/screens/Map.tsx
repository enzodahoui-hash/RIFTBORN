/**
 * World map (V3 reference 05 + addendum): Ilha das Sombras apart, seven regions navigated by menus.
 * There is no "map without UI" art yet (pending in the V3 package), so the board is COMPOSED from the seven
 * individual V3 arena backgrounds, cut into island shapes over a shared sea — never the reference image itself.
 * Progress is real (owned units vs official cast); regions without an official cast say so.
 */
import { RiftGlyph } from '@/art/riftGlyphs';
import { Icon } from '@/art/icons';
import { RIFT_ORIGINS, type RiftOriginId } from '@/config/riftborn';
import { arenaByOrigin } from '@/config/assetCatalog';
import { CHARACTERS } from '@/demo/characters';
import { useEcon } from '@/econ-client/useEcon';
import { ME } from '@/econ-client/host';
import { REGION_LAYOUT, regionProgress, worldProgress, type RegionProgress } from '@/meta/world';
import { seasonAt } from '@/meta/seasons';
import { audio } from '@/audio/engine';

export default function MapScreen({ params }: { params: string[] }) {
  const s = useEcon();
  const regions = regionProgress(CHARACTERS, Object.values(s.units), ME);
  const world = worldProgress(regions);
  const sel = regions.find((r) => r.origin === params[0]) ?? null;
  const season = seasonAt(Date.now());
  const label = (r: RegionProgress) => r.castPending ? 'Elenco oficial pendente' : `${r.discovered}/${r.castSize} personagens descobertos`;

  return (
    <div class="wmap">
      <nav class="wmap__tabs" aria-label="Seções do mundo">
        <a href="#/map" aria-current={sel ? undefined : 'page'}>Mapa do mundo</a>
        <a href="#/campaign">Campanha</a>
        <a href="#/story">Eventos</a>
      </nav>

      <div class="wmap__board" role="group" aria-label="Mapa das origens: sete regiões">
        <span class="wmap__sea" aria-hidden="true" />
        <span class="wmap__compass" aria-hidden="true"><b>N</b><b>L</b><b>S</b><b>O</b></span>
        {regions.map((r) => {
          const L = REGION_LAYOUT[r.origin]; const o = RIFT_ORIGINS[r.origin as RiftOriginId]; const bg = arenaByOrigin(r.origin);
          return (
            <a key={r.origin} class={`wmap__region ${L.island ? 'is-island' : ''} ${sel?.origin === r.origin ? 'is-on' : ''}`} data-region={r.origin}
              href={`#/map/${r.origin}`} onClick={() => audio.sfx('nav')} aria-current={sel?.origin === r.origin ? 'location' : undefined}
              style={`left:${L.x}%;top:${L.y}%;width:${L.w}%;--o:${o.primary};--oa:${o.accent}`}>
              <span class="wmap__land" aria-hidden="true">{bg && <img src={bg.src} width={bg.width} height={bg.height} alt="" loading="lazy" decoding="async" draggable={false} />}</span>
              <span class="wmap__plaque">
                <span class="wmap__seal"><RiftGlyph origin={r.origin as RiftOriginId} size={34} /></span>
                <span><b>{o.name}</b><small>{L.island ? 'Ilha das Sombras' : o.theme}</small><em>{label(r)}</em></span>
              </span>
            </a>);
        })}
      </div>

      {sel && <RegionPanel r={sel} />}

      <footer class="wmap__bar">
        <a class="wmap__season" href="#/story"><span>Temporada {season.number}</span><b>{season.name}</b></a>
        <div class="wmap__progress">
          <span class="wmap__k"><Icon name="map" size={18} /> Progresso do mundo</span>
          {world.pct === null ? <small>Sem elenco oficial</small> : <>
            <span class="wmap__bar-track" role="progressbar" aria-label="Personagens oficiais descobertos" aria-valuemin={0} aria-valuemax={100} aria-valuenow={world.pct}><i style={`width:${world.pct}%`} /></span>
            <small>{world.pct}% · {world.discovered}/{world.total} personagens oficiais</small></>}
        </div>
        <div class="wmap__count"><b>7 origens</b><small>7 regiões · {world.total} personagens jogáveis</small></div>
        <a class="wmap__explore" href={sel ? '#/battle' : `#/map/${regions[0].origin}`}><Icon name="battle" size={24} /><span>{sel ? 'Batalhar' : 'Explorar'}</span></a>
      </footer>
    </div>
  );
}

function RegionPanel({ r }: { r: RegionProgress }) {
  const o = RIFT_ORIGINS[r.origin as RiftOriginId]; const bg = arenaByOrigin(r.origin); const L = REGION_LAYOUT[r.origin];
  return (
    <section class="wmap__panel" aria-labelledby="wmap-region" style={`--o:${o.primary}`}>
      {bg && <img class="wmap__panel-bg" src={bg.src} width={bg.width} height={bg.height} alt="" aria-hidden="true" decoding="async" />}
      <div class="wmap__panel-body">
        <RiftGlyph origin={r.origin as RiftOriginId} size={56} />
        <h2 id="wmap-region">{o.name}</h2>
        <p>{L.island ? 'Ilha das Sombras — região separada do continente.' : o.theme}</p>
        <dl>
          <div><dt>Elenco oficial</dt><dd>{r.castPending ? 'pendente' : r.castSize}</dd></div>
          <div><dt>Descobertos</dt><dd>{r.castPending ? '—' : `${r.discovered} (${r.pct}%)`}</dd></div>
          <div><dt>Suas unidades</dt><dd>{r.units}</dd></div>
        </dl>
        {bg?.provisional && <p class="small muted">Fundo da arena: recorte provisório.</p>}
        <div class="wmap__actions">
          <a class="btn btn--secondary btn--sm" href="#/collection">Ver coleção</a>
          <a class="btn btn--sm" href="#/map">Voltar ao mapa</a>
        </div>
      </div>
    </section>);
}
