import { useEffect, useMemo, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { DEMO_UNITS, UNIT_BY_ID } from '@/demo/units';
import { ORIGINS, RARITIES } from '@/config/universe';
import { PROVISIONAL } from '@/config/provisional';
import { decksStore, type SavedDeck } from '@/state/stores';
import { useStore } from '@/state/store';
import { OriginSymbol } from '@/art/emblems';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';

const blank = (): SavedDeck => ({ id: 'd' + Math.random().toString(36).slice(2, 7), name: 'Novo deck', slots: Array(PROVISIONAL.deckSize).fill(null) });
export default function Decks() {
  const st = useStore(decksStore);
  const deck = st.decks.find(d => d.id === st.activeId) ?? st.decks[0];
  const [filter, setFilter] = useState('');
  const views = useMemo(() => DEMO_UNITS.map(toCardView), []);
  const update = (d: SavedDeck) => decksStore.set(s => ({ ...s, decks: s.decks.map(x => (x.id === d.id ? d : x)) }));
  useEffect(() => {
    if (decksStore.get().decks.length) return;
    const best = [...views].sort((a, b) => RARITIES[b.rarity].tier - RARITIES[a.rarity].tier || b.ivPct - a.ivPct); const seen = new Set<string>(); const slots: string[] = [];
    for (const v of best) { if (!seen.has(v.characterId) && slots.length < PROVISIONAL.deckSize) { seen.add(v.characterId); slots.push(v.key); } }
    const d = { ...blank(), name: 'Deck inicial (demo)', slots };
    decksStore.set({ decks: [d], activeId: d.id });
  }, []);
  if (!deck) return (
    <div class="screen"><PageHead eyebrow="Estratégia" title="Seus" em="decks" />
      <div class="empty"><Icon name="decks" size={40} /><p>Você ainda não montou nenhum deck.</p><Btn onClick={() => { const d = blank(); decksStore.set({ decks: [d], activeId: d.id }); }} icon="plus">Criar primeiro deck</Btn></div></div>
  );
  const used = deck.slots.filter(Boolean) as string[];
  const add = (key: string) => {
    if (used.includes(key)) { toast('Esta cópia já está no deck.'); return; }
    const i = deck.slots.indexOf(null); if (i < 0) { toast(`Deck cheio (limite provisório: ${PROVISIONAL.deckSize}).`); return; }
    const slots = [...deck.slots]; slots[i] = key; update({ ...deck, slots }); audio.sfx('select');
  };
  const remove = (i: number) => { const slots = [...deck.slots]; slots[i] = null; update({ ...deck, slots }); audio.sfx('deselect'); };
  const cards = used.map(k => UNIT_BY_ID[k]).filter(Boolean);
  const dist = Object.keys(ORIGINS).map(o => ({ o, n: cards.filter(u => ORIGINS[(toCardView(u).origin)].id === o).length }));
  const avgIv = cards.length ? Math.round(cards.reduce((s, u) => s + toCardView(u).ivPct, 0) / cards.length) : 0;
  const stars = cards.reduce((s, u) => s + toCardView(u).stars, 0);
  const uniqueChars = new Set(cards.map(u => u.characterId)).size;
  const issues: string[] = [];
  if (used.length < PROVISIONAL.deckSize) issues.push(`Faltam ${PROVISIONAL.deckSize - used.length} carta(s) (tamanho provisório: ${PROVISIONAL.deckSize}).`);
  if (uniqueChars < used.length) issues.push('Há personagens repetidos (regra de repetição ainda não definida).');
  const filtered = views.filter(v => !filter || v.name.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div class="screen decks">
      <PageHead eyebrow="Estratégia" title="Seus" em="decks" sub="Os limites de composição são provisórios, só para demonstrar a interface." />
      <div class="row row--wrap" style="margin-bottom:16px">
        <div class="tabs" role="tablist">{st.decks.map(d => <button key={d.id} role="tab" class="tab" aria-selected={d.id === deck.id} onClick={() => decksStore.set({ activeId: d.id })}>{d.name}</button>)}</div>
        <Btn size="sm" variant="secondary" icon="plus" onClick={() => { const d = blank(); decksStore.set(s => ({ decks: [...s.decks, d], activeId: d.id })); }}>Novo</Btn>
        <input class="input decks__name" value={deck.name} maxLength={24} aria-label="Nome do deck" onInput={e => update({ ...deck, name: (e.target as HTMLInputElement).value })} />
        <Btn size="sm" variant="ghost" icon="refresh" onClick={() => {
          const best = [...views].sort((a, b) => RARITIES[b.rarity].tier - RARITIES[a.rarity].tier || b.ivPct - a.ivPct); const seen = new Set<string>(); const slots: string[] = [];
          for (const v of best) { if (!seen.has(v.characterId) && slots.length < PROVISIONAL.deckSize) { seen.add(v.characterId); slots.push(v.key); } }
          update({ ...deck, slots: [...slots, ...Array(PROVISIONAL.deckSize - slots.length).fill(null)] }); toast('Deck preenchido automaticamente (demo).');
        }}>Preencher</Btn>
        <Btn size="sm" variant="danger" icon="close" disabled={st.decks.length < 2} onClick={() => { if (!confirm(`Excluir o deck “${deck.name}”?`)) return; decksStore.set(s => { const decks = s.decks.filter(d => d.id !== deck.id); return { decks, activeId: decks[0]?.id ?? null }; }); }}>Excluir</Btn>
      </div>

      <div class="decks__layout">
        <section class="panel panel--glass">
          <h2 class="panel__title">Deck · {used.length}/{PROVISIONAL.deckSize}</h2>
          <div class="slots">{deck.slots.map((k, i) => { const u = k ? UNIT_BY_ID[k] : null; return (
            <div key={i} class={`slot ${u ? 'has' : ''}`}>{u ? <><Card view={toCardView(u)} variant="deck" /><button class="slot__x iconbtn" aria-label={`Remover ${toCardView(u).name}`} onClick={() => remove(i)}><Icon name="close" size={14} /></button></> : <span class="slot__empty"><Icon name="plus" size={20} /><small>Vaga {i + 1}</small></span>}</div>); })}</div>
          <div class="deckstats">
            <div><span class="small muted">Estrelas</span><b class="display">{stars}</b></div>
            <div><span class="small muted">IV médio</span><b class="display">{avgIv}%</b></div>
            <div class="hist" aria-label="Distribuição por estrelas">{[1, 2, 3, 4, 5].map(n => { const c = cards.filter(u => toCardView(u).stars === n).length; return <span key={n} title={`${n} estrela(s): ${c}`}><i style={`--h:${Math.min(100, c * 34)}%`} /><b>{n}★</b></span>; })}</div>
            <div class="origin-dist" aria-label="Distribuição por origem">{dist.map(d => <span key={d.o} class={d.n ? 'on' : ''} title={ORIGINS[d.o as keyof typeof ORIGINS].name}><OriginSymbol origin={d.o as keyof typeof ORIGINS} size={18} color={ORIGINS[d.o as keyof typeof ORIGINS].primary} />{d.n}</span>)}</div>
          </div>
          <div class={`validity ${issues.length ? 'warn' : 'ok'}`} role="status"><Icon name={issues.length ? 'info' : 'check'} size={16} />{issues.length ? issues.join(' ') : 'Deck válido para a demonstração.'}</div>
        </section>
        <section class="panel panel--glass decks__pool">
          <div class="row"><h2 class="panel__title grow">Coleção</h2><input class="input" placeholder="Filtrar" value={filter} onInput={e => setFilter((e.target as HTMLInputElement).value)} aria-label="Filtrar cartas" style="max-width:180px" /></div>
          <div class="pool">{filtered.map(v => <button key={v.key} class={`pool__item ${used.includes(v.key) ? 'is-used' : ''}`} onClick={() => add(v.key)} aria-label={`Adicionar ${v.name}`}><Card view={v} variant="deck" interactive={false} /><span class="pool__meta">IV {v.ivPct}%{v.finish !== 'original' ? ` · ${v.finish}` : ''}</span></button>)}</div>
        </section>
      </div>
    </div>
  );
}
