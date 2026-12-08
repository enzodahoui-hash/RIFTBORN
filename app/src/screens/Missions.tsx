import { Btn, DemoTag, Meter, PageHead } from '@/ui/common';
import { MISSIONS } from '@/demo/world';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';

export default function Missions() {
  const groups = ['diária', 'semanal', 'campanha', 'evento'] as const;
  return (
    <div class="screen">
      <PageHead eyebrow="Tarefas" title="Missões" em="da organização" sub="Metas, progresso e recompensas fictícios." accent="#5bd68a"><DemoTag /></PageHead>
      {groups.map(g => { const l = MISSIONS.filter(m => m.kind === g); if (!l.length) return null; return (
        <section key={g} style="margin-bottom:24px"><h2 class="display" style="margin-bottom:8px;text-transform:capitalize">{g}s</h2>
          <div class="mlist">{l.map(m => { const done = m.progress >= m.goal; return (
            <article key={m.id} class={`mission panel panel--glass ${done ? 'is-done' : ''}`}><div class="row"><b class="grow">{m.title}</b><span class="num small">{m.progress}/{m.goal}</span></div><p class="small muted">{m.desc}</p><Meter v={(m.progress / m.goal) * 100} thin /><div class="row"><span class="small"><Icon name="trophy" size={14} /> {m.reward}</span><span class="grow" /><Btn size="sm" variant={done ? 'primary' : 'ghost'} disabled={!done} onClick={() => toast('Recompensa simulada: nada foi creditado.')}>{done ? 'Coletar' : 'Em andamento'}</Btn></div></article>); })}</div></section>); })}
    </div>
  );
}
