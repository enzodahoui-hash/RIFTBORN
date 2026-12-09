import { useEffect, useState } from 'preact/hooks';
import { Btn, Meter, PageHead } from '@/ui/common';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { useStore } from '@/state/store';
import { questsStore, loadQuests, claim, rewardText, type ClaimArgs, type MissionRow } from '@/net/quests';
import { Tabs } from '@/meta-client/ui';

type Tab = 'diarias' | 'semanais' | 'mensais' | 'conquistas';

/** V5 §5: missions, achievements and the login calendar are server data; rewards are granted by the server ledger. */
export default function Missions() {
  const { v } = useStore(questsStore);
  const [tab, setTab] = useState<Tab>('diarias');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { loadQuests().then(() => setErr('')).catch(() => setErr('Não foi possível carregar as missões do servidor.')); }, []);

  const doClaim = async (key: string, args: ClaimArgs) => {
    if (busy) return; setBusy(key);
    const r = await claim(args); setBusy('');
    if (!r.ok) { toast(r.message); return; }
    audio.sfx('select'); toast(`Recebido: ${rewardText(r.granted)}`);
  };
  const row = (m: MissionRow) => {
    const done = m.progress >= m.target; const key = `${m.id}:${m.day ?? ''}`;
    return (
      <article key={key} class={`mission panel panel--glass ${m.claimed ? 'is-done' : ''}`} data-mission={m.id}>
        <div class="row"><b class="grow">{m.label}</b><span class="num small">{m.progress}/{m.target}</span></div>
        <Meter v={(m.progress / m.target) * 100} thin />
        <div class="row"><span class="small"><Icon name="trophy" size={14} /> {rewardText(m.reward)}</span><span class="grow" />
          <Btn size="sm" variant={done && !m.claimed ? 'primary' : 'ghost'} disabled={!done || m.claimed || !!busy}
            onClick={() => doClaim(key, { kind: 'mission', id: m.id, day: m.day && m.period === 'daily' ? m.day : undefined })}>
            {m.claimed ? 'Resgatado' : done ? 'Resgatar' : 'Em andamento'}</Btn></div>
      </article>
    );
  };

  return (
    <div class="screen">
      <PageHead eyebrow="Tarefas" title="Missões" em="da organização" sub="Progresso contado pelo servidor a partir de partidas concluídas. Diárias ficam disponíveis por 7 dias; faltar não zera nada." accent="#5bd68a" />
      {err && <p class="validity warn" role="alert">{err} <Btn size="sm" variant="ghost" onClick={() => loadQuests().then(() => setErr('')).catch(() => undefined)}>Tentar de novo</Btn></p>}
      {!v && !err && <p class="muted">Carregando…</p>}
      {v && <>
        <section class="panel panel--glass" data-testid="login-calendar" style="margin-bottom:20px">
          <h2 class="panel__title">Calendário de login</h2>
          <p class="small muted">7 recompensas em sequência, uma por dia. Faltar não reinicia; recomeça depois do 7º resgate.</p>
          <div class="row row--wrap" style="gap:8px;margin:10px 0">
            {v.login.calendar.map((r, i) => (
              <div key={i} class={`panel ${i < v.login.nextStep ? 'is-claimed' : ''}`} style={`padding:8px 10px;min-width:110px;${i === v.login.nextStep ? 'outline:2px solid #5bd68a' : 'opacity:.75'}`}>
                <span class="eyebrow">Dia {i + 1}</span><div class="small">{rewardText(r)}</div></div>))}
          </div>
          <Btn size="sm" variant="primary" disabled={!v.login.available || !!busy} onClick={() => doClaim('login', { kind: 'login' })}>
            {v.login.available ? `Resgatar dia ${v.login.nextStep + 1}` : 'Volte amanhã'}</Btn>
        </section>
        <Tabs label="Períodos" value={tab} onChange={setTab} tabs={[['diarias', 'Diárias'], ['semanais', 'Semanais'], ['mensais', 'Mensais'], ['conquistas', 'Conquistas']]} />
        {tab === 'diarias' && v.days.map((d, i) => (
          <section key={d.day} style="margin-bottom:16px"><h2 class="display" style="margin-bottom:8px">{i === 0 ? 'Hoje' : d.day}</h2>
            <div class="mlist">{d.missions.map(row)}</div></section>))}
        {tab === 'semanais' && <section><p class="small muted">Semana {v.weekly.key}</p><div class="mlist">{v.weekly.missions.map(row)}</div></section>}
        {tab === 'mensais' && <section><p class="small muted">Mês {v.monthly.key}. A alternativa "30 partidas com origens diferentes" para quem já completou a coleção ainda não foi implementada.</p><div class="mlist">{v.monthly.missions.map(row)}</div></section>}
        {tab === 'conquistas' && <section><p class="small muted">Recompensas únicas por conta.</p><div class="mlist">{v.permanent.map(row)}</div></section>}
        <p class="tiny muted" style="margin-top:16px">Tabela {v.version} (valores experimentais da V5; simulação de economia pendente).</p>
      </>}
    </div>
  );
}
