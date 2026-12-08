/**
 * Elenco — the RIFTBORN launch roster as approved so far (only the 10 of the Ordem do Eclipse).
 * The other 60 candidates are NOT published (selection of the remaining 35 is pending); in development builds
 * they can be previewed behind an explicit toggle. Attributes/abilities are not shown because they are not approved.
 */
import { useState } from 'preact/hooks';
import { PageHead } from '@/ui/common';
import { FullArtCard } from '@/cards/FullArtCard';
import { RIFT_CANDIDATES } from '@/assets/riftborn.generated';
import { RIFT_ORIGINS, RIFT_ORIGIN_ORDER } from '@/config/riftborn';
import { RiftGlyph } from '@/art/riftGlyphs';
import { BRAND } from '@/config/brand';

const DEV = import.meta.env.DEV;

export default function Roster() {
  const [all, setAll] = useState(false);
  const list = RIFT_CANDIDATES.filter((c) => all || c.release === 'aprovado');
  return (
    <div class="screen roster">
      <PageHead eyebrow={`${BRAND.name} · Elenco`} title="Personagens" em="de lançamento"
        sub="Ordem do Eclipse: 10 personagens aprovados para o lançamento. Os outros 35 do elenco de 45 ainda serão escolhidos. Raridade e estrelas exibidas são provisórias; atributos e habilidades aguardam aprovação.">
        {DEV && <label class="row small" title="Somente em desenvolvimento: candidatos não são publicados"><input type="checkbox" checked={all} onChange={(e) => setAll((e.target as HTMLInputElement).checked)} /> Mostrar os 70 candidatos (dev)</label>}
      </PageHead>
      {RIFT_ORIGIN_ORDER.map((o) => {
        const cs = list.filter((c) => c.origin === o).sort((a, b) => Number(!!b.art?.served) - Number(!!a.art?.served)); if (!cs.length) return null;
        return (
          <section key={o} aria-labelledby={`ro-${o}`}>
            <h2 id={`ro-${o}`} class="roster__origin display"><RiftGlyph origin={o} size={26} />{RIFT_ORIGINS[o].name}<small class="muted small" style="text-transform:none;letter-spacing:0">· {RIFT_ORIGINS[o].theme}</small></h2>
            <div class="roster__grid">{cs.map((c) => <FullArtCard key={c.id} c={c} />)}</div>
          </section>
        );
      })}
    </div>
  );
}
