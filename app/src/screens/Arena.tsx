import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { recordFinishedMatch, type RankedEntry } from '@/meta-client/store';
import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { ParticleCanvas, type ParticleHandle } from '@/cards/Particles';
import { Icon } from '@/art/icons';
import { OriginSymbol } from '@/art/emblems';
import { ORIGINS } from '@/config/universe';
import { audio } from '@/audio/engine';
import { useFx } from '@/state/fx';
import { useStore } from '@/state/store';
import { decksStore, profileStore } from '@/state/stores';
import { toast } from '@/ui/toast';
import { MODE_LIST } from '@/combat/modes.ts';
import { arenaBg } from '@/config/assetCatalog';
import { RULESET } from '@/combat/content.ts';
import { DIFFICULTIES, PERSONALITIES, type Difficulty, type Personality } from '@/combat/ai.ts';
import { computeRewards, type RewardGrant } from '@/combat/rewards.ts';
import type { PlayerView, PlayerPublic } from '@/combat/protocol.ts';
import type { RoundRecord, Side, Fighter, OriginStatus } from '@/combat/types.ts';
import { deckReport, ensureStarterDeck, modeOf, playerEntry } from '@/battle/bridge';
import { LocalMatchHost } from '@/battle/localHost';
import { applyGrant, fighterView, modText, resultText, tieText, charName, rewardsStore } from '@/battle/present';

/* ====================================================================== setup */
interface Setup { modeId: string; deckId: string; difficulty: Difficulty; personality: Personality; seed?: number }

export default function Arena() {
  const [run, setRun] = useState<{ cfg: Setup; key: number } | null>(null);
  if (run) return <Battle key={run.key} cfg={run.cfg} onExit={() => setRun(null)} onAgain={(c) => setRun({ cfg: c, key: run.key + 1 })} />;
  return <SetupScreen onStart={cfg => setRun({ cfg, key: Date.now() })} />;
}

function SetupScreen({ onStart }: { onStart: (c: Setup) => void }) {
  useMemo(() => ensureStarterDeck(), []);
  const st = useStore(decksStore);
  const mode = modeOf(st.modeId);
  const [deckId, setDeckId] = useState(st.activeId ?? st.decks[0]?.id ?? '');
  const [difficulty, setDiff] = useState<Difficulty>('normal');
  const [personality, setPers] = useState<Personality>('equilibrada');
  const [seedTxt, setSeedTxt] = useState('');
  const deck = st.decks.find(d => d.id === deckId);
  const rep = deckReport(deck, mode);
  const npcPossible = mode.starLimit >= 21; // cheapest legal 8-character deck with the current roster costs 21★
  const seed = seedTxt.trim() ? Number(seedTxt) >>> 0 : undefined;
  return (
    <div class="screen battle-setup">
      <PageHead eyebrow="Partida local contra NPC" title="Arena" em="de duelo" sub="Combate real do motor. Partida offline contra a IA: não é multiplayer online." />
      <div class="setup-grid">
        <section class="panel panel--glass stack">
          <h2 class="panel__title">1 · Arena</h2>
          <div class="row row--wrap" role="radiogroup" aria-label="Arena">
            {MODE_LIST.filter(m => m.kind !== 'lab').map(m => <button key={m.id} role="radio" aria-checked={m.id === mode.id} class={`chip chip--btn ${m.id === mode.id ? 'is-on' : ''}`} onClick={() => decksStore.set({ modeId: m.id })}>{m.name} · {m.starLimit}★</button>)}
          </div>
          {(() => { const bg = arenaBg(mode.id); return bg && (
            <figure class="arena-preview"><img src={bg.src} width={bg.width} height={bg.height} alt={`Cenário provisório da ${mode.name}`} loading="lazy" decoding="async" />
              <figcaption class="tiny muted">Cenário provisório (recorte de prancha V2, tamanho nativo) — só fundo, não altera regras.</figcaption></figure>); })()}
          <dl class="kv small">
            <dt>Vida / Energia</dt><dd class="num">{mode.startLife} / {mode.startEnergy}</dd>
            <dt>Rodadas</dt><dd class="num">{mode.rounds} · {mode.decisionSeconds}s por decisão</dd>
            <dt>Efeitos de arena</dt><dd>{mode.arenaEffects.length ? mode.arenaEffects.map(e => `${e.name}: ${e.text}`).join(' ') : 'Nenhum'}</dd>
            {mode.bannedCharacters?.length ? <><dt>Banidos</dt><dd>{mode.bannedCharacters.map(charName).join(', ')}</dd></> : null}
            <dt>Status</dt><dd>{mode.note}{mode.provisional ? ' (nome e números provisórios)' : ''}</dd>
          </dl>
          {!npcPossible && <p class="validity warn"><Icon name="info" size={16} />Com o elenco atual, nenhum deck de 8 personagens distintos cabe em {mode.starLimit}★ (mínimo: 21★). Esta arena fica indisponível até existirem mais personagens de 2★.</p>}
        </section>
        <section class="panel panel--glass stack">
          <h2 class="panel__title">2 · Deck</h2>
          {st.decks.length ? <select class="select" value={deckId} onChange={e => setDeckId((e.target as HTMLSelectElement).value)} aria-label="Deck">{st.decks.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select> : <p class="muted">Nenhum deck salvo.</p>}
          <div class={`validity ${rep.ok ? 'ok' : 'warn'}`} role="status"><Icon name={rep.ok ? 'check' : 'info'} size={16} />
            <span>{rep.ok ? `Deck válido · ${rep.stars}/${mode.starLimit}★` : rep.messages.map((m, i) => <span key={i} style="display:block">{m}</span>)}</span></div>
          <a class="btn btn--secondary btn--sm" href="#/decks"><Icon name="decks" size={16} />Editar decks</a>
        </section>
        <section class="panel panel--glass stack">
          <h2 class="panel__title">3 · Oponente (NPC)</h2>
          <div class="seg" role="group" aria-label="Dificuldade">{DIFFICULTIES.map(d => <button key={d.id} aria-pressed={difficulty === d.id} onClick={() => setDiff(d.id)} title={d.text}>{d.name}</button>)}</div>
          <p class="small muted">{DIFFICULTIES.find(d => d.id === difficulty)?.text}</p>
          <label class="field"><span class="label">Personalidade</span>
            <select class="select" value={personality} onChange={e => setPers((e.target as HTMLSelectElement).value as Personality)}>{PERSONALITIES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <p class="small muted">{PERSONALITIES.find(p => p.id === personality)?.text}</p>
          <details class="small"><summary>Avançado</summary>
            <label class="field"><span class="label">Semente (opcional, reproduz sorteios)</span><input class="input" inputMode="numeric" value={seedTxt} placeholder="aleatória" onInput={e => setSeedTxt((e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 10))} /></label>
          </details>
          <p class="small muted">O NPC decide só com as informações públicas: mãos, vida, energia, bônus e rodadas anteriores. Nunca vê a sua escolha secreta. Partidas ilimitadas.</p>
          <Btn class="btn--cta" size="lg" icon="battle" disabled={!rep.ok || !npcPossible || !deck} onClick={() => deck && onStart({ modeId: mode.id, deckId: deck.id, difficulty, personality, seed })}>Iniciar partida</Btn>
        </section>
      </div>
    </div>
  );
}

/* ====================================================================== battle */
type Disp = Record<Side, { life: number; energy: number }>;
interface Stage { mine?: Fighter; theirs?: Fighter; theirsDown: boolean; mineDown: boolean; atk?: Record<Side, number>; base?: Record<Side, { p: number; e: number }>; anim: Record<Side, string>; winner?: Side }
interface Floater { id: number; side: Side; text: string; kind: 'dmg' | 'heal' | 'block' | 'text' | 'energy' }

const OPP_NAMES = ['Ordem do Pêndulo', 'Casa Marfim', 'Fio Solto', 'Lanterna Azul', 'Os Sem Bandeira'];

function Battle({ cfg, onExit, onAgain }: { cfg: Setup; onExit: () => void; onAgain: (c: Setup) => void }) {
  const fx = useFx();
  const prof = useStore(profileStore);
  const host = useMemo(() => {
    const mode = modeOf(cfg.modeId);
    const deck = decksStore.get().decks.find(d => d.id === cfg.deckId)!;
    const seed = cfg.seed;
    const name = OPP_NAMES[((seed ?? Date.now()) >>> 0) % OPP_NAMES.length];
    return new LocalMatchHost({ mode, player: playerEntry(deck, prof.orgName), npc: { difficulty: cfg.difficulty, personality: cfg.personality, name }, seed }, Date.now());
  }, []);
  const [v, setV] = useState<PlayerView>(() => host.view());
  const [now, setNow] = useState(Date.now());
  const [sel, setSel] = useState<number | null>(null);
  const [energy, setEnergy] = useState(1);
  const [presenting, setPresenting] = useState<RoundRecord | null>(null);
  const [disp, setDisp] = useState<Disp | null>(null);
  const [stage, setStage] = useState<Stage>({ theirsDown: true, mineDown: false, anim: { p1: 'idle', p2: 'idle' } });
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [banner, setBanner] = useState<{ text: string; side?: Side; tone?: string } | null>(null);
  const [finisher, setFinisher] = useState<{ origin: string; color: string } | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [reward, setReward] = useState<{ g: RewardGrant; fresh: boolean; ranked?: RankedEntry | null } | null>(null);
  const [inspect, setInspect] = useState<Fighter | null>(null);
  const [histOpen, setHistOpen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const part = useRef<ParticleHandle>(null);
  const arena = useRef<HTMLDivElement>(null);
  const slot = { p1: useRef<HTMLDivElement>(null), p2: useRef<HTMLDivElement>(null) };
  const alive = useRef(true); useEffect(() => () => { alive.current = false; }, []);
  const skip = useRef(false);
  const fid = useRef(0);
  const reduced = fx.reduced;
  const me: Side = 'p1', opp: Side = 'p2';

  /* host wiring */
  useEffect(() => {
    const off = host.on(e => {
      if (!alive.current) return;
      setV(host.view());
      if (e === 'opponentConfirmed') audio.sfx('deselect');
      if (e === 'reveal') { const vv = host.view(); present(vv.rounds[vv.rounds.length - 1], vv); }
    });
    const t = setInterval(() => { const n = Date.now(); host.tick(n); setNow(n); }, 200);
    audio.sfx('enter');
    return () => { off(); clearInterval(t); };
  }, []);
  // energy default per round: spread evenly, inside bounds
  useEffect(() => {
    if (v.status !== 'selecting') return;
    setSel(null);
    const remaining = v.mode.rounds - v.round + 1;
    setEnergy(Math.max(v.bounds.min, Math.min(v.bounds.max, Math.round(v.players[me].energy / remaining))));
  }, [v.round, v.status === 'selecting']);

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
    skip.current = false;
    setPresenting(rec);
    const mine = vv.players[me].hand[rec.actions[me].slot], theirs = vv.players[opp].hand[rec.actions[opp].slot];
    const L = { ...rec.lifeBefore }, E = { p1: rec.energyBefore.p1 - rec.actions.p1.energy, p2: rec.energyBefore.p2 - rec.actions.p2.energy };
    setDisp({ p1: { life: L.p1, energy: rec.energyBefore.p1 }, p2: { life: L.p2, energy: rec.energyBefore.p2 } });
    setStage({ mine, theirs, theirsDown: true, mineDown: false, anim: { p1: 'idle', p2: 'enter' } });
    await sleep(500);
    // 4 consume energy · 5 simultaneous reveal
    setDisp({ p1: { life: L.p1, energy: E.p1 }, p2: { life: L.p2, energy: E.p2 } });
    audio.sfx('energy'); setStage(s => ({ ...s, anim: { p1: 'charge', p2: 'charge' } }));
    float(me, `⚡ ${rec.actions[me].energy}`, 'energy'); float(opp, `⚡ ${rec.actions[opp].energy}`, 'energy');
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
    const audit = host.auditLog();
    if (audit) {
      const g = computeRewards(audit, me, cfg.difficulty, false);
      const fresh = applyGrant(g);
      const ranked = recordFinishedMatch(audit, me);
      setReward({ g, fresh, ranked });
    }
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
  const confirm = () => {
    if (sel === null) { toast('Escolha uma carta.'); return; }
    const err = host.submit(sel, energy, Date.now());
    if (err) toast(`Ação recusada pelo motor: ${err}`); else audio.sfx('select');
  };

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

      <div class="b-body">
        {/* opponent hand (public) */}
        <HandRow hand={O.hand} side="opp" origins={O.origins} onInspect={setInspect} />

        {/* center clash */}
        <div ref={arena} class="b-arena">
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
          {finisher && <div class="b-finisher" style={`--c:${finisher.color}`}><span class="eyebrow">{finisher.origin}</span><b>Nocaute</b></div>}
          {flash && <div class="cstage__flash" style={`background:${flash}`} />}
          <ParticleCanvas ref={part} kind={null} rate={0} max={420} class="cstage__particles" />
          {presenting && !showResult && <button class="b-skip btn btn--ghost btn--sm" onClick={() => { skip.current = true; }}>Pular animação</button>}
          {v.status === 'intro' && <Intro v={v} onStart={() => { audio.sfx('click'); host.startRound(Date.now()); }} />}
        </div>

        {/* my hand + controls */}
        <HandRow hand={P.hand} side="me" origins={P.origins} selected={locked ? v.myPending!.slot : sel} disabled={!selecting || locked} onPick={i => { setSel(i); audio.sfx('select'); }} onInspect={setInspect} />
        <div class="b-controls panel panel--glass">
          {selecting && !locked && <>
            <div class="b-energy">
              <span class="label">Energia investida</span>
              <div class="row">
                <button class="iconbtn" aria-label="Menos energia" disabled={energy <= v.bounds.min} onClick={() => { setEnergy(e => Math.max(v.bounds.min, e - 1)); audio.sfx('energy'); }}><Icon name="minus" /></button>
                <input type="range" class="b-range" min={v.bounds.min} max={v.bounds.max} step={1} value={energy} aria-label="Energia" onInput={e => setEnergy(Number((e.target as HTMLInputElement).value))} />
                <button class="iconbtn" aria-label="Mais energia" disabled={energy >= v.bounds.max} onClick={() => { setEnergy(e => Math.min(v.bounds.max, e + 1)); audio.sfx('energy'); }}><Icon name="plus" /></button>
                <b class="display b-energy__v">{energy}</b>
              </div>
              <span class="small muted">Mín. {v.bounds.min} · máx. {v.bounds.max} nesta rodada · reserva obrigatória {v.bounds.reserve} (1 por rodada restante)</span>
            </div>
            <div class="b-preview small">{selF ? <>Ataque base: <b class="num">{selF.basePower} × ({energy}+1) = {selF.basePower * (energy + 1)}</b><span class="muted"> · prévia sem habilidades/bônus</span></> : <span class="muted">Selecione uma carta da sua mão.</span>}</div>
            <Btn class="btn--cta" size="lg" icon="check" disabled={sel === null} onClick={confirm}>Confirmar</Btn>
          </>}
          {selecting && locked && <div class="b-wait"><Icon name="lock" size={18} /> Escolha travada: {charName(P.hand[v.myPending!.slot].characterId)} com {v.myPending!.energy} de energia. {O.confirmed ? 'Revelando…' : 'Aguardando o oponente.'}</div>}
          {!selecting && !showResult && v.status !== 'intro' && <div class="b-wait muted">Resolvendo a rodada…</div>}
          <button class="btn btn--ghost btn--sm" onClick={() => setHistOpen(o => !o)} aria-expanded={histOpen}><Icon name="scroll" size={16} />Histórico ({v.rounds.length})</button>
        </div>
        {histOpen && <History rounds={v.rounds} v={v} />}
      </div>

      {inspect && <InspectFighter f={inspect} onClose={() => setInspect(null)} />}
      {showResult && v.result && <ResultPanel v={v} reward={reward} onExit={onExit} onAgain={() => onAgain({ ...cfg, seed: undefined })} onReplay={() => onAgain({ ...cfg, seed: v.seed })} />}
      <p class="b-disclaimer small muted">Partida local contra NPC (offline). Resultados calculados pelo motor de regras {v.rulesetId}/{v.engineVersion}; animações só apresentam o resultado.</p>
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

function HandRow({ hand, side, origins, selected, disabled, onPick, onInspect }: { hand: Fighter[]; side: 'me' | 'opp'; origins: OriginStatus[]; selected?: number | null; disabled?: boolean; onPick?: (i: number) => void; onInspect: (f: Fighter) => void }) {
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
            <div key={f.unitId} class={`b-card ${f.used ? 'is-used' : ''} ${selected === i ? 'is-sel' : ''}`}>
              <button class="b-card__btn" disabled={!can} aria-pressed={selected === i} aria-label={`${view.name}: poder ${f.basePower}, dano ${f.baseDamage}${f.used ? ', já usada' : ''}`} onClick={() => can && onPick?.(i)}>
                <Card view={view} variant="deck" interactive={false} dimmed={f.used} />
              </button>
              {f.used && <span class="b-card__used">Usada R{f.usedRound}</span>}
              <button class="b-card__info iconbtn" aria-label={`Detalhes de ${view.name}`} onClick={() => onInspect(f)}><Icon name="info" size={14} /></button>
            </div>
          );
        })}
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

function ResultPanel({ v, reward, onExit, onAgain, onReplay }: { v: PlayerView; reward: { g: RewardGrant; fresh: boolean; ranked?: RankedEntry | null } | null; onExit: () => void; onAgain: () => void; onReplay: () => void }) {
  const r = resultText(v.result!, 'p1');
  const led = useStore(rewardsStore);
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
          <dt>Semente</dt><dd class="num">{v.seed} <span class="muted">(revelada após o fim, para auditoria e replay)</span></dd>
        </dl>
        {reward && <div class="b-reward">
          <span class="label">Recompensas (valores demonstrativos)</span>
          <div class="row row--wrap"><span class="chip">+{reward.g.orgXp} XP da organização</span><span class="chip">+{reward.g.coins} moedas</span>{reward.g.fragments ? <span class="chip">+{reward.g.fragments} fragmento</span> : null}<span class="chip">XP por personagem usado: {Object.values(reward.g.charXp)[0] ?? 0}</span></div>
          <p class="small muted">{reward.fresh ? 'Creditado uma única vez neste dispositivo.' : 'Já creditado antes: nada foi duplicado.'} Total demo acumulado: {led.orgXp} XP · {led.coins} moedas. Não altera a economia real (inexistente).</p>
          {reward.ranked && <p class="small" data-testid="ranked-delta">Escada de treino local: {reward.ranked.delta >= 0 ? '+' : ''}{reward.ranked.delta} pontos vs {reward.ranked.opp} → {reward.ranked.points}. <a href="#/ranking">Ver ranking</a> <span class="muted">(sem valor competitivo)</span></p>}
        </div>}
        <div class="row row--wrap">
          <Btn icon="refresh" onClick={onAgain}>Revanche</Btn>
          <Btn variant="secondary" icon="rotate" onClick={onReplay} title="Mesma semente: mesmas mãos e sorteios">Mesma semente</Btn>
          <Btn variant="ghost" icon="back" onClick={onExit}>Voltar</Btn>
        </div>
      </div>
    </div>
  );
}
