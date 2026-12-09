import { useEffect, useState } from 'preact/hooks';
import { api } from '@/net/api';
import { meStore } from '@/net/me';
import { Btn, PageHead } from '@/ui/common';
import { useStore } from '@/state/store';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { META_CONFIG } from '@/meta/config.ts';
import { rankOf, leaderboard, TIER_IDS, TIER_NAMES, makeBracket, reportMatch, champion, type Bracket } from '@/meta/ranked.ts';
import { seasonAt } from '@/meta/seasons.ts';
import { metaStore, LADDER_BOTS } from '@/meta-client/store';
import { RankEmblem, LocalTag, OffTag, Tabs } from '@/meta-client/ui';
import { charName } from '@/battle/present';

const R = META_CONFIG.ranked;
const floorOf = (t: string) => { const i = TIER_IDS.indexOf(t as never); return i < 5 ? i * 4 * R.pointsPerDivision : t === 'mestre' ? R.mestreAt : R.lendaAt; };

export default function Ranking() {
  const [tab, setTab] = useState<'servidor' | 'escada' | 'torneio' | 'replays'>('servidor');
  return (
    <div class="screen">
      <PageHead eyebrow="Competitivo" title="Ranking" em="e torneios" sub="Ranking PvP do servidor local (partidas ranqueadas entre contas reais). A escada de treino, os torneios e os replays abaixo ainda são locais (demonstração)." accent="#f1c768" />
      <Tabs label="Seções do ranking" value={tab} onChange={setTab} tabs={[['servidor', 'Ranqueada (servidor)'], ['escada', 'Escada de treino (local)'], ['torneio', 'Torneio (local)'], ['replays', 'Replays (local)']]} />
      {tab === 'servidor' && <ServerLadder />}
      {tab === 'escada' && <Ladder />}
      {tab === 'torneio' && <Tournament />}
      {tab === 'replays' && <Replays />}
    </div>
  );
}

interface Entry { name: string; rp: number; rank: string; games: number; wins: number }
function ServerLadder() {
  const me = useStore(meStore);
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<{ entries: Entry[] }>('GET', '/api/ranking').then((r) => setRows(r.entries)).catch((e) => setErr(String(e?.message ?? e))); }, []);
  return (
    <div class="stack" style="gap:16px" data-testid="server-ladder">
      <section class="panel panel--glass"><h2 class="panel__title">Você</h2>
        <p>{me.rating?.rank ?? 'Escória'} · <b class="num">{me.rating?.rp ?? 0}</b> pontos de rank · {me.rating?.games ?? 0} partidas ({me.rating?.wins ?? 0} V / {me.rating?.losses ?? 0} D / {me.rating?.draws ?? 0} E)</p>
        <p class="tiny muted">Ranqueada: +30 por vitória, −20 por derrota, +5 por empate; MMR oculto (Elo, K=40 nas 10 primeiras partidas, depois 32) decide o pareamento. Faixas: Escória 0 · Iniciante 200 · Mediano 450 · Avançado 750 · Superior 1100 · Mestre 1500 · Lenda 2000 · Desafiante 2600. Só existe esta escada online nesta Alpha.</p>
        <a class="btn btn--sm" href="#/battle">Jogar ranqueada</a></section>
      <section class="panel panel--glass"><h2 class="panel__title">Classificação</h2>
        {err ? <p class="validity warn">{err}</p> : !rows ? <p class="small muted">Carregando…</p> : rows.length === 0 ? <p class="small muted">Ninguém jogou ranqueada ainda neste servidor.</p> :
          <table class="tbl"><thead><tr><th>#</th><th>Organização</th><th>Rank</th><th class="num">Pontos</th><th class="num">Partidas</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={r.name + i}><td class="num">{i + 1}</td><td>{r.name}</td><td>{r.rank}</td><td class="num">{r.rp}</td><td class="num">{r.games}</td></tr>)}</tbody></table>}
      </section>
    </div>
  );
}

function Ladder() {
  const m = useStore(metaStore);
  const s = seasonAt(Date.now());
  const board = leaderboard([...LADDER_BOTS.map((b) => ({ id: b.id, points: b.points })), { id: 'me', points: m.ranked.points }]);
  const mine = board.find((x) => x.id === 'me')!;
  const name = (id: string) => (id === 'me' ? 'Você' : LADDER_BOTS.find((b) => b.id === id)?.name ?? id);
  return (
    <div class="stack meta-root" style="gap:20px">
      <section class="panel panel--glass meta-me" data-testid="my-rank">
        <RankEmblem tier={mine.rank.tier} size={120} label={mine.rank.name} />
        <div class="stack" style="gap:6px">
          <span class="eyebrow">{s.index < 0 ? 'Pré-temporada' : `Temporada ${s.number} · ${s.name}`} · {s.index < 0 ? `começa em ${META_CONFIG.seasons.epoch}` : `${s.daysLeft} dias restantes`}</span>
          <h2 class="display">{mine.rank.label}</h2>
          <p class="small">{m.ranked.points} pontos · posição {mine.position} de {board.length}{mine.rank.toNext ? ` · faltam ${mine.rank.toNext} para subir` : ''}</p>
          <p class="tiny muted">Pontos sobem com vitórias e caem com derrotas (piso {R.points.floor}); um MMR oculto ajusta o ganho conforme o nível do oponente. Só partidas da arena principal ({R.mainArena}, 25★) contam. Reset parcial a cada temporada: mantém {R.seasonReset.keep * 100}% dos pontos.</p>
        </div>
      </section>
      <section>
        <h2 class="display" style="margin-bottom:10px">Faixas</h2>
        <div class="meta-ladder" role="list" aria-label="Faixas da escada, da mais baixa à mais alta">
          {TIER_IDS.map((t) => <div key={t} role="listitem" class={`meta-ladder__tier ${mine.rank.tier === t ? 'is-me' : ''}`}><RankEmblem tier={t} size={64} /><b>{TIER_NAMES[t]}</b><small>{t === 'desafiante' ? `Top ${R.desafianteTop} da Lenda` : t === 'mestre' || t === 'lenda' ? `${floorOf(t)}+ pts` : `IV–I · ${floorOf(t)}+`}</small></div>)}
        </div>
        <p class="tiny muted" style="margin-top:6px">Emblemas: recortes provisórios V2, exibidos no máximo no tamanho nativo.</p>
      </section>
      <section class="panel panel--glass">
        <h2 class="panel__title">Classificação</h2>
        <table class="meta-table"><thead><tr><th>#</th><th>Jogador</th><th>Faixa</th><th>Pontos</th></tr></thead>
          <tbody>{board.map((x) => <tr key={x.id} class={x.id === 'me' ? 'is-me' : ''}><td class="num">{x.position}</td><td>{name(x.id)}</td><td>{x.rank.label}</td><td class="num">{x.points}</td></tr>)}</tbody></table>
        <p class="tiny muted">Os outros nomes são oponentes simulados (bots locais com pontuação fixa gerada por semente). Não há jogadores reais.</p>
      </section>
      <section class="panel panel--glass">
        <h2 class="panel__title">Suas partidas na escada</h2>
        {m.ranked.history.length ? <ul class="stack" style="gap:6px">{m.ranked.history.map((h) => <li key={h.matchId} class="small">{h.won ? 'Vitória' : 'Derrota'} vs {h.opp}: <b class="num">{h.delta >= 0 ? '+' : ''}{h.delta}</b> → {h.points}</li>)}</ul>
          : <p class="small muted">Nenhuma partida contada ainda. Jogue na Arena, modo Imperial (25★), para pontuar.</p>}
        <div class="row" style="margin-top:10px"><Btn icon="battle" onClick={() => { location.hash = '#/battle'; }}>Ir para a Arena</Btn><span class="grow" /><OffTag>Fila online indisponível</OffTag></div>
      </section>
    </div>
  );
}

function Tournament() {
  const players = ['Você', ...LADDER_BOTS.slice(0, 5).map((b) => b.name)];
  const [b, setB] = useState<Bracket>(() => makeBracket(players));
  const pick = (r: number, i: number, w: string) => { try { setB(reportMatch(b, r, i, w)); audio.sfx('select'); } catch (e) { toast((e as Error).message); } };
  const ch = champion(b);
  const label = (r: number) => (r === b.rounds.length - 1 ? 'Final' : r === b.rounds.length - 2 ? 'Semifinal' : `Rodada ${r + 1}`);
  return (
    <div class="stack meta-root" style="gap:16px">
      <p class="small muted">Chave de eliminação simples com semeadura padrão (1 vs último) e folgas automáticas. Nesta demonstração você registra os vencedores manualmente para testar a chave — não há partidas online, inscrições nem prêmios.</p>
      <div class="bracket" data-testid="bracket">{b.rounds.map((round, r) => (
        <div key={r} class="bracket__round"><span class="eyebrow">{label(r)}</span>{round.map((m, i) => (
          <div key={i} class="bracket__m">{[m.a, m.b].map((p, k) => p
            ? <button key={k} class={m.winner === p ? 'is-win' : ''} disabled={!!m.winner || !m.a || !m.b} onClick={() => pick(r, i, p)}>{p}</button>
            : <span key={k} class="muted">{r === 0 ? 'folga' : 'a definir'}</span>)}</div>))}</div>))}</div>
      {ch && <p class="display" data-testid="champion">Campeão: {ch}</p>}
      <div class="row"><Btn variant="ghost" icon="refresh" onClick={() => setB(makeBracket(players))}>Reiniciar chave</Btn><span class="grow" /><OffTag>Torneios online indisponíveis</OffTag></div>
    </div>
  );
}

function Replays() {
  const m = useStore(metaStore);
  const [open, setOpen] = useState<string | null>(null);
  if (!m.replays.length) return <p class="small muted">Nenhum replay ainda. Replays são gravados ao fim de cada partida local (nunca durante a partida, para não vazar escolhas ocultas).</p>;
  return (
    <div class="stack meta-root" style="gap:12px">
      <p class="small muted">Últimas {m.replays.length} partidas. O replay contém a semente e as rodadas já reveladas; reproduzir com a mesma regra ({m.replays[0].rulesetId}) dá o mesmo resultado. Modo espectador ao vivo: a visão pública já existe no núcleo, mas sem servidor não há partidas de outros para assistir.</p>
      {m.replays.map((r) => (
        <article key={r.matchId} class="panel panel--glass">
          <div class="row"><b class="grow">{r.players.p1} vs {r.players.p2}</b><span class="small muted">{r.mode} · semente {r.seed}</span><Btn size="sm" variant="ghost" onClick={() => setOpen(open === r.matchId ? null : r.matchId)}>{open === r.matchId ? 'Fechar' : 'Ver rodadas'}</Btn></div>
          <p class="small">{r.result?.outcome === 'draw' ? 'Empate' : `Vencedor: ${r.result?.winner === 'p1' ? r.players.p1 : r.players.p2}`} ({r.result?.reason}) · {r.rounds.length} rodadas</p>
          {open === r.matchId && <ol class="stack small" style="gap:4px;margin-top:8px">{r.rounds.map((rd) => <li key={rd.round}>Rodada {rd.round}: {charName(rd.calc.p1.characterId)} ({rd.calc.p1.energy}⚡) vs {charName(rd.calc.p2.characterId)} ({rd.calc.p2.energy}⚡) → {rd.winner === 'p1' ? r.players.p1 : rd.winner === 'p2' ? r.players.p2 : 'empate'}</li>)}</ol>}
        </article>))}
    </div>
  );
}
