import { useMemo, useState } from 'preact/hooks';
import { Btn } from '@/ui/common';
import { RULESET } from '@/combat/content.ts';
import { MODES, MODE_LIST } from '@/combat/modes.ts';
import { buildFighter, computeOrigins, drawHandIndices, synergyStaticActive } from '@/combat/rules.ts';
import { resolveRound, type SideInput } from '@/combat/resolve.ts';
import { playHeadless, npcEntry } from '@/combat/local.ts';
import { createMatch, startRound } from '@/combat/match.ts';
import { viewFor } from '@/combat/protocol.ts';
import { rankChoices, DIFFICULTIES, PERSONALITIES, type Difficulty, type Personality } from '@/combat/ai.ts';
import { simulate, pct, type SimReport } from '@/combat/sim.ts';
import { hash32 } from '@/combat/rng.ts';
import type { Fighter, MatchState, Side, IvModifiers } from '@/combat/types.ts';
import { modText, resultText, tieText } from '@/battle/present';

/**
 * BATTLE LAB (dev/admin only; route exists only in DEV or with VITE_ENABLE_LAB).
 * Every number here comes from the same pure engine used by real matches. "IV de teste" values are
 * explicitly labelled TEST values: the real IV formula is not designed (§20).
 */
const CHARS = Object.values(RULESET.characters).sort((a, b) => a.stars - b.stars || a.name.localeCompare(b.name));
type Tab = 'calc' | 'draw' | 'replay' | 'sim' | 'ai';

export default function BattleLab() {
  const [tab, setTab] = useState<Tab>('calc');
  const tabs: [Tab, string][] = [['calc', 'Calculadora de rodada'], ['draw', 'Sorteio de mãos'], ['replay', 'Replay IA × IA'], ['sim', 'Simulação'], ['ai', 'Ranking da IA']];
  return (
    <div class="blab stack">
      <div class="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" class="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      <p class="small muted">Ferramenta interna. Conjunto de regras {RULESET.id} (experimental). Os resultados vêm do mesmo motor puro das partidas.</p>
      {tab === 'calc' && <Calc />}{tab === 'draw' && <Draw />}{tab === 'replay' && <Replay />}{tab === 'sim' && <Sim />}{tab === 'ai' && <AiRank />}
    </div>
  );
}

/* ------------------------------------------------------------------ calculator */
interface SideCfg { id: string; energy: number; life: number; energyLeft: number; prev: '' | 'win' | 'lose'; mates: string[]; ivTest: number }
const blankSide = (id: string, mates: string[]): SideCfg => ({ id, energy: 4, life: 15, energyLeft: 11, prev: '', mates, ivTest: 0 });

function Calc() {
  const [modeId, setMode] = useState('imperial');
  const [round, setRound] = useState(1);
  const [init, setInit] = useState<Side>('p1');
  const [chance, setChance] = useState(true);
  const [a, setA] = useState<SideCfg>(blankSide('don-capone', ['madame-rouge', 'kenshi', 'brutus']));
  const [b, setB] = useState<SideCfg>(blankSide('nyx', ['mao-leve', 'mk-09', 'dr-glitch']));
  const mode = MODES[modeId];
  const out = useMemo(() => {
    const mk = (c: SideCfg, side: Side): SideInput => {
      const hand: Fighter[] = [c.id, ...c.mates.filter(m => m !== c.id)].slice(0, 4).map((id, i) => buildFighter({ unitId: `${side}-${id}`, characterId: id,
        ivMods: c.ivTest && i === 0 ? ({ attackPct: c.ivTest, attackFlat: 0, damage: 0, source: 'test' } as IvModifiers) : undefined }, i, RULESET, mode));
      const syn = RULESET.synergies.map(s => ({ id: s.id, active: synergyStaticActive(s, hand, hand) }));
      return { fighter: hand[0], invested: c.energy, energyLeft: c.energyLeft, life: c.life, hand, deck: hand, usedChars: [], prevResult: c.prev || undefined, origins: computeOrigins(hand, RULESET), synergies: syn, statuses: [] };
    };
    try { return resolveRound({ round, mode, ruleset: RULESET, initiative: init, sides: { p1: mk(a, 'p1'), p2: mk(b, 'p2') }, perMatchUses: {}, roll: () => chance }); }
    catch (e) { return String(e); }
  }, [a, b, round, init, chance, modeId]);
  const SideForm = ({ c, set, label }: { c: SideCfg; set: (c: SideCfg) => void; label: string }) => (
    <fieldset class="panel panel--flat stack blab__side"><legend class="label">{label}</legend>
      <label class="field"><span class="label">Carta jogada</span><select class="select" value={c.id} onChange={e => set({ ...c, id: (e.target as HTMLSelectElement).value })}>{CHARS.map(x => <option key={x.id} value={x.id}>{x.name} · {x.stars}★ · P{x.power}/D{x.damage}</option>)}</select></label>
      <label class="field"><span class="label">Outras 3 da mão (origens/sinergias)</span>
        <div class="row row--wrap">{[0, 1, 2].map(i => <select key={i} class="select" value={c.mates[i]} onChange={e => { const m = [...c.mates]; m[i] = (e.target as HTMLSelectElement).value; set({ ...c, mates: m }); }}>{CHARS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>)}</div></label>
      <div class="row row--wrap">
        <label class="field"><span class="label">Energia investida</span><input class="input" type="number" min={1} max={15} value={c.energy} onInput={e => set({ ...c, energy: Number((e.target as HTMLInputElement).value) })} /></label>
        <label class="field"><span class="label">Energia restante</span><input class="input" type="number" min={0} max={15} value={c.energyLeft} onInput={e => set({ ...c, energyLeft: Number((e.target as HTMLInputElement).value) })} /></label>
        <label class="field"><span class="label">Vida</span><input class="input" type="number" min={1} max={15} value={c.life} onInput={e => set({ ...c, life: Number((e.target as HTMLInputElement).value) })} /></label>
      </div>
      <div class="row row--wrap">
        <label class="field"><span class="label">Rodada anterior</span><select class="select" value={c.prev} onChange={e => set({ ...c, prev: (e.target as HTMLSelectElement).value as SideCfg['prev'] })}><option value="">—</option><option value="win">venceu</option><option value="lose">perdeu</option></select></label>
        <label class="field"><span class="label">IV de TESTE (ataque %)</span><input class="input" type="number" min={0} max={10} value={c.ivTest} onInput={e => set({ ...c, ivTest: Number((e.target as HTMLInputElement).value) })} /></label>
      </div>
    </fieldset>
  );
  return (
    <div class="blab__grid">
      <div class="stack">
        <div class="row row--wrap">
          <label class="field"><span class="label">Arena</span><select class="select" value={modeId} onChange={e => setMode((e.target as HTMLSelectElement).value)}>{MODE_LIST.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <label class="field"><span class="label">Rodada</span><select class="select" value={round} onChange={e => setRound(Number((e.target as HTMLSelectElement).value))}>{[1, 2, 3, 4].map(r => <option key={r} value={r}>{r}</option>)}</select></label>
          <label class="field"><span class="label">Iniciativa</span><select class="select" value={init} onChange={e => setInit((e.target as HTMLSelectElement).value as Side)}><option value="p1">Lado A</option><option value="p2">Lado B</option></select></label>
          <label class="field"><span class="label">Habilidades com chance</span><select class="select" value={chance ? '1' : '0'} onChange={e => setChance((e.target as HTMLSelectElement).value === '1')}><option value="1">forçar sucesso</option><option value="0">forçar falha</option></select></label>
        </div>
        <SideForm c={a} set={setA} label="Lado A" /><SideForm c={b} set={setB} label="Lado B" />
      </div>
      <div class="panel panel--flat stack blab__out">
        {typeof out === 'string' ? <p class="validity warn">{out}</p> : <>
          <table class="blab__table"><thead><tr><th /><th>Lado A</th><th>Lado B</th></tr></thead><tbody>
            {(['basePower', 'power', 'baseAttack', 'attack', 'damage'] as const).map(k => <tr key={k}><th>{{ basePower: 'Poder base', power: 'Poder efetivo', baseAttack: 'Ataque base', attack: 'Ataque final', damage: 'Dano efetivo' }[k]}</th><td class="num">{out.calc.p1[k]}</td><td class="num">{out.calc.p2[k]}</td></tr>)}
            <tr><th>Habilidades bloqueadas</th><td>{out.calc.p1.abilitiesBlocked ? 'sim' : 'não'}</td><td>{out.calc.p2.abilitiesBlocked ? 'sim' : 'não'}</td></tr>
            <tr><th>Bônus bloqueado</th><td>{out.calc.p1.bonusBlocked ? 'sim' : 'não'}</td><td>{out.calc.p2.bonusBlocked ? 'sim' : 'não'}</td></tr>
            <tr><th>Vida após</th><td class="num">{out.lifeAfter.p1}</td><td class="num">{out.lifeAfter.p2}</td></tr>
            <tr><th>Energia após</th><td class="num">{out.energyAfter.p1}</td><td class="num">{out.energyAfter.p2}</td></tr>
          </tbody></table>
          <p><b>Vencedor: {out.winner === 'p1' ? 'Lado A' : 'Lado B'}</b> · dano {out.damage}{out.tieBreak !== 'none' ? ` · desempate: ${out.tieBreak === 'basePower' ? 'poder base' : 'iniciativa'}` : ''}{out.koAfterDamage ? ' · NOCAUTE' : ''}{out.koAfterEffects ? ' · nocaute por efeito' : ''}</p>
          <h4 class="label">Modificadores (fonte de cada um)</h4>
          <ol class="small blab__mods">{out.modifiers.length ? out.modifiers.map((m, i) => <li key={i}>{modText(m, 'p1').replace(/^Você/, 'A').replace(/^Oponente/, 'B')}</li>) : <li class="muted">Nenhum.</li>}</ol>
        </>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ hand draw */
function Draw() {
  const [seed, setSeed] = useState(2026); const [n, setN] = useState(7000);
  const [res, setRes] = useState<{ counts: number[]; chi2: number; min: number; max: number; ms: number } | null>(null);
  const run = () => {
    const t = performance.now(); const counts = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      const m = { seed: hash32(seed, i), rngCounter: 0, rngLog: [] } as unknown as MatchState;
      const idx = drawHandIndices(m, 8, 4, 'lab').sort((x, y) => x - y).join('');
      counts.set(idx, (counts.get(idx) ?? 0) + 1);
    }
    const arr = [...counts.values()]; const exp = n / 70;
    const chi2 = arr.reduce((t, c) => t + (c - exp) ** 2 / exp, 0) + (70 - arr.length) * exp;
    setRes({ counts: arr.sort((x, y) => x - y), chi2, min: Math.min(...arr), max: Math.max(...arr), ms: performance.now() - t });
  };
  return (
    <div class="stack">
      <div class="row row--wrap"><label class="field"><span class="label">Semente</span><input class="input" type="number" value={seed} onInput={e => setSeed(Number((e.target as HTMLInputElement).value))} /></label>
        <label class="field"><span class="label">Sorteios</span><input class="input" type="number" value={n} min={70} max={200000} onInput={e => setN(Number((e.target as HTMLInputElement).value))} /></label>
        <Btn onClick={run}>Sortear</Btn></div>
      {res && <div class="panel panel--flat stack">
        <p>{res.counts.length}/70 combinações observadas · esperado {(n / 70).toFixed(1)} cada · mín {res.min} · máx {res.max} · χ² = {res.chi2.toFixed(1)} (69 g.l.; limite 5%: 89,4) → <b>{res.chi2 < 89.4 ? 'compatível com uniforme' : 'rejeita uniformidade a 5%'}</b> · {res.ms.toFixed(0)} ms</p>
        <div class="blab__hist" aria-label="Contagem por combinação (ordenada)">{res.counts.map((c, i) => <i key={i} style={`--h:${(c / res.max) * 100}%`} title={String(c)} />)}</div>
        <p class="small muted">Um teste χ² isolado rejeita por acaso em 5% das sementes; a bateria automatizada usa 70 000 sorteios com semente fixa.</p>
      </div>}
    </div>
  );
}

/* ------------------------------------------------------------------ replay */
function NpcPick({ label, d, p, setD, setP }: { label: string; d: Difficulty; p: Personality; setD: (d: Difficulty) => void; setP: (p: Personality) => void }) {
  return <div class="row row--wrap"><span class="label">{label}</span>
    <select class="select" value={d} onChange={e => setD((e.target as HTMLSelectElement).value as Difficulty)}>{DIFFICULTIES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
    <select class="select" value={p} onChange={e => setP((e.target as HTMLSelectElement).value as Personality)}>{PERSONALITIES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>;
}
function Replay() {
  const [seed, setSeed] = useState(424242); const [modeId, setMode] = useState('imperial');
  const [d1, setD1] = useState<Difficulty>('dificil'); const [p1, setP1] = useState<Personality>('equilibrada');
  const [d2, setD2] = useState<Difficulty>('normal'); const [p2, setP2] = useState<Personality>('equilibrada');
  const [m, setM] = useState<MatchState | null>(null); const [same, setSame] = useState<boolean | null>(null);
  const play = () => {
    const mode = MODES[modeId];
    const go = () => {
      const a = npcEntry(RULESET, mode, hash32(seed, 1), 'A'), b = npcEntry(RULESET, mode, hash32(seed, 2), 'B');
      if (!a || !b) return null;
      return playHeadless({ matchId: `lab-${seed}`, seed, mode, ruleset: RULESET, p1: a, p2: b, npc: { p1: { difficulty: d1, personality: p1, seed: hash32(seed, 3) }, p2: { difficulty: d2, personality: p2, seed: hash32(seed, 4) } } });
    };
    const x = go(), y = go();
    setM(x); setSame(x && y ? JSON.stringify(x.rounds) === JSON.stringify(y.rounds) && JSON.stringify(x.result) === JSON.stringify(y.result) : null);
  };
  return (
    <div class="stack">
      <div class="row row--wrap"><label class="field"><span class="label">Semente</span><input class="input" type="number" value={seed} onInput={e => setSeed(Number((e.target as HTMLInputElement).value))} /></label>
        <label class="field"><span class="label">Arena</span><select class="select" value={modeId} onChange={e => setMode((e.target as HTMLSelectElement).value)}>{MODE_LIST.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label></div>
      <NpcPick label="IA A" d={d1} p={p1} setD={setD1} setP={setP1} /><NpcPick label="IA B" d={d2} p={p2} setD={setD2} setP={setP2} />
      <Btn onClick={play}>Jogar e reproduzir</Btn>
      {m === null && same === null ? null : !m ? <p class="validity warn">Nenhum deck legal possível nesta arena.</p> : <div class="panel panel--flat stack">
        <p><b>{resultText(m.result!, 'p1').title} do lado A</b> — {resultText(m.result!, 'p1').reason}. Reexecução com a mesma semente: <b>{same ? 'idêntica' : 'DIFERENTE (defeito!)'}</b>.</p>
        <p class="small">Mão A: {m.players.p1.hand.map(f => f.name).join(', ')} · Mão B: {m.players.p2.hand.map(f => f.name).join(', ')}</p>
        {m.rounds.map(r => <details key={r.round} open={r.round === 1}><summary>R{r.round}: {m.players.p1.hand[r.actions.p1.slot].name} {r.actions.p1.energy}⚡ → {r.calc.p1.attack} × {r.calc.p2.attack} ← {r.actions.p2.energy}⚡ {m.players.p2.hand[r.actions.p2.slot].name} · venceu {r.winner === 'p1' ? 'A' : 'B'}, dano {r.damage}</summary>
          <ul class="small">{tieText(r) && <li>{tieText(r)}</li>}{r.modifiers.map((x, i) => <li key={i}>{modText(x, 'p1').replace(/^Você/, 'A').replace(/^Oponente/, 'B')}</li>)}{r.rolls.map((x, i) => <li key={i} class="muted">sorteio #{x.n} {x.kind} {x.context}: {x.value}/{x.range}</li>)}</ul></details>)}
        <p class="small muted">Log de sorteios da partida: {m.rngLog.length} entradas (mãos, iniciativas, chances).</p>
      </div>}
    </div>
  );
}

/* ------------------------------------------------------------------ simulation */
function Sim() {
  const [n, setN] = useState(200); const [seed, setSeed] = useState(1); const [modeId, setMode] = useState('imperial');
  const [d1, setD1] = useState<Difficulty>('dificil'); const [p1, setP1] = useState<Personality>('equilibrada');
  const [d2, setD2] = useState<Difficulty>('dificil'); const [p2, setP2] = useState<Personality>('equilibrada');
  const [r, setR] = useState<SimReport | null>(null); const [busy, setBusy] = useState(false); const [ms, setMs] = useState(0);
  const run = () => { setBusy(true); setTimeout(() => { const t = performance.now(); setR(simulate({ n: Math.min(2000, n), seed, mode: MODES[modeId], ruleset: RULESET, p1: { difficulty: d1, personality: p1 }, p2: { difficulty: d2, personality: p2 } })); setMs(performance.now() - t); setBusy(false); }, 30); };
  return (
    <div class="stack">
      <div class="row row--wrap"><label class="field"><span class="label">Partidas (máx. 2000)</span><input class="input" type="number" value={n} onInput={e => setN(Number((e.target as HTMLInputElement).value))} /></label>
        <label class="field"><span class="label">Semente</span><input class="input" type="number" value={seed} onInput={e => setSeed(Number((e.target as HTMLInputElement).value))} /></label>
        <label class="field"><span class="label">Arena</span><select class="select" value={modeId} onChange={e => setMode((e.target as HTMLSelectElement).value)}>{MODE_LIST.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label></div>
      <NpcPick label="IA A" d={d1} p={p1} setD={setD1} setP={setP1} /><NpcPick label="IA B" d={d2} p={p2} setD={setD2} setP={setP2} />
      <Btn disabled={busy} onClick={run}>{busy ? 'Simulando…' : 'Simular'}</Btn>
      {r && (!r.feasible ? <p class="validity warn">{r.note}</p> : <div class="panel panel--flat stack small">
        <p>{r.config.n} partidas em {(ms / 1000).toFixed(1)}s. Intervalos de Wilson 95%.</p>
        <p>Vitória A: {pct(r.p1Win)} · Vitória B: {pct(r.p2Win)} · Empate: {pct(r.draws)}</p>
        <p>Nocaute: {pct(r.ko)} · Decidido por vida: {pct(r.byLife)} · por energia: {pct(r.byEnergy)} · rodadas decididas por iniciativa: {pct(r.initiativeDecided)}</p>
        <p>Energia média/jogador: gasta {r.avgEnergySpent}, sobra {r.avgLeftoverEnergy}; por rodada: {r.energyByRound.join(' · ')} · duração estimada ~{r.estSeconds}s (modelo de tempo assumido)</p>
        <table class="blab__table"><thead><tr><th>Personagem</th><th>★</th><th>Jogado</th><th>Vitória de rodada</th></tr></thead><tbody>
          {Object.entries(r.character).sort((x, y) => y[1].roundWin.p - x[1].roundWin.p).map(([id, c]) => <tr key={id}><td>{RULESET.characters[id].name}</td><td>{c.stars}</td><td>{c.played}</td><td>{pct(c.roundWin)}</td></tr>)}
        </tbody></table>
        <p class="muted">Não use só taxa de vitória para julgar balanceamento: veja custo, contexto, frequência e amostra.</p>
      </div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ AI ranking (explainability) */
function AiRank() {
  const [seed, setSeed] = useState(99); const [pers, setPers] = useState<Personality>('equilibrada');
  const data = useMemo(() => {
    const mode = MODES.imperial;
    const a = npcEntry(RULESET, mode, hash32(seed, 1), 'A')!, b = npcEntry(RULESET, mode, hash32(seed, 2), 'B')!;
    const s = startRound(createMatch({ matchId: 'lab-ai', seed, mode, ruleset: RULESET, p1: a, p2: b, now: 0 }), 0);
    const v = viewFor(s, 'p1');
    return { v, ranked: rankChoices(v, RULESET, pers).slice(0, 12) };
  }, [seed, pers]);
  return (
    <div class="stack">
      <div class="row row--wrap"><label class="field"><span class="label">Semente</span><input class="input" type="number" value={seed} onInput={e => setSeed(Number((e.target as HTMLInputElement).value))} /></label>
        <label class="field"><span class="label">Personalidade</span><select class="select" value={pers} onChange={e => setPers((e.target as HTMLSelectElement).value as Personality)}>{PERSONALITIES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label></div>
      <p class="small">Rodada 1, visão do lado A (somente informação pública). Mão A: {data.v.players.p1.hand.map(f => f.name).join(', ')} · Mão B: {data.v.players.p2.hand.map(f => f.name).join(', ')}</p>
      <table class="blab__table"><thead><tr><th>#</th><th>Carta</th><th>Energia</th><th>Valor esperado (vs. oponente uniforme)</th></tr></thead><tbody>
        {data.ranked.map((c, i) => <tr key={i}><td>{i + 1}</td><td>{data.v.players.p1.hand[c.slot].name}</td><td>{c.energy}</td><td class="num">{c.value.toFixed(1)}</td></tr>)}
      </tbody></table>
      <p class="small muted">A IA nunca recebe a escolha secreta do oponente: entra apenas a PlayerView redigida.</p>
    </div>
  );
}
