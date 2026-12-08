import { useMemo, useRef, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { CombatStage, COMBAT_EVENTS, type StageApi, type CombatEvent } from '@/arena/CombatStage';
import { DEMO_UNITS } from '@/demo/units';
import { toCardView } from '@/cards/viewModel';

export default function Arena() {
  const [ai, setAi] = useState('kenshi'); const [bi, setBi] = useState('brutus');
  const views = useMemo(() => Object.fromEntries(['kenshi', 'brutus', 'o-exilado', 'nyx', 'madame-rouge', 'mordek'].map(id => [id, toCardView(DEMO_UNITS.find(u => u.characterId === id) ?? DEMO_UNITS[0])])), []);
  const api = useRef<StageApi>(null); const [busy, setBusy] = useState(false); const [last, setLast] = useState('');
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); try { await f(); } finally { setBusy(false); } };
  const opts = Object.keys(views);
  return (
    <div class="screen arena">
      <PageHead eyebrow="Demonstração visual" title="Arena" em="de duelo" sub="Coreografia de efeitos. Nenhuma regra de combate foi definida: números e resultados são cosméticos." />
      <div class="row row--wrap arena__pick">
        <label class="field"><span class="label">Carta A</span><select class="select" value={ai} onChange={e => setAi((e.target as HTMLSelectElement).value)}>{opts.map(o => <option value={o}>{views[o].name}</option>)}</select></label>
        <label class="field"><span class="label">Carta B</span><select class="select" value={bi} onChange={e => setBi((e.target as HTMLSelectElement).value)}>{opts.map(o => <option value={o}>{views[o].name}</option>)}</select></label>
      </div>
      <div class="arena__layout">
      <CombatStage ref={api} a={views[ai]} b={views[bi]} onEvent={setLast} />
      <div class="arena__controls">
        <Btn class="btn--cta" block icon="play" disabled={busy} onClick={() => run(() => api.current!.sequence())}>Duelo demonstrativo</Btn>
        {COMBAT_EVENTS.map(e => <Btn key={e.id} variant="secondary" size="sm" block disabled={busy} title={e.hint} onClick={() => run(() => api.current!.play(e.id as CombatEvent))}>{e.label}</Btn>)}
        <Btn variant="ghost" size="sm" icon="refresh" onClick={() => api.current?.reset()}>Reiniciar</Btn>
        <p class="small muted" aria-live="polite">{last && `Último evento: ${last}`}</p>
      </div>
      </div>
    </div>
  );
}
