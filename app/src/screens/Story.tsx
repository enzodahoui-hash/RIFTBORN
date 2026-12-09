import { useState } from 'preact/hooks';
import { DemoTag, PageHead, Btn } from '@/ui/common';
import { TIMELINE } from '@/demo/world';
import { ORIGINS } from '@/config/universe';
import { OFFICIAL_ORIGIN_IDS } from '@/domain/types';
import { sceneArt } from '@/config/assetCatalog';
import { useStore } from '@/state/store';
import { Icon } from '@/art/icons';
import { audio } from '@/audio/engine';
import { toast } from '@/ui/toast';
import { META_CONFIG } from '@/meta/config.ts';
import { seasonAt, eventPhase, castVote, tally, type GameEvent, type Vote, type VoteError } from '@/meta/seasons.ts';
import { levelFromXp } from '@/meta/progression.ts';
import { meStore } from '@/net/me';
import { metaStore } from '@/meta-client/store';
import { LocalTag, Tabs } from '@/meta-client/ui';

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Event TEMPLATES (no lore): kinds and windows are real rules; titles are placeholders until the narrative team writes them. */
function demoEvents(now: number): GameEvent[] {
  const t = (d: number) => iso(now + d * DAY);
  return [
    { id: 'e-boss', kind: 'chefao', title: 'Evento de chefão (modelo)', start: t(-2), end: t(5), text: 'Modelo de evento cooperativo contra um chefe. Conteúdo narrativo pendente.', demo: true },
    { id: 'e-tour', kind: 'torneio', title: 'Torneio da temporada (modelo)', start: t(10), end: t(12), text: 'Chave eliminatória na arena principal. Inscrições online indisponíveis nesta etapa.', demo: true },
    { id: 'e-recr', kind: 'recrutamento', title: 'Recrutamento regional (modelo)', start: t(-20), end: t(-6), text: 'Janela de recrutamento com origem em destaque. As chances continuam as divulgadas.', demo: true },
    { id: 'e-comm', kind: 'comunitario', title: 'Meta comunitária (modelo)', start: t(-1), end: t(20), text: 'Objetivo coletivo. Sem servidor, o progresso coletivo não é medido.', demo: true },
  ];
}
function demoVotes(now: number): Vote[] {
  return [{ id: `vote-origin-${seasonAt(now).number}`, question: 'Qual origem oficial deve receber o próximo capítulo?', options: OFFICIAL_ORIGIN_IDS.filter((o) => o !== 'ordem-do-eclipse').map((o) => ({ id: o, label: ORIGINS[o].name })),
    opensAt: iso(now - 3 * DAY), closesAt: iso(now + 14 * DAY), note: 'Votação de teste: só o seu voto local é contado. Não há votos de outros jogadores nesta etapa.' }];
}
const VOTE_MSG: Record<VoteError, string> = { NOT_ELIGIBLE: `Votações liberam no nível ${META_CONFIG.votes.minOrgLevel} da organização.`, ALREADY_VOTED: 'Você já votou (um voto por jogador).', CLOSED: 'Votação encerrada.', BAD_OPTION: 'Opção inválida.' };
const KIND: Record<GameEvent['kind'], string> = { chefao: 'Chefão', torneio: 'Torneio', narrativo: 'Narrativo', recrutamento: 'Recrutamento', comunitario: 'Comunitário' };

export default function Story() {
  const [tab, setTab] = useState<'temporada' | 'votacoes' | 'arquivo' | 'mapa'>('temporada');
  return (
    <div class="screen story">
      <PageHead eyebrow="Universo vivo" title="História" em="e eventos" sub="Temporadas de 90 dias, eventos, votações e arquivo narrativo. A história oficial de RIFTBORN ainda não foi escrita: aqui ficam as regras e os modelos." accent="#a47bff"><LocalTag /></PageHead>
      <Tabs label="Seções da história" value={tab} onChange={setTab} tabs={[['temporada', 'Temporada'], ['votacoes', 'Votações'], ['arquivo', 'Arquivo'], ['mapa', 'Mapa']]} />
      {tab === 'temporada' && <Season />}
      {tab === 'votacoes' && <Votes />}
      {tab === 'arquivo' && <Archive />}
      {tab === 'mapa' && <MapView />}
    </div>
  );
}

function Season() {
  const now = Date.now(); const s = seasonAt(now);
  const next = seasonAt(Date.parse(`${META_CONFIG.seasons.epoch}T00:00:00Z`) + Math.max(0, s.index + 1) * META_CONFIG.seasons.lengthDays * DAY);
  return (
    <div class="stack meta-root" style="gap:16px">
      <section class="panel panel--glass" data-testid="season">
        <span class="eyebrow">{s.index < 0 ? 'Pré-temporada' : `Temporada ${s.number}`}</span>
        <h2 class="display">{s.index < 0 ? `${next.name} começa em ${next.start}` : s.name}</h2>
        <p class="small">{s.index < 0 ? `Faltam ${Math.ceil((Date.parse(`${META_CONFIG.seasons.epoch}T00:00:00Z`) - now) / DAY)} dias.` : `Dia ${s.day} de ${s.lengthDays} · ${s.start} → ${s.end} · ${s.daysLeft} dias restantes`}</p>
        <p class="tiny muted">Datas e nomes de temporada são configuração experimental ({META_CONFIG.version}), não um calendário anunciado.</p>
      </section>
      <h2 class="display">Eventos</h2>
      <div class="meta-grid">{demoEvents(now).map((e) => { const ph = eventPhase(e, now); return (
        <article key={e.id} class="panel panel--glass"><div class="row"><span class="eyebrow grow">{KIND[e.kind]} · {e.start} → {e.end}</span><span class="tag">{ph === 'ativo' ? 'Ativo' : ph === 'futuro' ? 'Em breve' : 'Encerrado'}</span></div><h3 class="display">{e.title}</h3><p class="small muted">{e.text}</p><DemoTag>Modelo</DemoTag></article>); })}</div>
    </div>
  );
}

function Votes() {
  const m = useStore(metaStore); const me = useStore(meStore); const led = { orgXp: me.progress?.orgXp ?? 0 };
  const level = levelFromXp(led.orgXp).level; const now = Date.now();
  return (
    <div class="stack meta-root" style="gap:16px">
      {demoVotes(now).map((v) => { const mine = m.votes.ballots[v.id]?.me; const t = tally(m.votes, v); return (
        <article key={v.id} class="panel panel--glass" data-testid="vote">
          <h3 style="margin-bottom:8px"><Icon name="vote" size={16} /> {v.question}</h3>
          <p class="tiny muted">{v.opensAt} → {v.closesAt} · requer nível {META_CONFIG.votes.minOrgLevel} (você: {level})</p>
          <div class="stack" style="gap:8px;margin-top:8px">{v.options.map((o) => (
            <button key={o.id} class={`vote ${mine === o.id ? 'is-on' : ''}`} disabled={!!mine} aria-pressed={mine === o.id}
              onClick={() => { const r = castVote(m.votes, v, 'me', o.id, level, Date.now()); if (r.error) { toast(VOTE_MSG[r.error]); return; } metaStore.set((s) => ({ ...s, votes: r.book })); audio.sfx('select'); toast('Voto registrado neste navegador.'); }}>
              <span>{o.label}</span>{mine && <b class="num">{t.find((x) => x.optionId === o.id)?.votes ?? 0}</b>}</button>))}</div>
          <p class="tiny muted" style="margin-top:8px">{v.note}</p>
        </article>); })}
    </div>
  );
}

function Archive() {
  const m = useStore(metaStore);
  return (
    <div class="stack meta-root" style="gap:16px">
      <section class="panel panel--glass">
        <h2 class="panel__title">Suas escolhas narrativas</h2>
        {Object.keys(m.narrative.choices).length ? <ul>{Object.entries(m.narrative.choices).map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
          : <p class="small muted">Nenhuma ainda. Escolhas pessoais mudam só a sua experiência; no arquivo você poderá rever capítulos e refazer escolhas sem receber de novo recompensas únicas (regra já implementada no núcleo). Os capítulos oficiais ainda não existem.</p>}
      </section>
      <section>
        <h2 class="display" style="margin-bottom:8px">Lore do protótipo <span class="tag">Legado</span></h2>
        <p class="small muted" style="margin-bottom:12px">Linha do tempo do protótipo, preservada como histórico. Não faz parte do cânone RIFTBORN.</p>
        <ol class="tl">{TIMELINE.map((e) => { const o = e.origin ? ORIGINS[e.origin] : null; return (
          <li key={e.id} class="tl__item tl--passado" style={o ? `--o1:${o.primary}` : ''}><span class="tl__dot" aria-hidden="true" /><div class="panel panel--glass"><span class="eyebrow">{e.date} · {e.kind}</span><h3 class="display">{e.title}</h3><p class="small muted">{e.text}</p></div></li>); })}</ol>
      </section>
    </div>
  );
}

function MapView() {
  const map = sceneArt('map');
  return (
    <section class="panel panel--glass">
      {map ? <img class="meta-map" src={map.src} width={map.width} height={map.height} alt="Mapa conceitual de RIFTBORN (recorte provisório)" style={`max-width:min(100%, ${map.width}px)`} loading="lazy" decoding="async" />
        : <p class="muted">Mapa indisponível.</p>}
      <p class="small muted" style="margin-top:8px">Mapa conceitual V2 — recorte provisório, exibido no tamanho nativo no máximo. Não é uma interface clicável: regiões e territórios ainda não existem (guerras territoriais desativadas).</p>
      <Btn size="sm" variant="ghost" icon="map" onClick={() => toast('Territórios: recurso desativado nesta etapa.')}>Territórios</Btn>
    </section>
  );
}
