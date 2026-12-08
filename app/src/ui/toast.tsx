import { useEffect, useState } from 'preact/hooks';
import { onCaption } from '@/audio/engine';

type Listener = (m: string) => void;
const subs = new Set<Listener>();
export const toast = (m: string) => subs.forEach(f => f(m));

export function ToastLayer() {
  const [items, setItems] = useState<{ id: number; m: string }[]>([]);
  const [cap, setCap] = useState<string | null>(null);
  useEffect(() => {
    let n = 0;
    const f: Listener = m => { const id = ++n; setItems(x => [...x, { id, m }]); setTimeout(() => setItems(x => x.filter(i => i.id !== id)), 2600); };
    subs.add(f);
    let t = 0;
    onCaption(text => { setCap(text); clearTimeout(t); t = window.setTimeout(() => setCap(null), 1400); });
    return () => { subs.delete(f); onCaption(null); };
  }, []);
  return (<>
    <div class="toast-layer" role="status" aria-live="polite">{items.map(i => <div class="toast" key={i.id}>{i.m}</div>)}</div>
    {cap && <div class="caption-pill" role="status">{cap}</div>}
  </>);
}
