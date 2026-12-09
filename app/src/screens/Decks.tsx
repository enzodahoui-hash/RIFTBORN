import { useEffect, useMemo, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { useMyUnits, myUnit, isUsable, rawUnit } from '@/inventory/units';
import { ORIGINS } from '@/config/universe';
import { PROVISIONAL } from '@/config/provisional';
import { decksStore, type SavedDeck } from '@/state/stores';
import { useStore } from '@/state/store';
import { OriginSymbol } from '@/art/emblems';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { MODE_LIST } from '@/combat/modes.ts';
import { autoFill, deckReport, ensureStarterDeck, modeOf } from '@/battle/bridge';

const blank = (): SavedDeck => ({ id: 'd' + Math.random().toString(36).slice(2, 7), name: 'Novo deck', slots: Array(PROVISIONAL.deckSize).fill(null) });
export default function Decks() {
  const st = useStore(decksStore);
  const deck = st.decks.find(d => d.id === st.activeId) ?? st.decks[0];
  const [filter, setFilter] = useState('');
  const units = useMyUnits();
  const views = useMemo(() => units.map(toCardView), [units]);
  const update = (d: SavedDeck) => decksStore.set(s => ({ ...s, decks: s.decks.map(x => (x.id === d.id ? d : x)) }));
  useEffect(() => { ensureStarterDeck(); }, []);
  if (!deck) return (
    <div class="screen"><PageHead eyebrow="Estratégia" title="Seus" em="decks" />
      <div class="empty"><Icon name="decks" size={40} /><p>Você ainda não montou nenhum deck.</p><Btn onClick={() => { const d = blank(); decksStore.set({ decks: [d], activeId: d.id }); }} icon="plus">Criar primeiro deck</Btn></div></div>
  );
  const mode = modeOf(st.modeId);
  const used = deck.slots.filter(Boolean) as string[];
  const add = (key: string) => {
    if (used.includes(key)) { toast('Esta cópia já está no deck.'); return; }
    if (!isUsable(key)) { toast('Unidade travada (anunciada, em leilão ou em troca) ou de personagem legado.'); return; }
    const ch = myUnit(key)?.characterId;
    if (used.some(k => myUnit(k)?.characterId === ch)) { toast('Este personagem já está no deck. Skins, acabamentos e IVs diferentes contam como o mesmo personagem.'); return; }
    const i = deck.slots.indexOf(null); if (i < 0) { toast(`Deck cheio (limite provisório: ${PROVISIONAL.deckSize}).`); return; }
    const slots = [...deck.slots]; slots[i] = key; update({ ...deck, slots }); audio.sfx('select');
  };
  const remove = (i: number) => { const slots = [...deck.slots]; slots[i] = null; update({ ...deck, slots }); audio.sfx('deselect'); };
  const cards = used.map(k => myUnit(k)!).filter(Boolean);
  const dist = Object.keys(ORIGINS).map(o => ({ o, n: cards.filter(u => ORIGINS[(toCardView(u).origin)].id === o).length }));
  const avgIv = cards.length ? Math.round(cards.reduce((s, u) => s + toCardView(u).ivPct, 0) / cards.length) : 0;
  const stars = cards.reduce((s, u) => s + toCardView(u).stars, 0);
  const uniqueChars = new Set(cards.map(u => u.characterId)).size;
  void uniqueChars;
  const rep = deckReport(deck, mode);
  const issues = rep.messages;
  const filtered = views.filter(v => !filter || v.name.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div class="screen decks">
      <PageHead eyebrow="Estratégia" title="Seus" em="decks" sub="8 personagens distintos, cada um custando de 2 a 5 estrelas. O limite total depende da arena. Os decks ficam salvos no servidor; unidades vendidas ou trocadas saem do deck automaticamente." />
      <div class="row row--wrap arena-pick" role="radiogroup" aria-label="Arena" style="margin-bottom:12px">
        {MODE_LIST.filter(m => m.kind !== 'lab').map(m => <button key={m.id} role="radio" aria-checked={m.id === mode.id} class={`chip chip--btn ${m.id === mode.id ? 'is-on' : ''}`} onClick={() => { decksStore.set({ modeId: m.id }); audio.sfx('click'); }} title={m.note}>{m.name} · {m.starLimit}★{m.provisional ? '' : ' ✓'}</button>)}
      </div>
      <div class="row row--wrap" style="margin-bottom:16px">
        <div class="tabs" role="tablist">{st.decks.map(d => <button key={d.id} role="tab" class="tab" aria-selected={d.id === deck.id} onClick={() => decksStore.set({ activeId: d.id })}>{d.name}</button>)}</div>
        <Btn size="sm" variant="secondary" icon="plus" onClick={() => { const d = blank(); decksStore.set(s => ({ decks: [...s.decks, d], activeId: d.id })); }}>Novo</Btn>
        <input class="input decks__name" value={deck.name} maxLength={24} aria-label="Nome do deck" onInput={e => update({ ...deck, name: (e.target as HTMLInputElement).value })} />
        <Btn size="sm" variant="ghost" icon="refresh" onClick={() => {
          const slots = autoFill(deck.slots, mode) ?? autoFill([], mode);
          if (!slots) { toast(`Impossível montar 8 personagens distintos em ${mode.starLimit}★ com a sua coleção.`); return; }
          update({ ...deck, slots }); toast(`Deck completado dentro de ${mode.starLimit}★.`);
        }}>Completar</Btn>
        <Btn size="sm" variant="danger" icon="close" disabled={st.decks.length < 2} onClick={() => { if (!confirm(`Excluir o deck “${deck.name}”?`)) return; decksStore.set(s => { const decks = s.decks.filter(d => d.id !== deck.id); return { decks, activeId: decks[0]?.id ?? null }; }); }}>Excluir</Btn>
      </div>

      <div class="decks__layout">
        <section class="panel panel--glass">
          <h2 class="panel__title">Deck · {used.length}/{mode.deckSize}</h2>
          <div class="slots">{deck.slots.map((k, i) => { const u = k ? myUnit(k) ?? null : null; return (
            <div key={i} data-slot-unit={k ?? ''} class={`slot ${u ? 'has' : ''}`}>{u ? <><Card view={toCardView(u)} variant="deck" /><button class="slot__x iconbtn" aria-label={`Remover ${toCardView(u).name}`} onClick={() => remove(i)}><Icon name="close" size={14} /></button></> : <span class="slot__empty"><Icon name="plus" size={20} /><small>Vaga {i + 1}</small></span>}</div>); })}</div>
          <div class="deckstats">
            <div><span class="small muted">Estrelas</span><b class={`display ${stars > mode.starLimit ? 'is-bad' : ''}`}>{stars}<small class="muted">/{mode.starLimit}</small></b></div>
            <div><span class="small muted">IV médio</span><b class="display">{avgIv}%</b></div>
            <div class="hist" aria-label="Distribuição por estrelas">{[2, 3, 4, 5].map(n => { const c = cards.filter(u => toCardView(u).stars === n).length; return <span key={n} title={`${n} estrela(s): ${c}`}><i style={`--h:${Math.min(100, c * 34)}%`} /><b>{n}★</b></span>; })}</div>
            <div class="origin-dist" aria-label="Distribuição por origem">{dist.map(d => <span key={d.o} class={d.n ? 'on' : ''} title={ORIGINS[d.o as keyof typeof ORIGINS].name}><OriginSymbol origin={d.o as keyof typeof ORIGINS} size={18} color={ORIGINS[d.o as keyof typeof ORIGINS].primary} />{d.n}</span>)}</div>
          </div>
          <div class={`validity ${issues.length ? 'warn' : 'ok'}`} role="status"><Icon name={issues.length ? 'info' : 'check'} size={16} />{issues.length ? <span>{issues.map((m, i) => <span key={i} style="display:block">{m}</span>)}</span> : `Deck válido para a ${mode.name}.`}</div>
          <div class="row" style="margin-top:12px"><a class={`btn btn--primary ${rep.ok ? '' : 'is-disabled'}`} aria-disabled={!rep.ok} href={rep.ok ? '#/battle' : undefined} onClick={e => { if (!rep.ok) { e.preventDefault(); toast('Corrija o deck antes de batalhar.'); } }}><Icon name="battle" size={16} />Batalhar com este deck</a></div>
        </section>
        <section class="panel panel--glass decks__pool">
          <div class="row"><h2 class="panel__title grow">Coleção</h2><input class="input" placeholder="Filtrar" value={filter} onInput={e => setFilter((e.target as HTMLInputElement).value)} aria-label="Filtrar cartas" style="max-width:180px" /></div>
          <div class="pool">{filtered.map(v => <button key={v.key} data-unit={v.key} class={`pool__item ${used.includes(v.key) ? "is-used" : ""}`} onClick={() => add(v.key)} aria-label={`Adicionar ${v.name}`}><Card view={v} variant="deck" interactive={false} /><span class="pool__meta">{v.stars}★ · Nv {rawUnit(v.key)?.level ?? 1} · IV {v.ivPct}%{isUsable(v.key) ? '' : ' · 🔒 travada'}</span></button>)}</div>
        </section>
      </div>
    </div>
  );
}
