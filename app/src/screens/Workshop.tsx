import { useMemo, useState } from 'preact/hooks';
import { Btn, Modal, Switch } from '@/ui/common';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { settingsStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { useFx } from '@/state/fx';
import { activateSkin, transformFragments, disenchantFragment, equipSkin } from '@/economy/inventory.ts';
import type { CosmeticItem, CosmeticKind } from '@/economy/types.ts';
import { ctx, ME, run, newOpKey, myBalance } from '@/econ-client/host';
import { useEcon } from '@/econ-client/useEcon';
import { AssetImg, TransformOddsModal, DemoBanner, UnitCard } from '@/econ-client/ui';
import { charOfEcon, cosmeticLabel, skinDefOf, tierName, fmt } from '@/econ-client/view';

type Mode = 'transformar' | 'ativar' | 'desencantar' | 'inventario';
type Phase = 'idle' | 'fusing' | 'reveal';

export default function Workshop() {
  const s = useEcon();
  const fx = useFx();
  const settings = useStore(settingsStore);
  const [mode, setMode] = useState<Mode>('transformar');
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<CosmeticItem | null>(null);
  const [odds, setOdds] = useState(false);
  const [equipFor, setEquipFor] = useState<CosmeticItem | null>(null);
  const [opKey, setOpKey] = useState(() => newOpKey('forge'));
  const [filter, setFilter] = useState<CosmeticKind | 'todos'>('todos');

  const mine = useMemo(() => Object.values(s.cosmetics).filter((c) => c.owner === ME && !c.destroyed), [s.cosmetics]);
  const frags = mine.filter((c) => c.kind === 'skinFragment' && !c.locks.length);
  const free = frags.filter((f) => !slots.includes(f.id));
  const need = mode === 'transformar' ? 3 : 1;
  const filled = slots.slice(0, need).filter(Boolean) as string[];
  const ess = myBalance('essence'), essP = myBalance('essence-premium');
  const activationCost = mode === 'ativar' && filled[0] ? ctx.cfg.workshop.activationEssence[skinDefOf(s.cosmetics[filled[0]].defId)!.tier] ?? 0 : 0;
  const disValue = mode === 'desencantar' && filled[0] ? ctx.cfg.workshop.disenchantEssence[skinDefOf(s.cosmetics[filled[0]].defId)!.tier] ?? 0 : 0;

  const put = (id: string) => { const i = slots.slice(0, need).findIndex((x) => !x); if (i < 0) return; audio.sfx('select'); const n = [...slots]; n[i] = id; setSlots(n); };
  const take = (i: number) => { audio.sfx('deselect'); const n = [...slots]; n[i] = null; setSlots(n); };
  const reset = () => { setSlots([null, null, null]); setPhase('idle'); setResult(null); setOpKey(newOpKey('forge')); };
  const switchMode = (m: Mode) => { setMode(m); setSlots([null, null, null]); setPhase('idle'); setResult(null); };

  const confirm = () => {
    // Result is computed and persisted FIRST; the fusion animation only presents it.
    const r = mode === 'transformar' ? run((st) => transformFragments(st, ctx, opKey, ME, filled))
      : mode === 'ativar' ? run((st) => activateSkin(st, ctx, opKey, ME, filled[0]))
      : run((st) => disenchantFragment(st, ctx, opKey, ME, filled[0]));
    if (!r.ok) { toast(r.message); return; }
    if (mode === 'desencantar') { toast(`+${r.value as number} essência.`); audio.sfx('coin'); reset(); return; }
    setResult(r.value as CosmeticItem);
    const skip = fx.reduced || !settings.heavyFx;
    setPhase(skip ? 'reveal' : 'fusing'); audio.sfx('ability');
    if (!skip) setTimeout(() => { setPhase('reveal'); audio.sfx('reveal-4'); }, 2200);
  };

  const onDrop = (i: number, e: DragEvent) => { e.preventDefault(); const id = e.dataTransfer?.getData('text/plain'); if (id && frags.some((f) => f.id === id) && !slots.includes(id)) { const n = [...slots]; n[i] = id; setSlots(n); audio.sfx('select'); } };
  const resDef = result ? skinDefOf(result.defId) : undefined;

  return (
    <div class="screen screen--bleed forge-screen">
      <section class={`forge forge--${phase} ${settings.heavyFx && !fx.reduced ? 'forge--heavy' : ''}`} aria-label="Oficina de Skins">
        <div class="forge__layers" aria-hidden="true"><AssetImg id="scene.oficina" alt="" class="forge__scene" decorative /><span class="forge__glow" /><span class="forge__embers" /><span class="crystal c1" /><span class="crystal c2" /><span class="crystal c3" /></div>
        <header class="forge__head"><div><div class="eyebrow">Sede · Ala leste</div><h1 class="display">Oficina de <em>Skins</em></h1></div>
          <div class="row row--wrap"><span class="currency"><Icon name="sparkle" size={16} /> <b class="num">{fmt(ess)}</b> essência</span>{essP > 0 && <span class="currency currency--minor" title="Essência de origem premium: o que for criado com ela não é transferível"><Icon name="gem" size={16} /> {fmt(essP)}</span>}</div></header>
        <div class="tabs forge__tabs" role="tablist">{([['transformar', 'Transformar 3 → 1'], ['ativar', 'Ativar fragmento'], ['desencantar', 'Desencantar (proposta)'], ['inventario', 'Inventário cosmético']] as [Mode, string][]).map(([k, l]) => <button key={k} role="tab" class="tab" aria-selected={mode === k} onClick={() => switchMode(k)}>{l}</button>)}</div>

        {mode !== 'inventario' && (
          <div class="forge__altar">
            <div class={`forge__slots n${need}`}>
              {slots.slice(0, need).map((id, i) => { const it = id ? s.cosmetics[id] : null; const d = it ? skinDefOf(it.defId) : null; return (
                <div key={i} class={`fslot ${it ? 'is-full' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(i, e as DragEvent)}>
                  {it ? <button class="fslot__item" onClick={() => take(i)} aria-label={`Remover ${cosmeticLabel(it)} do slot ${i + 1}`}><span class={`tierchip t-${d?.tier}`}>{tierName(d?.tier ?? '')}</span><b>{d?.name}</b><span class="small muted">{charOfEcon(d?.characterId ?? '')?.name}</span>{it.provenance === 'premium' && <span class="tag">premium</span>}</button>
                    : <span class="fslot__empty">Slot {i + 1}<small>clique ou arraste um fragmento</small></span>}
                </div>); })}
              <div class="forge__core" aria-hidden="true"><span /></div>
            </div>
            <div class="forge__preview panel panel--flat">
              {mode === 'transformar' && <p class="small">Consome <b>3 fragmentos quaisquer</b> (qualquer personagem ou raridade) e cria <b>1 skin permanente aleatória</b>. Sem custo de essência. O resultado pode ser de um personagem que você não possui. <button class="linklike" onClick={() => setOdds(true)}>Ver chances</button></p>}
              {mode === 'ativar' && <p class="small">Fragmento + essência → <b>a mesma skin</b>, permanente. Custo (experimental): {filled[0] ? <b>{activationCost} essência</b> : 'selecione um fragmento'}.</p>}
              {mode === 'desencantar' && <p class="small"><b>Proposta (não aprovada):</b> converte um fragmento em essência. Valor (experimental): {filled[0] ? <b>{disValue}</b> : '—'}. Sempre menor que o custo de ativação: não há ciclo infinito.</p>}
              <div class="row"><Btn variant="ghost" size="sm" onClick={reset}>Limpar</Btn><span class="grow" /><Btn class="btn--cta" icon="forge" disabled={filled.length !== need || phase !== 'idle' || (mode === 'ativar' && ess + essP < activationCost)} onClick={confirm}>{mode === 'transformar' ? 'Fundir' : mode === 'ativar' ? 'Ativar' : 'Desencantar'}</Btn></div>
            </div>
          </div>)}

        {phase === 'fusing' && <div class="forge__fusion" role="status" aria-live="polite"><span class="fusion-ring" /><span class="fusion-flash" /><p>Fundindo…</p><Btn size="sm" variant="ghost" onClick={() => setPhase('reveal')}>Pular</Btn></div>}
        {phase === 'reveal' && result && resDef && (
          <div class="forge__reveal panel panel--glass" role="dialog" aria-label="Skin criada">
            <div class="eyebrow">Skin permanente criada</div>
            <h2 class="display">{resDef.name}</h2>
            <p><span class={`tierchip t-${resDef.tier}`}>{tierName(resDef.tier)}</span> · {charOfEcon(resDef.characterId).name} · {resDef.season ?? 'sem temporada'}</p>
            <AssetImg id={resDef.artKey} alt={resDef.name} class="forge__skinart" />
            <dl class="kv small"><dt>Narrativa</dt><dd>{resDef.narrative}</dd><dt>Disponibilidade</dt><dd>{resDef.availabilityRule}</dd><dt>Transferência</dt><dd>{result.provenance === 'premium' ? 'Não transferível (origem premium)' : 'Transferível (skin normal)'}</dd><dt>Registro</dt><dd>{result.id}</dd></dl>
            <div class="row"><Btn variant="secondary" onClick={() => setEquipFor(result)}>Equipar…</Btn><Btn onClick={reset}>Guardar</Btn></div>
          </div>)}

        {mode !== 'inventario' && phase === 'idle' && (
          <div class="forge__tray" aria-label="Seus fragmentos">
            <h2 class="panel__title">Fragmentos disponíveis ({free.length})</h2>
            {free.length === 0 ? <p class="small muted">Sem fragmentos livres. Obtenha em Relicários Cosméticos (Câmara dos Relicários).</p> :
              <div class="frag-grid">{free.map((f) => { const d = skinDefOf(f.defId)!; return (
                <button key={f.id} class={`frag t-${d.tier}`} draggable onDragStart={(e) => (e as DragEvent).dataTransfer?.setData('text/plain', f.id)} onClick={() => put(f.id)} aria-label={`Adicionar ${cosmeticLabel(f)}`}>
                  <span class={`tierchip t-${d.tier}`}>{tierName(d.tier)}</span><b>{d.name}</b><span class="small muted">{charOfEcon(d.characterId).name}</span>{f.provenance === 'premium' && <span class="tag">premium</span>}
                </button>); })}</div>}
          </div>)}

        {mode === 'inventario' && (
          <div class="forge__inv panel panel--glass">
            <DemoBanner>Inventário cosmético independente da coleção de personagens. Itens de origem premium ficam marcados e não podem ser negociados nem gerar créditos.</DemoBanner>
            <div class="tabs" role="tablist">{(['todos', 'skin', 'skinFragment', 'finish', 'frame', 'emblem', 'effect'] as const).map((k) => <button key={k} role="tab" class="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>{{ todos: 'Tudo', skin: 'Skins', skinFragment: 'Fragmentos', finish: 'Acabamentos', frame: 'Molduras', emblem: 'Emblemas', effect: 'Efeitos' }[k]}</button>)}</div>
            <table class="tbl"><thead><tr><th>Item</th><th>Personagem compatível</th><th>Raridade estética</th><th>Estado</th><th>Obtido via</th><th /></tr></thead>
              <tbody>{mine.filter((c) => filter === 'todos' || c.kind === filter).map((c) => { const d = skinDefOf(c.defId); const owns = d && Object.values(s.units).some((u) => u.owner === ME && !u.destroyed && u.characterId === d.characterId); return (
                <tr key={c.id}><td>{cosmeticLabel(c)}</td><td>{d ? `${charOfEcon(d.characterId).name}${owns ? '' : ' (não possuído)'}` : '—'}</td><td>{d ? tierName(d.tier) : '—'}</td>
                  <td>{c.equippedOn ? 'Equipada' : c.locks.length ? c.locks.join(', ') : c.kind === 'skin' ? 'Desbloqueada' : 'Guardado'}{c.provenance === 'premium' ? ' · premium (não transferível)' : ''}</td><td>{c.source}</td>
                  <td>{c.kind === 'skin' && <Btn size="sm" variant="ghost" disabled={!owns} onClick={() => setEquipFor(c)}>{c.equippedOn ? 'Trocar' : 'Equipar'}</Btn>}</td></tr>); })}</tbody></table>
          </div>)}

        <div class="row forge__opts"><Switch on={settings.heavyFx} onChange={(v) => settingsStore.set({ heavyFx: v })} label="Efeitos pesados" /><span class="small">Efeitos pesados</span></div>
      </section>
      {odds && <TransformOddsModal onClose={() => setOdds(false)} />}
      {equipFor && <EquipModal item={equipFor} onClose={() => setEquipFor(null)} />}
    </div>
  );
}

function EquipModal({ item, onClose }: { item: CosmeticItem; onClose: () => void }) {
  const s = useEcon();
  const d = skinDefOf(item.defId)!;
  const units = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed && u.characterId === d.characterId);
  return (
    <Modal title={`Equipar ${d.name}`} onClose={onClose}>
      {units.length === 0 ? <p>Você ainda não possui {charOfEcon(d.characterId).name}. A skin fica guardada e poderá ser equipada quando adquirir o personagem.</p> : (
        <div class="equip-grid">{units.map((u) => <div key={u.id} class="equip-opt"><UnitCard unit={u} /><span class="small">Emissão #{u.serial}{u.bound ? ' · edição vinculada' : ''}</span>
          <Btn size="sm" disabled={!!u.bound || u.equippedSkin === item.id} onClick={() => { const k = newOpKey('equip'); const r = run((st) => equipSkin(st, ctx, k, ME, u.id, item.id)); toast(r.ok ? 'Skin equipada. Ela continua sua mesmo se a unidade for vendida.' : r.message); if (r.ok) onClose(); }}>{u.equippedSkin === item.id ? 'Equipada' : 'Equipar aqui'}</Btn></div>)}</div>)}
    </Modal>
  );
}
