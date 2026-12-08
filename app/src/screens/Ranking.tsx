import { DemoTag, PageHead } from '@/ui/common';
import { RANKING } from '@/demo/world';
import { Emblem } from '@/art/emblems';
import { profileStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { Icon } from '@/art/icons';

export default function Ranking() {
  const p = useStore(profileStore);
  return (
    <div class="screen">
      <PageHead eyebrow="Prestígio" title="Ranking" em="de organizações" sub="Classificação fictícia. Critérios de pontuação e temporadas não foram definidos." accent="#f1c768"><DemoTag /></PageHead>
      <div class="rank panel panel--glass" role="table" aria-label="Ranking demonstrativo">
        <div class="rank__row rank__head" role="row"><span role="columnheader">#</span><span role="columnheader">Organização</span><span role="columnheader" class="hide-sm">Líder</span><span role="columnheader">Nível</span><span role="columnheader">Pontos</span></div>
        {RANKING.map(r => { const me = r.org === 'Cinza & Cia' || r.org === p.orgName; return (
          <div key={r.pos} class={`rank__row ${r.pos <= 3 ? `top top-${r.pos}` : ''} ${me ? 'me' : ''}`} role="row">
            <span role="cell" class="rank__pos">{r.pos <= 3 ? <Icon name="trophy" size={18} /> : r.pos}</span>
            <span role="cell" class="rank__org"><Emblem index={r.emblem} size={28} primary={`hsl(${r.hue} 70% 60%)`} secondary="#0b0912" />{r.org}</span>
            <span role="cell" class="hide-sm muted">{r.leader}</span><span role="cell" class="num">{r.level}</span><span role="cell" class="num">{r.points.toLocaleString('pt-BR')}</span></div>); })}
      </div>
    </div>
  );
}
