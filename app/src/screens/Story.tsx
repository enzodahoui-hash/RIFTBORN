import { DemoTag, PageHead, Btn } from '@/ui/common';
import { TIMELINE, NEWS, VOTES, DECISIONS_HISTORY } from '@/demo/world';
import { ORIGINS } from '@/config/universe';
import { SKINS } from '@/demo/characters';
import { libraryStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { Icon } from '@/art/icons';
import { audio } from '@/audio/engine';
import { toast } from '@/ui/toast';

export default function Story() {
  const lib = useStore(libraryStore);
  const vote = (q: string, o: string) => { libraryStore.set(s => ({ ...s, votes: { ...s.votes, [q]: o } })); audio.sfx('select'); toast('Voto registrado apenas neste navegador (demo).'); };
  return (
    <div class="screen story">
      <PageHead eyebrow="Universo vivo" title="História" em="e eventos" sub="Linha do tempo, notícias e votações da comunidade. Conteúdo de demonstração." accent="#a47bff"><DemoTag /></PageHead>
      <div class="story__layout">
        <section>
          <h2 class="display" style="margin-bottom:12px">Linha do tempo</h2>
          <ol class="tl">{TIMELINE.map(e => { const o = e.origin ? ORIGINS[e.origin] : null; return (
            <li key={e.id} class={`tl__item tl--${e.status}`} style={o ? `--o1:${o.primary}` : ''}><span class="tl__dot" aria-hidden="true" /><div class="panel panel--glass"><div class="row"><span class="eyebrow grow">{e.date} · {e.kind}</span>{e.status === 'atual' && <span class="tag">Em andamento</span>}{e.status === 'futuro' && <span class="tag">Em breve</span>}</div><h3 class="display">{e.title}</h3><p class="small muted">{e.text}</p>{e.skin && <p class="small"><Icon name="sparkle" size={14} /> Skin vinculada: <b>{SKINS[e.skin as keyof typeof SKINS]?.name ?? e.skin}</b></p>}</div></li>); })}</ol>
        </section>
        <section class="stack" style="gap:24px">
          <div><h2 class="display" style="margin-bottom:12px">Notícias</h2><div class="stack">{NEWS.map(n => <article key={n.id} class="panel panel--glass"><span class="tag">{n.tag}</span><h3 style="margin:6px 0">{n.title}</h3><p class="small muted">{n.text}</p></article>)}</div></div>
          <div><h2 class="display" style="margin-bottom:12px">Votações</h2><div class="stack">{VOTES.map(v => { const mine = lib.votes[v.id]; const total = v.options.reduce((s, o) => s + o.votes, 0) + (mine ? 1 : 0); return (
            <article key={v.id} class="panel panel--glass"><h3 style="margin-bottom:8px"><Icon name="vote" size={16} /> {v.question}</h3>
              <div class="stack" style="gap:8px">{v.options.map(o => { const n = o.votes + (mine === o.id ? 1 : 0); const pct = Math.round((n / total) * 100); return (
                <button key={o.id} class={`vote ${mine === o.id ? 'is-on' : ''}`} disabled={!!mine} onClick={() => vote(v.id, o.id)} aria-pressed={mine === o.id}><i style={`--v:${mine ? pct : 0}%`} /><span>{o.label}</span>{mine && <b class="num">{pct}%</b>}</button>); })}</div>
              <p class="tiny muted" style="margin-top:8px">{v.note}</p>{mine && <Btn size="sm" variant="ghost" onClick={() => libraryStore.set(s => { const x = { ...s.votes }; delete x[v.id]; return { ...s, votes: x }; })}>Desfazer voto</Btn>}</article>); })}</div></div>
          <div><h2 class="display" style="margin-bottom:12px">Decisões anteriores</h2><div class="stack">{DECISIONS_HISTORY.map(d => <p key={d.text} class="panel panel--glass small"><b>{d.when}</b> · {d.text}</p>)}</div></div>
        </section>
      </div>
    </div>
  );
}
