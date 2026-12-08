import { useMemo, useRef, useState } from 'preact/hooks';
import { CombatStage, COMBAT_EVENTS, type StageApi, type CombatEvent } from '@/arena/CombatStage';
import { DEMO_UNITS } from '@/demo/units';
import { toCardView } from '@/cards/viewModel';
import { Btn, Range } from '@/ui/common';

/** Internal lab to audition combat visual effects one by one, at any speed. */
export default function CombatLab() {
  const views = useMemo(() => {
    const pick = (id: string) => toCardView(DEMO_UNITS.find(u => u.characterId === id)!);
    return { a: pick('kenshi'), b: pick('brutus') };
  }, []);
  const api = useRef<StageApi>(null);
  const [speed, setSpeed] = useState(1);
  const [last, setLast] = useState('—');
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); try { await f(); } finally { setBusy(false); } };
  return (
    <div class="lab__grid lab__grid--combat">
      <aside class="lab__controls panel panel--flat">
        <h3 class="lab__sec-title">Eventos visuais</h3>
        <div class="stack">
          {COMBAT_EVENTS.map(e => <Btn key={e.id} variant="secondary" size="sm" block disabled={busy} title={e.hint} onClick={() => run(() => api.current!.play(e.id as CombatEvent))}>{e.label}</Btn>)}
          <Btn block disabled={busy} icon="play" onClick={() => run(() => api.current!.sequence())}>Sequência completa</Btn>
          <Btn block variant="ghost" icon="refresh" onClick={() => api.current?.reset()}>Reiniciar</Btn>
        </div>
        <Range label="Velocidade" value={speed} min={0.25} max={2} step={0.05} onChange={setSpeed} fmt={v => `${v.toFixed(2)}×`} />
        <p class="small muted">Último evento: <b>{last}</b></p>
        <p class="tiny muted">Os números exibidos aqui são cosméticos. Não representam regras de combate.</p>
      </aside>
      <section class="lab__stage lab__stage--combat"><CombatStage ref={api} a={views.a} b={views.b} speed={speed} onEvent={setLast} /></section>
    </div>
  );
}
