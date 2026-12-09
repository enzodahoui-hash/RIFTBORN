import { useMemo, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView, type CardView } from '@/cards/viewModel';
import { useMyUnits, ownedCharacters, rawUnit } from '@/inventory/units';
import { CHARACTERS } from '@/demo/characters';
import { FINISH_LIST, ORIGIN_LIST, RARITY_LIST, RARITIES } from '@/config/universe';
import { OriginSymbol } from '@/art/emblems';
import { Silhouette } from '@/art/CharacterArt';
import { libraryStore, toggleIn } from '@/state/stores';
import { useStore } from '@/state/store';
import { Icon } from '@/art/icons';
import { PROVISIONAL } from '@/config/provisional';
import { toast } from '@/ui/toast';

type Sort = 'rarity' | 'name' | 'iv' | 'finish';
export default function Collection() {
  const lib = useStore(libraryStore);
  const [q, setQ] = useState(''); const [origin, setOrigin] = useState<string>(''); const [rar, setRar] = useState(''); const [fin, setFin] = useState('');
  const [sort, setSort] = useState<Sort>('rarity'); const [onlyFav, setOnlyFav] = useState(false);
  const [cmp, setCmp] = useState<string[]>([]);
  const units = useMyUnits();
  const views = useMemo(() => units.map(toCardView), [units]);
  const owned = ownedCharacters();
  const list = useMemo(() => {
    let l = views.filter(v => (!q || v.name.toLowerCase().includes(q.toLowerCase())) && (!origin || v.origin === origin) && (!rar || v.rarity === rar) && (!fin || v.finish === fin) && (!onlyFav || lib.favorites.includes(v.key)));
    l = [...l].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'iv' ? b.ivPct - a.ivPct : sort === 'finish' ? a.finish.localeCompare(b.finish) : RARITIES[b.rarity].tier - RARITIES[a.rarity].tier || a.name.localeCompare(b.name));
    return l;
  }, [views, q, origin, rar, fin, sort, onlyFav, lib.favorites]);
  const found = CHARACTERS.filter(c => owned.has(c.id));
  const locked = CHARACTERS.filter(c => !owned.has(c.id) && c.status === 'oficial');
  const toggleCmp = (v: CardView) => setCmp(c => c.includes(v.key) ? c.filter(x => x !== v.key) : c.length >= PROVISIONAL.compareMax ? [c[1], v.key] : [...c, v.key]);
  const cmpViews = cmp.map(k => views.find(v => v.key === k)!).filter(Boolean);

  return (
    <div class="screen coll">
      <PageHead eyebrow="Acervo" title="Sua" em="coleção" sub={`${units.length} unidades suas no servidor · ${found.length} personagens diferentes. Unidades anunciadas, em leilão ou em troca aparecem com cadeado.`} />
      <div class="toolbar panel panel--flat">
        <label class="field grow"><span class="sr-only">Buscar</span><span class="input-icon"><Icon name="search" size={18} /><input class="input" placeholder="Buscar personagem" value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar personagem" /></span></label>
        <select class="select" value={origin} onChange={e => setOrigin((e.target as HTMLSelectElement).value)} aria-label="Origem"><option value="">Origem</option>{ORIGIN_LIST.map(o => <option value={o.id}>{o.legacy ? `${o.name} (legado)` : o.name}</option>)}</select>
        <select class="select" value={rar} onChange={e => setRar((e.target as HTMLSelectElement).value)} aria-label="Raridade"><option value="">Raridade</option>{RARITY_LIST.map(o => <option value={o.id}>{o.name}</option>)}</select>
        <select class="select" value={fin} onChange={e => setFin((e.target as HTMLSelectElement).value)} aria-label="Acabamento"><option value="">Acabamento</option>{FINISH_LIST.map(o => <option value={o.id}>{o.name}</option>)}</select>
        <select class="select" value={sort} onChange={e => setSort((e.target as HTMLSelectElement).value as Sort)} aria-label="Ordenar"><option value="rarity">Ordenar: raridade</option><option value="name">Nome</option><option value="iv">IV</option><option value="finish">Acabamento</option></select>
        <button class={`chip chip--btn ${onlyFav ? 'is-on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Icon name="heart" size={14} />Favoritas</button>
      </div>

      {cmpViews.length > 0 && (
        <div class="cmp panel panel--glass">
          <div class="row"><h3 class="panel__title grow">Comparar cópias</h3><Btn size="sm" variant="ghost" onClick={() => setCmp([])}>Limpar</Btn></div>
          <div class="cmp__row">{cmpViews.map(v => (
            <div class="cmp__col" key={v.key}><div class="cmp__card"><Card view={v} variant="compact" /></div>
              <dl class="kv"><dt>Poder</dt><dd class="num">{v.power}</dd><dt>Dano</dt><dd class="num">{v.damage}</dd><dt>IV</dt><dd class="num">{v.ivPct}%</dd><dt>Acabamento</dt><dd>{FINISH_LIST.find(f => f.id === v.finish)!.name}</dd><dt>Série</dt><dd class="num">{v.serial ? `${v.serial.n}/${v.serial.of}` : '—'}</dd></dl></div>))}
            {cmpViews.length === 1 && <p class="small muted">Escolha outra cópia para comparar.</p>}</div>
        </div>
      )}

      {list.length === 0 ? <div class="empty"><Icon name="search" size={32} /><p>Nenhuma carta com esses filtros.</p><Btn variant="secondary" size="sm" onClick={() => { setQ(''); setOrigin(''); setRar(''); setFin(''); setOnlyFav(false); }}>Limpar filtros</Btn></div> : (
        <div class="cgrid" role="list">
          {list.map(v => (
            <div class="cgrid__item" role="listitem" key={v.key}>
              <a href={`#/inspect/${v.key}`} aria-label={`Inspecionar ${v.name}, ${RARITIES[v.rarity].name}`}><Card view={v} variant="compact" badge={undefined} /></a>
              <div class="cgrid__bar">
                <button class={`iconbtn ${lib.favorites.includes(v.key) ? 'is-on' : ''}`} aria-pressed={lib.favorites.includes(v.key)} aria-label={`Favoritar ${v.name}`} onClick={() => { libraryStore.set(s => ({ ...s, favorites: toggleIn(s.favorites, v.key) })); }}><Icon name="heart" size={16} /></button>
                <span class="cgrid__name">{v.name}<small>Nv {rawUnit(v.key)?.level ?? 1} · IV {v.ivPct}%{rawUnit(v.key)?.locks.length ? ' · 🔒' : ''}</small></span>
                <button class={`iconbtn ${cmp.includes(v.key) ? 'is-on' : ''}`} aria-pressed={cmp.includes(v.key)} aria-label={`Comparar ${v.name}`} onClick={() => { toggleCmp(v); }}><Icon name="compare" size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 class="display" style="margin:32px 0 12px">Personagens que você ainda não tem</h2>
      <p class="small muted" style="margin-bottom:12px">Obtenha novos personagens abrindo relicários, no mercado ou com fragmentos.</p>
      <div class="locked-row">{locked.map(c => <a key={c.id} class="locked" href="#/relics" onClick={() => toast('Novos personagens vêm de relicários, do mercado ou de fragmentos.')}><div class="locked__art"><Silhouette characterId={c.id} u={`lk-${c.id}`} /></div><span><OriginSymbol origin={c.origin} size={16} /> ???</span></a>)}</div>
    </div>
  );
}
