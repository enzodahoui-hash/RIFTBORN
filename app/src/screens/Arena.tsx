import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { ParticleCanvas, type ParticleHandle } from '@/cards/Particles';
import { Icon } from '@/art/icons';
import { OriginSymbol } from '@/art/emblems';
import { ORIGINS } from '@/config/universe';
import { audio } from '@/audio/engine';
import { useFx } from '@/state/fx';
import { useStore } from '@/state/store';
import { decksStore } from '@/state/stores';
import { toast } from '@/ui/toast';
import { MODE_LIST } from '@/combat/modes.ts';
import { arenaBg } from '@/config/assetCatalog';
import { RULESET } from '@/combat/content.ts';
import { DIFFICULTIES, type Difficulty } from '@/combat/ai.ts';
import type { PlayerView, PlayerPublic } from '@/combat/protocol.ts';
import type { RoundRecord, Side, Fighter, OriginStatus } from '@/combat/types.ts';
import { deckReport, ensureStarterDeck, modeOf } from '@/battle/bridge';
import { encounterById, chapterOf, chapterById } from '@/meta/campaign';
import { rewardText } from '@/net/quests';
import { RemoteMatchHost, startNpcMatch, startCampaignMatch, resumeMatch, type Settlement } from '@/battle/remoteHost';
import { fighterView, modText, resultText, tieText, charName } from '@/battle/present';
import { api, ApiError } from '@/net/api';
import { saveDecksNow } from '@/net/decks';
import { refresh } from '@/econ-client/host';
import { useMyUnits } from '@/inventory/units';
const confirmDialog = (m: string) => (typeof window !== 'undefined' ? window.confirm(m) : true);

/* ====================================================================== setup */
type MatchKindUi = 'npc' | 'casual' | 'ranqueada';
interface Setup { kind: MatchKindUi; modeId: string; deckId: string; difficulty: Difficulty; encounter?: string }
/** `#/battle?enc=<encounterId>` comes from the Campaign screen. */
const encounterFromHash = () => new URLSearchParams(location.hash.split('?')[1] ?? '').get('enc') ?? undefined;

export default function Arena() {
  const [run, setRun] = useState<{ host: RemoteMatchHost; cfg: Setup; key: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [resume, setResume] = useState<string | null>(null);
  const cancelQ = useRef(false);
  useEffect(() => { api<{ activeMatch: string | null }>('GET', '/api/me').then(r => setResume(r.activeMatch)).catch(() => {}); }, [run]);
  async function start(cfg: Setup) {
    const deck = decksStore.get().decks.find(d => d.id === cfg.deckId);
    if (!deck) return;
    await saveDecksNow().catch(() => {});
    const ids = deck.slots.filter(Boolean) as string[];
    try {
      if (cfg.kind === 'npc') { setBusy('Criando partida no servidor…'); const host = cfg.encounter ? await startCampaignMatch(ids, cfg.encounter) : await startNpcMatch(ids, cfg.difficulty); setRun({ host, cfg, key: Date.now() }); return; }
      cancelQ.current = false; setBusy('Procurando oponente (mesmo modo, MMR próximo)…');
      let r = await api<{ status: string; matchId?: string }>('POST', '/api/match/queue', { deck: ids, kind: cfg.kind, mode: cfg.modeId });
      while (r.status !== 'matched' && !cancelQ.current) {
        await new Promise(res => setTimeout(res, 1500));
        const q = await api<{ queued: boolean; matchId: string | null }>('GET', '/api/match/queue');
        if (q.matchId) r = { status: 'matched', matchId: q.matchId };
        else if (!q.queued) r = await api('POST', '/api/match/queue', { deck: ids, kind: cfg.kind, mode: cfg.modeId });   // window widened: retry
      }
      if (cancelQ.current) return;
      const host = await resumeMatch(r.matchId!); setRun({ host, cfg, key: Date.now() });
    } catch (e) { toast(e instanceof ApiError ? e.message : 'Falha ao iniciar a partida.'); }
    finally { setBusy(null); }
  }
  async function doResume() {
    if (!resume) return;
    try { const host = await resumeMatch(resume); setRun({ host, cfg: { kind: 'npc', modeId: host.view().mode.id, deckId: decksStore.get().activeId ?? '', difficulty: 'normal' }, key: Date.now() }); }
    catch (e) { toast(e instanceof ApiError ? e.message : 'Não foi possível retomar.'); setResume(null); }
  }
  if (run) return <Battle key={run.key} host={run.host} cfg={run.cfg} onExit={() => setRun(null)} onAgain={(c) => { setRun(null); void start(c); }} />;
  return <>
    {busy && <div class="overlay"><div class="modal panel stack" role="dialog" aria-label="Aguarde"><b>{busy}</b>
      {busy.startsWith('Procurando') && <><p class="small muted">Somente jogadores reais. Nunca um bot se passando por humano. A janela de MMR começa em ±100 e cresce +50 a cada 10 s (até ±400).</p>
      <Btn variant="ghost" onClick={() => { cancelQ.current = true; api('DELETE', '/api/match/queue').catch(() => {}); setBusy(null); }}>Cancelar busca</Btn></>}</div></div>}
    <SetupScreen onStart={cfg => void start(cfg)} banner={resume ? <div class="validity warn" role="status" style="margin-bottom:16px"><Icon name="info" size={16} /><span>Você tem uma partida em andamento no servidor. Ela continua de onde parou.</span> <Btn size="sm" onClick={doResume}>Retomar partida</Btn></div> : null} />
  </>;
}

function SetupScreen({ onStart, banner }: { onStart: (c: Setup) => void; banner?: preact.JSX.Element | null }) {
  useMemo(() => ensureStarterDeck(), []);
  const encounter = useMemo(encounterFromHash, []);
  const enc = encounter ? encounterById(encounter) : undefined;
  const st = useStore(decksStore);
  useMyUnits();
  const [kind, setKind] = useState<MatchKindUi>('npc');
  const pvpModes = MODE_LIST.filter(m => m.kind === 'pvp');
  const mode = kind === 'npc' ? modeOf('pve-treino') : modeOf(pvpModes.some(m => m.id === st.modeId) ? st.modeId : 'imperial');
  const [deckId, setDeckId] = useState(st.activeId ?? st.decks[0]?.id ?? '');
  const [difficulty, setDiff] = useState<Difficulty>('normal');
  const deck = st.decks.find(d => d.id === deckId) ?? st.decks[0];
  const rep = deckReport(deck, mode);
  return (
    <div class="screen battle-setup">
      <PageHead eyebrow="Partidas no servidor local" title="Arena" em="de duelo" sub="O servidor decide tudo: sorteios, resolução, cronômetro, resultado e recompensas. O cliente só envia a sua escolha." />
      {banner}
      {enc && <div class="validity ok" role="status" data-testid="campaign-banner" style="margin-bottom:16px"><Icon name="flag" size={16} /><span>Campanha · {chapterOf(enc.id)?.title} · {enc.title}. Dificuldade definida pelo encontro ({enc.difficulty}).</span> <a class="btn btn--ghost btn--sm" href="#/battle">Sair da campanha</a></div>}
      <div class="setup-grid">
        <section class="panel panel--glass stack">
          <h2 class="panel__title">1 · Tipo de partida</h2>
          {!enc && <div class="seg" role="group" aria-label="Tipo de partida">
            <button aria-pressed={kind === 'npc'} onClick={() => setKind('npc')}>Contra NPC</button>
            <button aria-pressed={kind === 'casual'} onClick={() => setKind('casual')}>PvP casual</button>
            <button aria-pressed={kind === 'ranqueada'} onClick={() => setKind('ranqueada')}>PvP ranqueada</button>
          </div>}
          {kind !== 'npc' && <div class="row row--wrap" role="radiogroup" aria-label="Arena">
            {pvpModes.map(m => <button key={m.id} role="radio" aria-checked={m.id === mode.id} class={`chip chip--btn ${m.id === mode.id ? 'is-on' : ''}`} onClick={() => decksStore.set({ modeId: m.id })}>{m.name} · {m.starLimit}★</button>)}
          </div>}
          {(() => { const bg = arenaBg(mode.id); return bg && (
            <figure class="arena-preview"><img src={bg.src} width={bg.width} height={bg.height} alt={`Cenário provisório da ${mode.name}`} loading="lazy" decoding="async" />
              <figcaption class="tiny muted">Cenário provisório — só fundo, não altera regras.</figcaption></figure>); })()}
          <dl class="kv small">
            <dt>Arena</dt><dd>{mode.name} · {mode.starLimit}★</dd>
            <dt>Vida / Energia</dt><dd class="num">{mode.startLife} / {mode.startEnergy}</dd>
            <dt>Rodadas</dt><dd class="num">{mode.rounds} · {mode.decisionSeconds}s por decisão</dd>
            <dt>Recompensas</dt><dd>{kind === 'npc' ? 'Créditos 60/35/20 (vitória/empate/derrota), créditos só nas primeiras partidas do dia contra NPC; XP sempre.' : 'Créditos 75/44/25; XP ×1,25 nas unidades.'} Primeira vitória do dia: +100. Quem abandona não recebe nada.</dd>
            {kind === 'ranqueada' && <><dt>Ranking</dt><dd>MMR oculto (Elo) + pontos de rank visíveis (+30 / −20 / +5).</dd></>}
          </dl>
        </section>
        <section class="panel panel--glass stack">
          <h2 class="panel__title">2 · Deck</h2>
          {st.decks.length ? <select class="select" value={deck?.id} onChange={e => setDeckId((e.target as HTMLSelectElement).value)} aria-label="Deck">{st.decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select> : <p class="muted">Nenhum deck salvo.</p>}
          <div class={`validity ${rep.ok ? 'ok' : 'warn'}`} role="status"><Icon name={rep.ok ? 'check' : 'info'} size={16} />
            <span>{rep.ok ? `Deck válido · ${rep.stars}/${mode.starLimit}★` : rep.messages.map((m, i) => <span key={i} style="display:block">{m}</span>)}</span></div>
          <a class="btn btn--secondary btn--sm" href="#/decks"><Icon name="decks" size={16} />Editar decks</a>
        </section>
        <section class="panel panel--glass stack">
          <h2 class="panel__title">3 · {kind === 'npc' ? 'Oponente (NPC)' : 'Fila'}</h2>
          {kind === 'npc' ? <>
            {!enc && <div class="seg" role="group" aria-label="Dificuldade">{DIFFICULTIES.map(d => <button key={d.id} aria-pressed={difficulty === d.id} onClick={() => setDiff(d.id)} title={d.text}>{d.name}</button>)}</div>}
            {!enc && <p class="small muted">{DIFFICULTIES.find(d => d.id === difficulty)?.text}</p>}
            <p class="small muted">O NPC roda no servidor e decide só com as informações públicas. Nunca vê a sua escolha secreta.</p>
          </> : <p class="small muted">Pareamento com outro jogador conectado neste servidor, no mesmo modo e com MMR próximo. Para testar sozinho, abra uma segunda janela anônima com outra conta.</p>}
          <Btn class="btn--cta" size="lg" icon="battle" disabled={!rep.ok || !deck} onClick={() => deck && onStart({ kind: enc ? 'npc' : kind, modeId: mode.id, deckId: deck.id, difficulty, encounter: enc?.id })}>{enc ? 'Iniciar encontro' : kind === 'npc' ? 'Iniciar partida' : 'Entrar na fila'}</Btn>
        </section>
      </div>
    </div>
  );
}

/* ====================================================================== battle */
type Disp = Record<Side, { life: number; energy: number }>;
interface Stage { mine?: Fighter; theirs?: Fighter; theirsDown: boolean; mineDown: boolean; atk?: Record<Side, number>; base?: Record<Side, { p: number; e: number }>; anim: Record<Side, string>; winner?: Side }
interface Floater { id: number; side: Side; text: string; kind: 'dmg' | 'heal' | 'block' | 'text' | 'energy' }

function Battle({ host, cfg, onExit, onAgain }: { host: RemoteMatchHost; cfg: Setup; onExit: () => void; onAgain: (c: Setup) => void }) {
  const fx = useFx();
  const [v, setV] = useState<PlayerView>(() => host.view());
  const [now, setNow] = useState(Date.now());
  const [sel, setSel] = useState<number | null>(null);
  const [energy, setEnergy] = useState(1);
  const [fury, setFury] = useState(false);
  const [presenting, setPresenting] = useState<RoundRecord | null>(null);
  const [disp, setDisp] = useState<Disp | null>(null);
  const [stage, setStage] = useState<Stage>({ theirsDown: true, mineDown: false, anim: { p1: 'idle', p2: 'idle' } });
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [banner, setBanner] = useState<{ text: string; side?: Side; tone?: string } | null>(null);
  const [finisher, setFinisher] = useState<{ origin: string; color: string } | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [reward, setReward] = useState<Settlement | null | 'loading'>(null);
  const [inspect, setInspect] = useState<Fighter | null>(null);
  const [histOpen, setHistOpen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const part = useRef<ParticleHandle>(null);
  const arena = useRef<HTMLDivElement>(null);
  const slot = { p1: useRef<HTMLDivElement>(null), p2: useRef<HTMLDivElement>(null) };
  const alive = useRef(true); useEffect(() => () => { alive.current = false; }, []);
  const skip = useRef(false);
  const finished = useRef(false);
  const presentingRef = useRef(false);
  const fid = useRef(0);
  const reduced = fx.reduced;
  const me: Side = 'p1', opp: Side = 'p2';

  /* host wiring */
  useEffect(() => {
    host.onError = (msg) => toast(`Servidor: ${msg}`);
    const off = host.on(e => {
      if (!alive.current) return;
      setV(host.view());
      if (e === 'update' && host.view().result && !finished.current && !presentingRef.current) finish(host.view());
      if (e === 'opponentConfirmed') audio.sfx('deselect');
      if (e === 'reveal') { const vv = host.view(); present(vv.rounds[vv.rounds.length - 1], vv); }
    });
    const t = setInterval(() => { const n = Date.now(); host.tick(n); setNow(n); }, 200);
    audio.sfx('enter');
    return () => { off(); clearInterval(t); };
  }, []);
  // energy default per round: spread evenly, inside bounds
  useEffect(() => {
    if (v.status !== 'selecting' && v.status !== 'waiting') return;
    setSel(null); setFury(false);
    const remaining = v.mode.rounds - v.round + 1;
    setEnergy(Math.max(v.bounds.min, Math.min(v.bounds.max, Math.round(v.players[me].energy / remaining))));
  }, [v.round, v.status === 'selecting' || v.status === 'waiting']);

  const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, skip.current ? 0 : ms * (reduced ? 0.55 : 1)));
  const center = (el: HTMLElement | null) => {
    const s = arena.current?.getBoundingClientRect(); const r = el?.getBoundingClientRect();
    if (!s || !r) return { x: 0, y: 0 };
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
  };
  const sys = () => (reduced || fx.particles === 0 ? null : part.current?.sys ?? null);
  const n = (k: number) => Math.round(k * Math.max(0.3, fx.particles));
  const float = (side: Side, text: string, kind: Floater['kind']) => { const id = ++fid.current; setFloaters(f => [...f, { id, side, text, kind }]); setTimeout(() => alive.current && setFloaters(f => f.filter(x => x.id !== id)), 1400); };
  const doFlash = (c: string) => { setFlash(c); setTimeout(() => alive.current && setFlash(null), 200); };

  /** Presentation of a resolved RoundRecord. Reads numbers only; never decides anything. */
  async function present(rec: RoundRecord, vv: PlayerView) {
    presentingRef.current = true;
    try { await presentRound(rec, vv); } finally { presentingRef.current = false; }
  }
  async function presentRound(rec: RoundRecord, vv: PlayerView) {
    skip.current = false;
    setPresenting(rec);
    const mine = vv.players[me].hand[rec.actions[me].slot], theirs = vv.players[opp].hand[rec.actions[opp].slot];
    const fc = (sd: Side) => (rec.actions[sd].fury && vv.mode.fury ? vv.mode.fury.cost : 0);
    const L = { ...rec.lifeBefore }, E = { p1: rec.energyBefore.p1 - rec.actions.p1.energy - fc('p1'), p2: rec.energyBefore.p2 - rec.actions.p2.energy - fc('p2') };
    setDisp({ p1: { life: L.p1, energy: rec.energyBefore.p1 }, p2: { life: L.p2, energy: rec.energyBefore.p2 } });
    setStage({ mine, theirs, theirsDown: true, mineDown: false, anim: { p1: 'idle', p2: 'enter' } });
    await sleep(500);
    // 4 consume energy · 5 simultaneous reveal
    setDisp({ p1: { life: L.p1, energy: E.p1 }, p2: { life: L.p2, energy: E.p2 } });
    audio.sfx('energy'); setStage(s => ({ ...s, anim: { p1: 'charge', p2: 'charge' } }));
    float(me, `⚡ ${rec.actions[me].energy}`, 'energy'); float(opp, `⚡ ${rec.actions[opp].energy}`, 'energy');
    for (const sd of [me, opp]) if (rec.actions[sd].fury) { float(sd, 'FÚRIA!', 'dmg'); audio.sfx('fury'); }
    await sleep(600);
    audio.sfx('whoosh'); setStage(s => ({ ...s, anim: { p1: 'flip', p2: 'flip' } })); await sleep(260);
    setStage(s => ({ ...s, theirsDown: false })); audio.sfx(`reveal-${Math.min(6, Math.max(1, Math.round((rec.calc.p1.attack + rec.calc.p2.attack) / 40)))}` as 'reveal-1');
    await sleep(380);
    setStage(s => ({ ...s, anim: { p1: 'idle', p2: 'idle' }, base: { p1: { p: rec.calc.p1.power, e: rec.calc.p1.energy }, p2: { p: rec.calc.p2.power, e: rec.calc.p2.energy } } }));
    // 7–11 abilities, blocks, modifiers (banners name the source)
    const shown = rec.modifiers.filter(m => ['power', 'attack', 'attackPct', 'block', 'protect'].includes(m.stat) || (m.stat === 'status' && m.note?.includes('chance')));
    for (const m of shown.slice(0, 5)) {
      const isBlock = m.stat === 'block' || !!m.cancelled;
      setBanner({ text: `${m.sourceName}${isBlock ? ' · ' + (m.note ?? 'cancelado') : ''}`, side: m.side, tone: isBlock ? 'block' : m.source });
      audio.sfx(isBlock ? 'block' : 'ability');
      const c = center(slot[m.side].current);
      if (isBlock) { float(m.side === me ? opp : me, 'BLOQUEIO', 'block'); sys()?.ring(c.x, c.y, '#4aa0ff', 240); }
      else sys()?.burst(c.x, c.y, n(26), '#c9b0ff', { kind: 'sparkles', speed: 220, life: 0.9, size: 2.2, g: -40 });
      await sleep(isBlock ? 850 : 700);
    }
    setBanner(null);
    // 10–11 attack count-up
    const steps = reduced || skip.current ? 1 : 14;
    for (let i = 1; i <= steps; i++) { setStage(s => ({ ...s, atk: { p1: Math.round(rec.calc.p1.attack * i / steps), p2: Math.round(rec.calc.p2.attack * i / steps) } })); await sleep(45); }
    await sleep(350);
    // 12 winner + tie-break
    const w = rec.winner, l: Side = w === 'p1' ? 'p2' : 'p1';
    const tie = tieText(rec);
    if (tie) { setBanner({ text: tie, tone: 'tie' }); await sleep(1300); setBanner(null); }
    setStage(s => ({ ...s, winner: w, anim: { ...s.anim, [w]: 'strike', [l]: 'wait' } as Record<Side, string> }));
    audio.sfx('whoosh'); await sleep(230);
    // 13–14 damage
    audio.sfx('impact'); doFlash('rgba(255,255,255,.7)'); if (!reduced) { setShake(true); setTimeout(() => alive.current && setShake(false), 400); }
    const a = arena.current?.getBoundingClientRect(); if (a) { sys()?.ring(a.width / 2, a.height / 2, '#fff3d0', 320); sys()?.burst(a.width / 2, a.height / 2, n(44), '#ffd88a', { speed: 500, life: 0.8, size: 3, g: 380 }); }
    setStage(s => ({ ...s, anim: { ...s.anim, [l]: 'hit' } as Record<Side, string> }));
    const afterHit = Math.max(0, L[l] - rec.damage);
    float(l, `−${rec.damage}`, 'dmg');
    const damageMods = rec.modifiers.filter(m => m.stat === 'damage' || m.stat === 'damageTaken');
    if (damageMods.length) { setBanner({ text: damageMods.map(m => `${m.sourceName} (${m.amount > 0 ? '+' : ''}${m.amount})`).join(' · '), tone: 'damage' }); }
    L[l] = afterHit; setDisp(d => d && ({ ...d, [l]: { ...d[l], life: afterHit } }));
    await sleep(850); setBanner(null);
    setStage(s => ({ ...s, anim: { p1: 'idle', p2: 'idle' } }));
    // 15 immediate KO
    if (rec.koAfterDamage) { await finisherFx(w, rec.calc[w].characterId, l); }
    else {
      // 16 post effects
      const post = rec.modifiers.filter(m => m.stat === 'life' || m.stat === 'energy');
      for (const m of post) {
        float(m.side, `${m.stat === 'life' ? '♥' : '⚡'} ${m.amount > 0 ? '+' : ''}${m.amount}`, m.amount >= 0 ? 'heal' : 'dmg');
        setBanner({ text: `${m.sourceName}${m.note ? ' · ' + m.note : ''}`, side: m.side, tone: 'post' }); audio.sfx(m.amount >= 0 ? 'coin' : 'block');
        await sleep(650);
      }
      setBanner(null);
      setDisp({ p1: { life: rec.lifeAfter.p1, energy: rec.energyAfter.p1 }, p2: { life: rec.lifeAfter.p2, energy: rec.energyAfter.p2 } });
      // 17 KO from post effects
      if (rec.koAfterEffects) { const loser: Side | null = rec.lifeAfter.p1 === 0 && rec.lifeAfter.p2 === 0 ? null : rec.lifeAfter.p1 === 0 ? 'p1' : 'p2'; if (loser) await finisherFx(loser === 'p1' ? 'p2' : 'p1', rec.calc[loser === 'p1' ? 'p2' : 'p1'].characterId, loser); else { audio.sfx('ko'); await sleep(900); } }
      await sleep(500);
    }
    setDisp({ p1: { life: rec.lifeAfter.p1, energy: rec.energyAfter.p1 }, p2: { life: rec.lifeAfter.p2, energy: rec.energyAfter.p2 } });
    if (!alive.current) return;
    const after = host.view();
    if (after.result) { await sleep(400); finish(after); return; }
    host.ack(); setPresenting(null); setDisp(null); setStage({ theirsDown: true, mineDown: false, anim: { p1: 'idle', p2: 'idle' } });
    host.startRound(Date.now());
  }
  async function finisherFx(w: Side, characterId: string, l: Side) {
    const origin = RULESET.characters[characterId].origin; const o = ORIGINS[origin];
    setFinisher({ origin: o.name, color: o.primary }); audio.sfx('ko'); doFlash(`${o.primary}66`); if (!reduced) { setShake(true); setTimeout(() => alive.current && setShake(false), 500); }
    setStage(s => ({ ...s, anim: { ...s.anim, [l]: 'ko', [w]: 'win' } as Record<Side, string> }));
    const c = center(slot[l].current); sys()?.burst(c.x, c.y, n(70), o.primary, { kind: 'shard', speed: 560, life: 1.2, size: 5, g: 700 }); sys()?.ring(c.x, c.y, o.primary, 340);
    await sleep(1500); setFinisher(null);
  }
  function finish(after: PlayerView) {
    if (finished.current) return; finished.current = true;
    setReward('loading');
    host.settlement().then(st => { if (alive.current) setReward(st); refresh().catch(() => {}); });
    const r = resultText(after.result!, me);
    audio.sfx(r.tone === 'win' ? 'victory' : r.tone === 'loss' ? 'defeat' : 'reveal-3');
    if (r.tone === 'win') { const a = arena.current?.getBoundingClientRect(); if (a) for (let i = 0; i < 3; i++) sys()?.burst(a.width / 2 + (i - 1) * 140, a.height / 3, n(40), ['#ffe08a', '#f1c768', '#fff3d0'][i], { kind: 'sparkles', speed: 380, life: 1.6, size: 2.6, g: 160 }); }
    setShowResult(true);
  }

  /* intro */
  if (v.status === 'aborted') return <div class="screen"><PageHead title="Partida" em="cancelada" /><div class="validity warn">{host.aborted?.join(' ')}</div><Btn onClick={onExit}>Voltar</Btn></div>;

  const P = v.players[me], O = v.players[opp];
  const life = (s: Side) => disp?.[s].life ?? v.players[s].life;
  const en = (s: Side) => disp?.[s].energy ?? v.players[s].energy;
  const remaining = v.deadline ? Math.max(0, Math.ceil((v.deadline - now) / 1000)) : null;
  const selecting = v.status === 'selecting' || v.status === 'waiting';
  const locked = !!v.myPending;
  const selF = sel !== null ? P.hand[sel] : null;
  const results = (sd: Side): Record<number, 'win' | 'lose'> => Object.fromEntries(v.rounds.map(rr => [rr.actions[sd].slot, rr.winner === sd ? 'win' : 'lose']));
  const confirm = async () => {
    if (sel === null) { toast('Escolha uma carta.'); return; }
    const useFury = fury && !!v.mode.fury && v.bounds.max - v.mode.fury.cost >= v.bounds.min;
    const fc = useFury ? v.mode.fury!.cost : 0;
    const bet = Math.max(v.bounds.min, Math.min(energy, v.bounds.max - fc));
    const err = await host.submit(sel, bet, useFury);
    if (err) toast(`Ação recusada pelo servidor: ${err}`); else audio.sfx('select');
  };
  const forfeit = async () => { if (confirmDialog('Abandonar a partida? Quem abandona não recebe recompensa e perde a partida.')) await host.forfeit(); };

  return (
    <div class={`screen battle ${shake ? 'is-shaking' : ''}`} data-status={v.status}>
      {/* ---------------- HUD */}
      <header class="b-hud">
        <PlayerHud p={O} side="opp" life={life(opp)} energy={en(opp)} max={v.mode.startLife} maxE={v.mode.startEnergy} status={selecting ? (O.confirmed ? 'Confirmou' : 'Pensando…') : ''} />
        <div class="b-round">
          <span class="eyebrow">{v.mode.name}</span>
          <b class="display">Rodada {Math.max(1, v.round)}/{v.mode.rounds}</b>
          {selecting && remaining !== null && <span class={`b-timer ${remaining <= 5 ? 'is-low' : ''}`} role="timer" aria-live="off"><Icon name="clock" size={14} /> {remaining}s</span>}
        </div>
        <PlayerHud p={P} side="me" life={life(me)} energy={en(me)} max={v.mode.startLife} maxE={v.mode.startEnergy} status={locked && selecting ? 'Confirmado' : ''} />
      </header>
      {v.mutators?.[opp] && <p class="b-boss small" data-testid="boss-rule" role="note"><b>Mecânica do chefe · {v.mutators[opp]!.boss}:</b> {v.mutators[opp]!.text}</p>}

      <div class="b-body">
        {/* opponent hand (public) */}
        <HandRow hand={O.hand} side="opp" origins={O.origins} results={results(opp)} onInspect={setInspect} />

        {/* center clash */}
        <div ref={arena} class={`b-arena ${presenting || v.status === 'intro' || showResult || (selecting && !locked && selF) ? 'is-open' : ''}`}>
          <div class="b-arena__bg">{(() => { const bg = arenaBg(v.mode.id); return bg && <img class="b-arena__backdrop" src={bg.src} width={bg.width} height={bg.height} alt="" aria-hidden="true" decoding="async" />; })()}</div>
          <div ref={slot.p1} class="b-slot b-slot--me" data-anim={stage.anim.p1}>
            {presenting && stage.mine ? <Card view={fighterView(stage.mine)} variant="arena" interactive={false} /> : selF ? <Card view={fighterView(selF)} variant="arena" interactive={false} selected /> : <div class="b-slot__empty">{selecting ? 'Escolha uma carta' : ''}</div>}
            {stage.atk && <AtkBadge v={stage.atk.p1} base={stage.base?.p1} win={stage.winner === 'p1'} />}
          </div>
          <div class="b-vs">VS</div>
          <div ref={slot.p2} class="b-slot b-slot--opp" data-anim={stage.anim.p2}>
            {presenting && stage.theirs ? <Card view={fighterView(stage.theirs)} variant="arena" faceDown={stage.theirsDown} interactive={false} /> : <div class={`b-slot__empty ${O.confirmed ? 'is-locked' : ''}`}>{O.confirmed ? <><Icon name="lock" size={28} /><span>Escolha secreta confirmada</span></> : selecting ? <span>Oponente escolhendo…</span> : ''}</div>}
            {stage.atk && <AtkBadge v={stage.atk.p2} base={stage.base?.p2} win={stage.winner === 'p2'} />}
          </div>
          {floaters.map(f => <span key={f.id} class={`floater floater--${f.kind} b-floater--${f.side === me ? 'me' : 'opp'}`}>{f.text}</span>)}
          {banner && <div class={`b-banner b-banner--${banner.tone ?? ''} ${banner.side ? `b-banner--${banner.side === me ? 'me' : 'opp'}` : ''}`}><span>{banner.text}</span></div>}
          {finisher && <div class="b-finisher" style={`--c:${finisher.color}`}><span class="eyebrow">{finisher.origin}</span><b>K.O.</b></div>}
          {flash && <div class="cstage__flash" style={`background:${flash}`} />}
          <ParticleCanvas ref={part} kind={null} rate={0} max={420} class="cstage__particles" />
          {presenting && !showResult && <button class="b-skip btn btn--ghost btn--sm" onClick={() => { skip.current = true; }}>Pular animação</button>}
          {selecting && !locked && selF && !presenting && <BetPanel f={selF} v={v} energy={energy} fury={fury} setEnergy={setEnergy} setFury={setFury} onCancel={() => setSel(null)} onConfirm={confirm} />}
          {v.status === 'intro' && <Intro v={v} onStart={() => { audio.sfx('click'); host.startRound(Date.now()); }} />}
        </div>

        {/* my hand + controls */}
        <HandRow hand={P.hand} side="me" origins={P.origins} results={results(me)} selected={locked ? v.myPending!.slot : sel} disabled={!selecting || locked} onPick={i => { setSel(i); audio.sfx('select'); }} onInspect={setInspect} />
        <div class="b-controls panel panel--glass">
          {selecting && !locked && !selF && <div class="b-wait"><Icon name="battle" size={18} /> Escolha uma das suas cartas para apostar energia.</div>}
          {selecting && locked && <div class="b-wait"><Icon name="lock" size={18} /> Aposta travada: {charName(P.hand[v.myPending!.slot].characterId)} com {v.myPending!.energy} de energia{v.myPending!.fury ? ' + Fúria' : ''}. {O.confirmed ? 'Revelando…' : 'Aguardando o oponente.'}</div>}
          {!selecting && !showResult && v.status !== 'intro' && <div class="b-wait muted">Resolvendo a rodada…</div>}
          <button class="btn btn--ghost btn--sm" onClick={() => setHistOpen(o => !o)} aria-expanded={histOpen}><Icon name="scroll" size={16} />Histórico ({v.rounds.length})</button>
          {!v.result && <button class="btn btn--ghost btn--sm" onClick={forfeit}><Icon name="close" size={16} />Abandonar</button>}
          {host.connection === 'reconnecting' && <span class="chip" role="status">Reconectando ao servidor…</span>}
        </div>
        {histOpen && <History rounds={v.rounds} v={v} />}
      </div>

      {inspect && <InspectFighter f={inspect} onClose={() => setInspect(null)} />}
      {showResult && v.result && <ResultPanel v={v} reward={reward} onExit={onExit} onAgain={() => onAgain(cfg)} />}
      <p class="b-disclaimer small muted">Partida no servidor local (ID {v.matchId.slice(0, 10)}…). Resultado calculado pelo servidor com o motor {v.rulesetId}/{v.engineVersion}; as animações só apresentam o resultado.</p>
    </div>
  );
}

function PlayerHud({ p, side, life, energy, max, maxE, status }: { p: PlayerPublic; side: 'me' | 'opp'; life: number; energy: number; max: number; maxE: number; status: string }) {
  return (
    <div class={`b-player b-player--${side}`}>
      <div class="b-player__name"><b>{p.name}</b>{p.kind === 'npc' && <span class="chip">NPC</span>}{status && <span class={`b-status ${status === 'Confirmou' || status === 'Confirmado' ? 'is-ok' : ''}`}>{status}</span>}</div>
      <div class="b-meter b-meter--life" aria-label={`Vida ${life} de ${max}`}><Icon name="heart" size={14} /><div class="bar bar--life"><i style={`--v:${(life / max) * 100}%`} /></div><b class="num">{life}</b></div>
      <div class="b-meter b-meter--energy" aria-label={`Energia ${energy}`}><Icon name="energy" size={14} /><div class="bar bar--energy bar--thin"><i style={`--v:${(energy / maxE) * 100}%`} /></div><b class="num">{energy}</b></div>
      <div class="small muted">Rodadas vencidas: {p.roundsWon}{p.statuses.length ? ` · ${p.statuses.map(s => `${s.kind === 'poison' ? 'Veneno' : 'Regeneração'} ${s.amount}`).join(', ')}` : ''}{p.afkSuspected ? ' · ausente?' : ''}</div>
    </div>
  );
}

function HandRow({ hand, side, origins, results = {}, selected, disabled, onPick, onInspect }: { hand: Fighter[]; side: 'me' | 'opp'; origins: OriginStatus[]; results?: Record<number, 'win' | 'lose'>; selected?: number | null; disabled?: boolean; onPick?: (i: number) => void; onInspect: (f: Fighter) => void }) {
  return (
    <div class={`b-hand b-hand--${side}`}>
      <div class="b-origins" aria-label={side === 'me' ? 'Seus bônus de origem' : 'Bônus de origem do oponente'}>
        {origins.map(o => <span key={o.origin} class={`b-origin ${o.active ? 'is-on' : ''}`} title={`${o.bonus ? `${o.bonus.name}: ${o.bonus.ability.text}` : 'Sem bônus de origem neste conjunto de regras.'} ${o.active ? `Ativo (${o.count} personagens distintos: ${o.characters.map(charName).join(', ')})` : `Inativo: ${o.count} de 2 personagens necessários`}`}>
          <OriginSymbol origin={o.origin} size={14} color={ORIGINS[o.origin].primary} />{ORIGINS[o.origin].name}<em>{o.active ? `${o.bonus?.name} ativo` : o.bonus ? `${o.count}/2` : 'sem bônus'}</em></span>)}
      </div>
      <div class="b-hand__cards">
        {hand.map((f, i) => {
          const view = fighterView(f);
          const can = side === 'me' && !disabled && !f.used;
          return (
            <div key={f.unitId} class={`b-card ${f.used ? 'is-used' : ''} ${results[i] ? `is-${results[i]}` : ''} ${selected === i ? 'is-sel' : ''}`}>
              <button class="b-card__btn" disabled={!can} aria-pressed={selected === i} aria-label={`${view.name}: poder ${f.basePower}, dano ${f.baseDamage}${f.used ? ', já usada' : ''}`} onClick={() => can && onPick?.(i)}>
                <Card view={view} variant="compact" interactive={false} dimmed={f.used && results[i] !== 'win'} />
              </button>
              {f.used && <span class={`b-card__used ${results[i] === 'win' ? 'is-win' : ''}`}>{results[i] === 'win' ? 'Venceu' : results[i] === 'lose' ? 'Perdeu' : 'Usada'} · R{f.usedRound}</span>}
              <button class="b-card__info iconbtn" aria-label={`Detalhes de ${view.name}`} onClick={() => onInspect(f)}><Icon name="info" size={14} /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BetPanel({ f, v, energy, fury, setEnergy, setFury, onCancel, onConfirm }: { f: Fighter; v: PlayerView; energy: number; fury: boolean; setEnergy: (n: number) => void; setFury: (b: boolean) => void; onCancel: () => void; onConfirm: () => void }) {
  const fc = v.mode.fury?.cost ?? 0, fd = v.mode.fury?.damage ?? 0;
  const max = Math.max(v.bounds.min, v.bounds.max - (fury ? fc : 0));
  const furyOk = !!v.mode.fury && v.bounds.max - fc >= v.bounds.min;
  if (fury && !furyOk) fury = false;
  const e = Math.min(energy, max);
  const set = (n: number) => { setEnergy(Math.max(v.bounds.min, Math.min(max, n))); audio.sfx('energy'); };
  const left = v.players.p1.energy - e - (fury ? fc : 0);
  const view = fighterView(f);
  return (
    <div class="b-bet" role="dialog" aria-label={`Aposta com ${view.name}`}>
      <div class="b-bet__card"><Card view={view} variant="arena" interactive={false} selected /></div>
      <div class="b-bet__panel">
        <b class="display b-bet__name">{view.name}</b>
        <div class="b-bet__stats"><span>Poder <b class="num">{f.basePower}</b></span><span>Dano <b class="num">{f.baseDamage}{fury ? <em> +{fd}</em> : null}</b></span></div>
        <span class="label">Energia apostada</span>
        <div class="b-bet__row">
          <button class="b-bet__mm" onClick={() => set(v.bounds.min)} aria-label="Energia mínima">MIN</button>
          <button class="iconbtn" aria-label="Menos energia" disabled={e <= v.bounds.min} onClick={() => set(e - 1)}><Icon name="minus" /></button>
          <b class="display b-bet__val num" aria-live="polite">{e}</b>
          <button class="iconbtn" aria-label="Mais energia" disabled={e >= max} onClick={() => set(e + 1)}><Icon name="plus" /></button>
          <button class="b-bet__mm" onClick={() => set(max)} aria-label="Energia máxima">MAX</button>
        </div>
        {v.mode.fury && <label class={`b-bet__fury ${fury ? 'is-on' : ''} ${furyOk ? '' : 'is-off'}`}>
          <input type="checkbox" checked={fury && furyOk} disabled={!furyOk} onChange={(ev) => { const on = (ev.target as HTMLInputElement).checked; setFury(on); if (on) setEnergy(Math.min(e, Math.max(v.bounds.min, v.bounds.max - fc))); audio.sfx(on ? 'fury' : 'deselect'); }} />
          <Icon name="fury" size={18} /><span><b>Fúria</b> +{fd} de dano se vencer · custa {fc} de energia{furyOk ? '' : ' (sem energia suficiente)'}</span>
        </label>}
        <div class="b-bet__calc">
          <span>Ataque <b class="num">{f.basePower} × ({e}+1) = {f.basePower * (e + 1)}</b></span>
          <span>Dano se vencer <b class="num">{f.baseDamage + (fury ? fd : 0)}</b></span>
          <span class="muted">Sobra {left} de energia · reserva {v.bounds.reserve} · prévia sem habilidades e bônus</span>
        </div>
        <div class="b-bet__actions">
          <Btn variant="ghost" onClick={onCancel}>Trocar carta</Btn>
          <Btn class="btn--cta" size="lg" icon="check" onClick={onConfirm}>Confirmar</Btn>
        </div>
      </div>
    </div>
  );
}

function AtkBadge({ v, base, win }: { v: number; base?: { p: number; e: number }; win: boolean }) {
  return <div class={`b-atk ${win ? 'is-win' : ''}`}><span class="small">Ataque</span><b class="display num">{v}</b>{base && <span class="small muted">{base.p} × ({base.e}+1)</span>}</div>;
}

function Intro({ v, onStart }: { v: PlayerView; onStart: () => void }) {
  const O = v.players.p2, P = v.players.p1;
  const act = (os: OriginStatus[]) => os.filter(o => o.active && o.bonus);
  useEffect(() => { const t = setTimeout(onStart, 9000); return () => clearTimeout(t); }, []);
  return (
    <div class="b-intro" role="dialog" aria-label="Apresentação da partida">
      <span class="eyebrow">Oponente</span>
      <b class="display b-intro__name">{O.name}</b>
      <p class="small">Mãos sorteadas: 4 de 8 cartas de cada lado (uniforme, sem reposição, registrado). Ambas são públicas; só a escolha de cada rodada é secreta.</p>
      <div class="b-intro__bonus">
        <div><span class="label">Seus bônus</span>{act(P.origins).length ? act(P.origins).map(o => <p key={o.origin} class="small"><b>{o.bonus?.name}</b> ({ORIGINS[o.origin].name}): {o.bonus?.ability.text}</p>) : <p class="small muted">Nenhum bônus ativo.</p>}</div>
        <div><span class="label">Bônus do oponente</span>{act(O.origins).length ? act(O.origins).map(o => <p key={o.origin} class="small"><b>{o.bonus?.name}</b> ({ORIGINS[o.origin].name}): {o.bonus?.ability.text}</p>) : <p class="small muted">Nenhum bônus ativo.</p>}</div>
      </div>
      <Btn class="btn--cta" icon="play" onClick={onStart}>Começar</Btn>
    </div>
  );
}

function History({ rounds, v }: { rounds: RoundRecord[]; v: PlayerView }) {
  if (!rounds.length) return <div class="b-history panel panel--glass small muted">Nenhuma rodada resolvida ainda.</div>;
  return (
    <div class="b-history panel panel--glass">
      {rounds.map(r => {
        const mine = v.players.p1.hand[r.actions.p1.slot], theirs = v.players.p2.hand[r.actions.p2.slot];
        return (
          <details key={r.round} class="b-hist">
            <summary><b>R{r.round}</b> · {mine.name} ({r.actions.p1.energy}⚡, ataque {r.calc.p1.attack}) × {theirs.name} ({r.actions.p2.energy}⚡, ataque {r.calc.p2.attack}) → <b class={r.winner === 'p1' ? 'is-win' : 'is-loss'}>{r.winner === 'p1' ? 'você venceu' : 'oponente venceu'}</b>, dano {r.damage}{r.actions.p1.auto ? ' · sua ação foi automática (tempo esgotado)' : ''}</summary>
            <ul class="small">
              <li>Poder efetivo: você {r.calc.p1.power} (base {r.calc.p1.basePower}) · oponente {r.calc.p2.power} (base {r.calc.p2.basePower})</li>
              <li>Ataque base: {r.calc.p1.baseAttack} × {r.calc.p2.baseAttack} → final {r.calc.p1.attack} × {r.calc.p2.attack}</li>
              {tieText(r) && <li>{tieText(r)}</li>}
              <li>Iniciativa sorteada: {r.initiative === 'p1' ? 'você' : 'oponente'} (só usada se tudo empatar)</li>
              {r.modifiers.map((m, i) => <li key={i}>{modText(m, 'p1')}</li>)}
              <li>Vida: {r.lifeBefore.p1}→{r.lifeAfter.p1} · {r.lifeBefore.p2}→{r.lifeAfter.p2} | Energia: {r.energyBefore.p1}→{r.energyAfter.p1} · {r.energyBefore.p2}→{r.energyAfter.p2}</li>
              {r.rolls.map((x, i) => <li key={i} class="muted">Sorteio #{x.n} {x.kind} ({x.context}): {x.value} de {x.range}</li>)}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

function InspectFighter({ f, onClose }: { f: Fighter; onClose: () => void }) {
  const view = fighterView(f);
  return (
    <div class="overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="modal panel b-inspect" role="dialog" aria-modal="true" aria-label={view.name}>
        <div class="b-inspect__card"><Card view={view} variant="inspect" /></div>
        <div class="stack">
          <div class="row"><h3 class="grow">{view.name}</h3><button class="iconbtn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></div>
          <dl class="kv small"><dt>Poder</dt><dd class="num">{f.basePower}</dd><dt>Dano</dt><dd class="num">{f.baseDamage}</dd><dt>Custo</dt><dd class="num">{f.stars}★</dd><dt>Origem</dt><dd>{ORIGINS[f.origin].name}</dd></dl>
          {f.abilities.map(a => <p key={a.id} class="small"><b>{a.name}</b>{a.chance !== undefined ? ` (chance ${Math.round(a.chance * 100)}%)` : ''}: {a.text}</p>)}
          <p class="small muted">IVs desta cópia não alteram o combate nesta versão (contrato neutro).</p>
        </div>
      </div>
    </div>
  );
}

function ResultPanel({ v, reward, onExit, onAgain }: { v: PlayerView; reward: Settlement | null | 'loading'; onExit: () => void; onAgain: () => void }) {
  const r = resultText(v.result!, 'p1');
  return (
    <div class="overlay b-result-wrap">
      <div class={`modal panel b-result b-result--${r.tone}`} role="dialog" aria-modal="true" aria-label={r.title}>
        <span class="eyebrow">Fim da partida</span>
        <b class="display b-result__title">{r.title}</b>
        <p>{r.reason}.</p>
        <dl class="kv small">
          <dt>Vida final</dt><dd class="num">{v.players.p1.life} × {v.players.p2.life}</dd>
          <dt>Energia restante</dt><dd class="num">{v.players.p1.energy} × {v.players.p2.energy}</dd>
          <dt>Rodadas vencidas</dt><dd class="num">{v.players.p1.roundsWon} × {v.players.p2.roundsWon}</dd>
          {v.seed !== undefined && <><dt>Semente</dt><dd class="num">{v.seed} <span class="muted">(revelada após o fim, para auditoria)</span></dd></>}
        </dl>
        <div class="b-reward" data-testid="settlement">
          <span class="label">Recompensa calculada pelo servidor (paga uma única vez)</span>
          {reward === 'loading' ? <p class="small muted">Consultando o servidor…</p> : !reward ? <p class="small muted">Sem recompensa registrada para esta partida.</p> : <>
            <div class="row row--wrap">
              <span class="chip">+{reward.credits} créditos</span>{reward.bonus ? <span class="chip">+{reward.bonus} 1ª vitória do dia</span> : null}
              <span class="chip">+{reward.orgXp} XP da organização</span><span class="chip">+{reward.unitXp} XP em {reward.units.length} unidades</span>
              {reward.units.some(u => u.leveledUp) ? <span class="chip">{reward.units.filter(u => u.leveledUp).length} unidade(s) subiram de nível</span> : null}
              {reward.levelUps.length ? <span class="chip">Organização: nível {reward.levelUps[reward.levelUps.length - 1]} (recompensa de nível paga)</span> : null}
              {reward.tutorialRelic ? <span class="chip">Relicário do tutorial recebido</span> : null}
              {reward.campaign?.chapterReward ? <span class="chip" data-testid="chapter-reward">Capítulo concluído: {rewardText(chapterById(reward.campaign.chapterReward)?.reward ?? {})}</span> : null}
              {reward.campaign?.regionDone ? <span class="chip">Região concluída</span> : null}
              {reward.campaign && !reward.campaign.chapterReward && reward.result === 'win' ? <span class="chip">Encontro concluído</span> : null}
              {reward.rp ? <span class="chip" data-testid="ranked-delta">Pontos de rank: {reward.rp.after - reward.rp.before >= 0 ? '+' : ''}{reward.rp.after - reward.rp.before} → {reward.rp.after}</span> : null}
            </div>
            {reward.note && <p class="small muted">{reward.note}</p>}
          </>}
        </div>
        <div class="row row--wrap">
          <Btn icon="refresh" onClick={onAgain}>Jogar de novo</Btn>
          <Btn variant="ghost" icon="back" onClick={onExit}>Voltar</Btn>
        </div>
      </div>
    </div>
  );
}
