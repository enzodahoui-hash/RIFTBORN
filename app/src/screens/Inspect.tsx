import { useMemo, useState } from 'preact/hooks';
import { Btn, DemoTag } from '@/ui/common';
import { Card, type CardVariant } from '@/cards/Card';
import { toCardView, IV_LABELS, abilitiesOf, originBonusText } from '@/cards/viewModel';
import { useMyUnits, rawUnit, toCardUnit } from '@/inventory/units';
import type { CardUnit } from '@/domain/types';
import { CHAR_BY_ID, SKINS } from '@/demo/characters';
import { FINISHES, ORIGINS, RARITIES } from '@/config/universe';
import { PROVISIONAL } from '@/config/provisional';
import { OriginSymbol } from '@/art/emblems';
import { Icon } from '@/art/icons';
import { libraryStore, toggleIn } from '@/state/stores';
import { useStore } from '@/state/store';
import { audio } from '@/audio/engine';

export default function Inspect({ params }: { params: string[] }) {
  const mine = useMyUnits();
  const raw = rawUnit(params[0] ?? '');
  const unit = raw ? toCardUnit(raw) : mine[0];
  if (!unit) return <div class="screen"><div class="empty"><p>Unidade não encontrada no seu inventário.</p><a class="btn" href="#/collection">Voltar à coleção</a></div></div>;
  return <InspectUnit key={unit.id} unit={unit} mine={mine} />;
}

function InspectUnit({ unit, mine }: { unit: CardUnit; mine: CardUnit[] }) {
  const view = useMemo(() => toCardView(unit), [unit.id]);
  const c = CHAR_BY_ID[unit.characterId]; const sk = SKINS[unit.cosmetic.skin]; const fin = FINISHES[unit.cosmetic.finish];
  const [tab, setTab] = useState<'info' | 'iv' | 'hist'>('info');
  const [breakFrame, setBreak] = useState(true);
  const lib = useStore(libraryStore);
  const fav = lib.favorites.includes(unit.id);
  const idx = Math.max(0, mine.findIndex(u => u.id === unit.id));
  const go = (d: number) => { if (!mine.length) return; const n = mine[(idx + d + mine.length) % mine.length]; audio.sfx('nav'); location.hash = `#/inspect/${n.id}`; };
  const o = ORIGINS[c.origin]; const r = RARITIES[c.rarity]; const sr = RARITIES[sk.rarity];
  return (
    <div class="screen screen--bleed inspect" style={`--o1:${o.primary};--o2:${o.glow};--odark:${o.dark}`}>
      <div class="inspect__bg" aria-hidden="true" />
      <div class="inspect__stage">
        <a class="btn btn--ghost btn--sm inspect__back" href="#/collection"><Icon name="back" size={16} />Coleção</a>
        <div class="inspect__card"><Card view={view} variant="inspect" fx={{ breakFrame }} /></div>
        <p class="inspect__hint small muted">Arraste ou mova o ponteiro para inclinar e mudar a luz.</p>
        <div class="row inspect__nav"><Btn variant="secondary" size="sm" icon="back" onClick={() => go(-1)}>Anterior</Btn><Btn variant="secondary" size="sm" onClick={() => go(1)}>Próxima<Icon name="chevron" size={16} /></Btn></div>
      </div>
      <aside class="inspect__panel panel panel--glass">
        <div class="eyebrow"><OriginSymbol origin={c.origin} size={14} /> {o.name} · {r.name}</div>
        <h1 class="display inspect__name">{c.name}</h1>
        <p class="muted">{c.title}</p>
        <div role="tablist" class="tabs">{(['info', 'iv', 'hist'] as const).map(t => <button key={t} role="tab" class="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t === 'info' ? 'Detalhes' : t === 'iv' ? 'IV' : 'Histórico'}</button>)}</div>
        {tab === 'info' && <div class="stack">
          <dl class="kv">
            <dt>Poder</dt><dd class="num">{view.power}</dd><dt>Dano</dt><dd class="num">{view.damage}</dd><dt>Estrelas</dt><dd class="num">{'★'.repeat(view.stars)}</dd>
            <dt>{abilitiesOf(c.id).length > 1 ? 'Habilidades' : 'Habilidade'}</dt><dd>{abilitiesOf(c.id).map(a => <div key={a.id}><b>{a.name}</b>{a.chance !== undefined && <span class="small"> · chance {Math.round(a.chance * 100)}%</span>}<br /><span class="small muted">{a.text}</span></div>)}</dd>
            <dt>Origem</dt><dd><span class="small muted">{originBonusText(c.origin)}</span></dd>
            <dt>Acabamento</dt><dd>{fin.name} <span class="small muted">— {fin.blurb}</span></dd>
            <dt>Skin</dt><dd>{sk.name} <span class="small muted">({sr.name}) · {sk.season}</span></dd>
            <dt>Variante</dt><dd>{unit.cosmetic.variant}</dd>
            <dt>Padrão</dt><dd class="num">#{unit.cosmetic.patternSeed}</dd>
            <dt>Edição</dt><dd>{unit.cosmetic.edition} · {unit.cosmetic.season}</dd>
            <dt>Série</dt><dd class="num">{unit.cosmetic.serial ? `${unit.cosmetic.serial.n}/${unit.cosmetic.serial.of}` : 'Sem numeração'}</dd>
          </dl>
          <p class="small">{c.lore}</p>
        </div>}
        {tab === 'iv' && <div class="stack">
          <p class="small muted">Cada cópia tem valores individuais. Nesta versão os IVs não alteram o combate (contrato neutro); o impacto competitivo, pequeno, ainda será definido. <DemoTag /></p>
          {[unit.iv.a, unit.iv.b, unit.iv.c].map((v, i) => <div key={i} class="ivrow"><span>{IV_LABELS[i]}</span><div class="ivbar" role="img" aria-label={`${IV_LABELS[i]} ${v} de ${PROVISIONAL.ivMax}`}><i style={`--v:${(v / PROVISIONAL.ivMax) * 100}%`} /></div><b class="num">{v}/{PROVISIONAL.ivMax}</b></div>)}
          <div class="ivtotal"><span>Perfeição</span><b class="display">{view.ivPct}%</b></div>
        </div>}
        {tab === 'hist' && <div class="stack">
          <h3 class="panel__title">Linha do tempo</h3>
          <ol class="timeline">{unit.history.map((h, i) => <li key={i}><time>{h.at}</time><b>{h.kind}</b><span>{h.text}</span></li>)}</ol>
          <h3 class="panel__title">Proprietários</h3>
          <ol class="timeline">{unit.owners.map((w, i) => <li key={i}><time>{w.from}{w.to ? ` → ${w.to}` : ' → hoje'}</time><b>{w.org}</b></li>)}</ol>
        </div>}
        <div class="row row--wrap inspect__actions">
          <Btn variant={fav ? 'primary' : 'secondary'} size="sm" icon="heart" onClick={() => libraryStore.set(s => ({ ...s, favorites: toggleIn(s.favorites, unit.id) }))}>{fav ? 'Favorita' : 'Favoritar'}</Btn>
          <label class="row small check"><input type="checkbox" checked={breakFrame} onChange={e => setBreak((e.target as HTMLInputElement).checked)} /> Quebra de moldura</label>
        </div>
      </aside>
    </div>
  );
}
export type { CardVariant };
