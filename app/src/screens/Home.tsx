import { useMemo } from 'preact/hooks';
import { Btn, DemoTag, Meter } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { DEMO_UNITS, isDiscovered, charOf } from '@/demo/units';
import { CHAPTERS, MISSIONS, NEWS, TIMELINE } from '@/demo/world';
import { Emblem } from '@/art/emblems';
import { OriginSymbol } from '@/art/emblems';
import { ORIGINS, RARITIES } from '@/config/universe';
import { profileStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { CHARACTERS } from '@/demo/characters';

export default function Home() {
  const p = useStore(profileStore);
  const hero = useMemo(() => toCardView(DEMO_UNITS.find(u => u.cosmetic.finish === 'prisma' && u.characterId === 'o-exilado') ?? DEMO_UNITS.find(u => RARITIES[charOf(u).rarity].tier >= 5)!), []);
  const highlights = useMemo(() => [...DEMO_UNITS].sort((a, b) => RARITIES[charOf(b).rarity].tier - RARITIES[charOf(a).rarity].tier || (b.cosmetic.limited ? 1 : 0) - (a.cosmetic.limited ? 1 : 0)).slice(0, 6).map(toCardView), []);
  const chapter = CHAPTERS.find(c => c.status === 'atual')!;
  const done = chapter.objectives.filter(o => o.done).length;
  const found = CHARACTERS.filter(c => isDiscovered(c.id)).length;
  const live = TIMELINE.find(t => t.status === 'atual')!;
  const hot = ORIGINS[hero.origin];
  return (
    <div class="screen screen--bleed home">
      <section class="hero" style={`--o1:${hot.primary};--o2:${hot.glow};--odark:${hot.dark}`}>
        <div class="hero__bg" aria-hidden="true"><span class="hero__sun" /><span class="hero__grid" /></div>
        <div class="hero__copy">
          <div class="eyebrow">Cinzaluz · {live.date}</div>
          <h1 class="display hero__title">{live.title}</h1>
          <p class="hero__text">{live.text}</p>
          <div class="row row--wrap">
            <Btn size="lg" class="btn--cta" icon="battle" href="#/battle">Ir para a arena</Btn>
            <Btn size="lg" variant="secondary" icon="campaign" href="#/campaign">Continuar campanha</Btn>
          </div>
          <div class="hero__org"><span class="hero__emb"><Emblem index={p.emblem} size={44} primary={p.primary} secondary="#0b0912" /></span><div><b>{p.orgName}</b><span class="small muted">Líder {p.leaderName} · Nível {p.level}</span></div></div>
        </div>
        <div class="hero__card"><Card view={hero} variant="cinematic" /><span class="hero__cap eyebrow">Destaque da vitrine <DemoTag /></span></div>
      </section>

      <div class="home__grid">
        <section class="panel panel--glass home__camp">
          <h2 class="panel__title">Campanha</h2>
          <div class="eyebrow">Capítulo {chapter.n}</div><h3 class="display">{chapter.title}</h3>
          <p class="small muted">{chapter.blurb}</p>
          <Meter v={(done / chapter.objectives.length) * 100} />
          <p class="small">{done}/{chapter.objectives.length} objetivos</p>
          <Btn size="sm" variant="secondary" href="#/campaign" icon="chevron">Abrir capítulo</Btn>
        </section>
        <section class="panel panel--glass">
          <h2 class="panel__title">Missões <DemoTag /></h2>
          <ul class="list">{MISSIONS.slice(0, 3).map(m => <li key={m.id}><div class="row"><b class="grow">{m.title}</b><span class="num small">{m.progress}/{m.goal}</span></div><Meter v={(m.progress / m.goal) * 100} thin /></li>)}</ul>
          <Btn size="sm" variant="ghost" href="#/missions">Ver todas</Btn>
        </section>
        <section class="panel panel--glass">
          <h2 class="panel__title">Notícias da cidade</h2>
          <ul class="list">{NEWS.map(n => <li key={n.id}><span class="tag">{n.tag}</span><b>{n.title}</b><span class="small muted">{n.text}</span></li>)}</ul>
        </section>
        <section class="panel panel--glass">
          <h2 class="panel__title">Coleção</h2>
          <div class="stat-row"><div><b class="display">{DEMO_UNITS.length}</b><span class="small muted">cartas</span></div><div><b class="display">{found}/{CHARACTERS.length}</b><span class="small muted">personagens</span></div></div>
          <div class="origins-row">{Object.values(ORIGINS).map(o => <span key={o.id} title={o.name} style={`color:${o.primary}`}><OriginSymbol origin={o.id} size={26} color={o.primary} /></span>)}</div>
          <Btn size="sm" variant="secondary" href="#/collection" icon="collection">Abrir coleção</Btn>
        </section>
      </div>

      <section class="home__shelf">
        <div class="row" style="margin-bottom:12px"><h2 class="display grow">Destaques da coleção</h2><Btn size="sm" variant="ghost" href="#/collection">Ver tudo</Btn></div>
        <div class="shelf">{highlights.map(v => <a key={v.key} class="shelf__item" href={`#/inspect/${v.key}`} aria-label={`Inspecionar ${v.name}`}><Card view={v} variant="compact" /></a>)}</div>
      </section>
    </div>
  );
}
