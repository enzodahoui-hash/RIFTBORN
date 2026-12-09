import { useEffect, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { Icon } from '@/art/icons';
import { OriginSymbol } from '@/art/emblems';
import { RIFT_ORIGINS } from '@/config/riftborn';
import { api } from '@/net/api';
import { rewardText } from '@/net/quests';
import type { campaignView } from '@/meta/campaign';

type View = ReturnType<typeof campaignView>;

/** V5 §4 Temporada 1 "A Primeira Ruptura": progress and first-completion rewards live on the server. */
export default function Campaign() {
  const [v, setV] = useState<View | null>(null);
  const [err, setErr] = useState('');
  const [rid, setRid] = useState('ordem-do-eclipse');
  const load = () => api<View>('GET', '/api/campaign').then((x) => { setV(x); setErr(''); }).catch(() => setErr('Não foi possível carregar a campanha do servidor.'));
  useEffect(() => { void load(); }, []);
  const reg = v?.regions.find((r) => r.id === rid);
  const o = RIFT_ORIGINS[rid as keyof typeof RIFT_ORIGINS];
  return (
    <div class="screen campaign" style={o ? `--o1:${o.primary};--o2:${o.accent};--odark:${o.dark}` : ''}>
      <PageHead eyebrow="Temporada 1" title="A Primeira Ruptura" em="campanha" sub="Sete regiões, três capítulos cada, três encontros por capítulo. A primeira conclusão de cada capítulo paga uma recompensa única; repetir paga a recompensa normal da partida." accent={o?.primary} />
      {err && <p class="validity warn" role="alert">{err} <Btn size="sm" variant="ghost" onClick={() => void load()}>Tentar de novo</Btn></p>}
      {!v && !err && <p class="muted">Carregando…</p>}
      {v && <>
        <p class="small muted" data-testid="campaign-totals">{v.totals.done}/{v.totals.encounters} encontros · {v.totals.chapters}/21 capítulos · {v.totals.regions}/7 regiões</p>
        <div class="row row--wrap" role="tablist" aria-label="Regiões" style="gap:8px;margin:12px 0 20px">
          {v.regions.map((r) => <button key={r.id} role="tab" aria-selected={r.id === rid} class={`chip chip--btn ${r.id === rid ? 'is-on' : ''}`} onClick={() => setRid(r.id)}>
            <OriginSymbol origin={r.id as never} size={16} color="currentColor" /> {r.name}{r.done ? ' ✓' : ''}</button>)}
        </div>
        {reg && <>
          <section class="panel panel--glass" style="margin-bottom:16px">
            <div class="eyebrow">Chefe final da região</div><h2 class="display" style="font-size:1.6rem">{reg.boss}</h2>
            <p class="small muted">Mecânica do chefe final ({reg.boss}): {reg.mechanic}. Aplicada pelo servidor só no encontro final da região; as elites dos capítulos 1 e 2 são NPCs comuns.</p>
          </section>
          <div class="meta-grid">
            {reg.chapters.map((c) => (
              <section key={c.id} class="panel panel--glass" data-chapter={c.id}>
                <div class="eyebrow">Capítulo {c.n}{c.paid ? ' · concluído' : ''}</div>
                <h3 class="display" style="font-size:1.3rem">{c.title}</h3>
                <p class="small"><Icon name="trophy" size={14} /> 1ª conclusão: {rewardText(c.reward)}</p>
                <ul class="checks">{c.encounters.map((e) => (
                  <li key={e.id} class={e.done ? 'done' : ''} data-encounter={e.id}>
                    <Icon name={e.done ? 'check' : e.unlocked ? 'flag' : 'lock'} size={16} />
                    <span class="grow">{e.title} <span class="tiny muted">({e.difficulty})</span></span>
                    {e.unlocked
                      ? <a class={`btn btn--sm ${e.done ? 'btn--ghost' : 'btn--primary'}`} href={`#/battle?enc=${encodeURIComponent(e.id)}`}>{e.done ? 'Rejogar' : 'Jogar'}</a>
                      : <span class="tiny muted">Bloqueado</span>}
                  </li>))}</ul>
              </section>))}
          </div>
          <p class="tiny muted" style="margin-top:16px">Diálogos, escolhas pessoais, prólogo narrativo e a campanha avançada mítica ainda não foram implementados (texto de lore não aprovado). Conteúdo {v.version}.</p>
        </>}
      </>}
    </div>
  );
}
