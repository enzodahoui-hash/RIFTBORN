import { useEffect, useMemo, useState } from 'preact/hooks';
import { Btn, DemoTag, Meter } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { makeUnit } from '@/demo/units';
import { useMyUnits, ownedCharacters } from '@/inventory/units';
import { CHAR_BY_ID } from '@/demo/characters';
import { NEWS, TIMELINE } from '@/demo/world';
import { questsStore, loadQuests } from '@/net/quests';
import { api } from '@/net/api';
import type { campaignView } from '@/meta/campaign';
import { Emblem } from '@/art/emblems';
import { OriginSymbol } from '@/art/emblems';
import { ORIGINS, RARITIES } from '@/config/universe';
import { profileStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { CHARACTERS } from '@/demo/characters';
import { MainMenu } from './MainMenu';

export default function Home() {
  const p = useStore(profileStore);
  const units = useMyUnits();
  const tier = (id: string) => RARITIES[CHAR_BY_ID[id].rarity].tier;
  const sorted = useMemo(() => [...units].sort((a, b) => tier(b.characterId) - tier(a.characterId)), [units]);
  const hero = useMemo(() => toCardView(sorted[0] ?? { ...makeUnit(CHAR_BY_ID.zed, 1, 0, true), demo: true }), [sorted]);
  const highlights = useMemo(() => sorted.slice(0, 6).map(toCardView), [sorted]);
  const { v: q } = useStore(questsStore);
  const [camp, setCamp] = useState<ReturnType<typeof campaignView> | null>(null);
  useEffect(() => { void loadQuests().catch(() => undefined); api<ReturnType<typeof campaignView>>('GET', '/api/campaign').then(setCamp).catch(() => undefined); }, []);
  const found = ownedCharacters().size;
  const live = TIMELINE.find(t => t.status === 'atual')!;
  const hot = ORIGINS[hero.origin];
  return (
    <div class="screen screen--bleed home">
      <MainMenu />

      <div class="home__grid">
        <section class="panel panel--glass home__camp" data-testid="home-campaign">
          <h2 class="panel__title">Campanha · Temporada 1</h2>
          {camp ? <><h3 class="display">A Primeira Ruptura</h3>
            <Meter v={(camp.totals.done / camp.totals.encounters) * 100} />
            <p class="small">{camp.totals.done}/{camp.totals.encounters} encontros · {camp.totals.chapters}/21 capítulos</p></> : <p class="small muted">Carregando do servidor…</p>}
          <Btn size="sm" variant="secondary" href="#/campaign" icon="chevron">Abrir campanha</Btn>
        </section>
        <section class="panel panel--glass" data-testid="home-missions">
          <h2 class="panel__title">Missões de hoje</h2>
          {q ? <ul class="list">{q.days[0].missions.map(m => <li key={m.id}><div class="row"><b class="grow">{m.label}</b><span class="num small">{m.claimed ? 'resgatada' : `${m.progress}/${m.target}`}</span></div><Meter v={(m.progress / m.target) * 100} thin /></li>)}</ul> : <p class="small muted">Carregando do servidor…</p>}
          <Btn size="sm" variant="ghost" href="#/missions">Ver todas</Btn>
        </section>
        <section class="panel panel--glass">
          <h2 class="panel__title">Notícias da cidade</h2>
          <ul class="list">{NEWS.map(n => <li key={n.id}><span class="tag">{n.tag}</span><b>{n.title}</b><span class="small muted">{n.text}</span></li>)}</ul>
        </section>
        <section class="panel panel--glass">
          <h2 class="panel__title">Coleção</h2>
          <div class="stat-row"><div><b class="display">{units.length}</b><span class="small muted">unidades</span></div><div><b class="display">{found}/{CHARACTERS.length}</b><span class="small muted">personagens</span></div></div>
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
