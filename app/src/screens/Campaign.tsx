import { useState } from 'preact/hooks';
import { Btn, DemoTag, PageHead } from '@/ui/common';
import { CHAPTERS } from '@/demo/world';
import { ORIGINS } from '@/config/universe';
import { Icon } from '@/art/icons';
import { OriginSymbol } from '@/art/emblems';

import { ArtLayer } from '@/art/CharacterArt';
import { CHAR_BY_ID } from '@/demo/characters';

export default function Campaign() {
  const [id, setId] = useState(CHAPTERS.find(c => c.status === 'atual')!.id);
  const ch = CHAPTERS.find(c => c.id === id)!; const o = ORIGINS[ch.origin]; const npc = CHAR_BY_ID[ch.npc.characterId];
  const [line, setLine] = useState(0);
  const locked = ch.status === 'bloqueado';
  return (
    <div class="screen campaign" style={`--o1:${o.primary};--o2:${o.glow};--odark:${o.dark}`}>
      <PageHead eyebrow="História pessoal" title="Campanha" em="de Cinzaluz" sub="Capítulos, personagens e objetivos de demonstração. Mapa ilustrado, sem movimentação livre." accent={o.primary}><DemoTag /></PageHead>
      <div class="map" role="group" aria-label="Mapa de capítulos">
        <svg class="map__path" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="M20 80 C 160 10, 260 120, 400 60 S 640 10, 760 70 S 900 90, 980 40" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="4 8" /></svg>
        {CHAPTERS.map((c, i) => <button key={c.id} class={`node node--${c.status} ${c.id === id ? 'is-on' : ''}`} style={`left:${6 + i * 22}%;top:${[55, 25, 65, 30, 55][i]}%;--n:${ORIGINS[c.origin].primary}`} onClick={() => { setId(c.id); setLine(0); }} aria-label={`Capítulo ${c.n}: ${c.title} (${c.status})`} aria-pressed={c.id === id}>
          {c.status === 'bloqueado' ? <Icon name="lock" size={18} /> : c.status === 'concluido' ? <Icon name="check" size={18} /> : <OriginSymbol origin={c.origin} size={22} color="#fff" />}<span>{c.n}</span></button>)}
      </div>
      <div class="camp__layout">
        <section class="panel panel--glass">
          <div class="eyebrow">Capítulo {ch.n} · {o.name}</div><h2 class="display" style="font-size:2rem">{ch.title}</h2><p class="muted">{ch.blurb}</p>
          <h3 class="panel__title" style="margin-top:16px">Objetivos</h3>
          <ul class="checks">{ch.objectives.map(ob => <li key={ob.text} class={ob.done ? 'done' : ''}><Icon name={ob.done ? 'check' : 'flag'} size={16} />{ob.text}</li>)}</ul>
          <h3 class="panel__title" style="margin-top:16px">Recompensas (demo)</h3>
          <div class="row row--wrap">{ch.rewards.map(r => <span class="chip" key={r}>{r}</span>)}</div>
          <div style="margin-top:16px"><Btn class="btn--cta" disabled={locked} icon={locked ? 'lock' : 'play'} href={locked ? undefined : '#/battle'}>{locked ? 'Bloqueado' : ch.status === 'concluido' ? 'Rejogar' : 'Continuar'}</Btn></div>
        </section>
        <section class="panel panel--glass dialog">
          <div class="dialog__npc"><svg viewBox="0 0 500 700" aria-hidden="true"><ArtLayer characterId={npc.id} origin={npc.origin} skin="original" layer="char" u={`dlg-${npc.id}`} /></svg></div>
          <div class="dialog__box"><div class="eyebrow">{ch.dialog[line].who === 'npc' ? ch.npc.name : 'Você'}</div><p class="dialog__text">{ch.dialog[line].text}</p>
            <div class="row"><span class="small muted">{line + 1}/{ch.dialog.length}</span><span class="grow" /><Btn size="sm" variant="secondary" onClick={() => setLine((line + 1) % ch.dialog.length)}>{line + 1 === ch.dialog.length ? 'Recomeçar' : 'Avançar'}</Btn></div></div>
        </section>
      </div>
    </div>
  );
}
