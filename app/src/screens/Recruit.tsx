import { useState } from 'preact/hooks';
import { Btn, DemoTag, Modal, PageHead } from '@/ui/common';
import { REGIONS, type Region } from '@/demo/world';
import { ORIGINS } from '@/config/universe';
import { Scene } from '@/art/scenes';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { DEMO_UNITS, isDiscovered } from '@/demo/units';
import { CHAR_BY_ID } from '@/demo/characters';
import { OriginSymbol } from '@/art/emblems';
import { audio } from '@/audio/engine';

export default function Recruit() {
  const [region, setRegion] = useState<Region | null>(null);
  const [found, setFound] = useState<string | null>(null);
  const explore = (r: Region) => { audio.sfx('whoosh'); setFound(r.characterIds[Math.floor(Math.random() * r.characterIds.length)]); };
  const view = found ? toCardView(DEMO_UNITS.find(u => u.characterId === found) ?? DEMO_UNITS[0]) : null;
  return (
    <div class="screen recruit">
      <PageHead eyebrow="Expedições" title="Recrutamento" em="por região" sub="Cinco regiões ilustradas. A descoberta é uma demonstração: sem probabilidades definidas." accent="#2fd3c0"><DemoTag /></PageHead>
      <div class="regions">
        {REGIONS.map(r => { const o = ORIGINS[r.origin]; return (
          <button key={r.id} class="region" style={`--o1:${o.primary};--o2:${o.glow};--odark:${o.dark}`} onClick={() => { setRegion(r); setFound(null); audio.sfx('select'); }} aria-label={`Região ${r.name}`}>
            <svg class="region__scene" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Scene origin={r.origin} layer="far" u={`rg-f-${r.id}`} /><Scene origin={r.origin} layer="mid" u={`rg-m-${r.id}`} /><Scene origin={r.origin} layer="fg" u={`rg-g-${r.id}`} /></svg>
            <span class="region__shade" /><span class="region__label"><span class="eyebrow"><OriginSymbol origin={r.origin} size={14} /> {o.name}</span><b class="display">{r.name}</b><small>{r.blurb}</small></span>
          </button>); })}
      </div>
      {region && <Modal title={region.name} onClose={() => { setRegion(null); setFound(null); }}>
        <div class="stack">
          <p>{region.blurb}</p>
          {!view ? <><p class="muted"><i>{region.encounter}</i></p><Btn class="btn--cta" icon="recruit" onClick={() => explore(region)}>Explorar região</Btn></> :
            <div class="recruit__result"><div class="recruit__card"><Card view={view} variant="inspect" /></div>
              <div class="stack"><div class="eyebrow">{isDiscovered(found!) ? 'Reencontro' : 'Novo personagem'}</div><h3 class="display">{CHAR_BY_ID[found!].name}</h3><p class="small muted">{CHAR_BY_ID[found!].tagline}</p><p class="small">Demonstração: nada é adicionado à coleção.</p><Btn variant="secondary" onClick={() => setFound(null)}>Explorar de novo</Btn></div></div>}
        </div>
      </Modal>}
    </div>
  );
}
