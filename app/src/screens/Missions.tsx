import { useEffect } from 'preact/hooks';
import { Btn, DemoTag, Meter, PageHead } from '@/ui/common';
import { MISSIONS } from '@/demo/world';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { useStore } from '@/state/store';
import { META_CONFIG } from '@/meta/config.ts';
import { dayIndex } from '@/meta/progression.ts';
import { metaStore, dailyVisit } from '@/meta-client/store';
import { LocalTag } from '@/meta-client/ui';

export default function Missions() {
  useEffect(() => { dailyVisit(); }, []);
  const m = useStore(metaStore);
  const cap = META_CONFIG.missions.dailyPerDay * META_CONFIG.missions.bankMaxDays;
  const today = dayIndex(Date.now());
  const last28 = Array.from({ length: 28 }, (_, i) => today - 27 + i);
  const groups = ['diária', 'semanal', 'campanha', 'evento'] as const;
  return (
    <div class="screen">
      <PageHead eyebrow="Tarefas" title="Missões" em="da organização" sub="Missões diárias acumulam enquanto você estiver ausente; nada é perdido por faltar." accent="#5bd68a"><LocalTag /></PageHead>
      <div class="meta-grid" style="margin-bottom:24px">
        <section class="panel panel--glass" data-testid="mission-bank">
          <h2 class="panel__title">Banco de missões diárias</h2>
          <p class="display" style="font-size:2rem">{m.bank.banked}<small class="muted" style="font-size:1rem"> / {cap}</small></p>
          <Meter v={(m.bank.banked / cap) * 100} thin />
          <p class="small muted">+{META_CONFIG.missions.dailyPerDay} por dia, acumulando até {META_CONFIG.missions.bankMaxDays} dias de ausência. As missões em si (objetivos e recompensas) ainda são de demonstração.</p>
        </section>
        <section class="panel panel--glass" data-testid="attendance">
          <h2 class="panel__title">Calendário cumulativo</h2>
          <div class="cal" aria-label={`Dias com visita nos últimos 28 dias: ${m.attendance.filter(d => d > today - 28).length}`}>{last28.map(d => <i key={d} class={m.attendance.includes(d) ? 'on' : ''} title={new Date(d * 86_400_000).toISOString().slice(0, 10)} />)}</div>
          <p class="small muted" style="margin-top:8px">Conta dias visitados ({m.attendance.length} no total), não sequências: faltar um dia não zera nada.</p>
        </section>
      </div>
      {groups.map(g => { const l = MISSIONS.filter(x => x.kind === g); if (!l.length) return null; return (
        <section key={g} style="margin-bottom:24px"><h2 class="display" style="margin-bottom:8px;text-transform:capitalize">{g}s <DemoTag /></h2>
          <div class="mlist">{l.map(x => { const done = x.progress >= x.goal; return (
            <article key={x.id} class={`mission panel panel--glass ${done ? 'is-done' : ''}`}><div class="row"><b class="grow">{x.title}</b><span class="num small">{x.progress}/{x.goal}</span></div><p class="small muted">{x.desc}</p><Meter v={(x.progress / x.goal) * 100} thin /><div class="row"><span class="small"><Icon name="trophy" size={14} /> {x.reward}</span><span class="grow" /><Btn size="sm" variant={done ? 'primary' : 'ghost'} disabled={!done} onClick={() => toast('Recompensa simulada: nada foi creditado.')}>{done ? 'Coletar' : 'Em andamento'}</Btn></div></article>); })}</div></section>); })}
    </div>
  );
}
