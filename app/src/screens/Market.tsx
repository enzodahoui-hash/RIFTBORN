import { useMemo, useState } from 'preact/hooks';
import { Btn, DemoTag, PageHead, Modal } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { MARKET_LISTINGS, MARKET_UNIT_BY_ID, priceHistory } from '@/demo/world';
import { FINISHES, RARITIES } from '@/config/universe';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';

function Spark({ data }: { data: number[] }) {
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - ((v - min) / (max - min || 1)) * 100}`).join(' ');
  return <svg class="spark" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Histórico de preço fictício"><polyline points={pts} fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" /></svg>;
}
export default function Market() {
  const [sel, setSel] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [kind, setKind] = useState<'todos' | 'fixo' | 'leilao'>('todos');
  const list = useMemo(() => MARKET_LISTINGS.filter(l => kind === 'todos' || l.kind === kind), [kind]);
  const cur = MARKET_LISTINGS.find(l => l.id === sel); const unit = cur && MARKET_UNIT_BY_ID[cur.unitId]; const v = unit && toCardView(unit);
  return (
    <div class="screen market">
      <PageHead eyebrow="Praça de Cinzaluz" title="Mercado" em="aberto" sub="Todos os anúncios, preços e vendedores são fictícios. Nenhuma regra econômica foi definida." accent="#f1c768"><DemoTag>Dados fictícios</DemoTag></PageHead>
      <div class="tabs" role="tablist" style="margin-bottom:16px">{(['todos', 'fixo', 'leilao'] as const).map(k => <button key={k} role="tab" class="tab" aria-selected={kind === k} onClick={() => setKind(k)}>{k === 'todos' ? 'Tudo' : k === 'fixo' ? 'Preço fixo' : 'Leilões'}</button>)}</div>
      <div class="mgrid">{list.map(l => { const u = MARKET_UNIT_BY_ID[l.unitId]; const w = toCardView(u); return (
        <article key={l.id} class="mitem panel panel--glass">
          <button class="mitem__card" onClick={() => setSel(l.id)} aria-label={`Ver anúncio de ${w.name}`}><Card view={w} variant="market" interactive={false} /></button>
          <div class="mitem__meta"><b>{w.name}</b><span class="small muted">{FINISHES[w.finish].name} · IV {w.ivPct}%</span>
            <div class="mitem__price"><Icon name="coin" size={18} /><b class="num display">{l.price.toLocaleString('pt-BR')}</b>{l.kind === 'leilao' && <span class="tag">Leilão · {l.bids} lances</span>}</div>
            <span class="small muted">{l.seller}{l.endsInMin ? ` · termina em ${Math.floor(l.endsInMin / 60)}h${String(l.endsInMin % 60).padStart(2, '0')}` : ''}</span></div>
        </article>); })}</div>
      {cur && v && unit && <Modal title={v.name} onClose={() => { setSel(null); setConfirm(false); }}>
        <div class="mdetail"><div class="mdetail__card"><Card view={v} variant="inspect" /></div>
          <div class="stack">
            <p class="small muted">{RARITIES[v.rarity].name} · {FINISHES[v.finish].name} · série {v.serial ? `${v.serial.n}/${v.serial.of}` : 'sem numeração'}</p>
            <div class="mitem__price"><Icon name="coin" size={22} /><b class="num display" style="font-size:2rem">{cur.price.toLocaleString('pt-BR')}</b></div>
            <div style="color:var(--brass-2);height:56px"><Spark data={priceHistory(unit.cosmetic.patternSeed)} /></div>
            <p class="small muted">Histórico de preço fictício (30 dias). Taxas e regras de mercado: não definidas.</p>
            {!confirm ? <Btn block class="btn--cta" onClick={() => setConfirm(true)}>{cur.kind === 'leilao' ? 'Dar lance…' : 'Comprar…'}</Btn> : (
              <div class="panel panel--flat stack" role="group" aria-label="Confirmar operação simulada">
                <b>Confirmar operação simulada</b>
                <dl class="kv"><dt>Item</dt><dd>{v.name} · {FINISHES[v.finish].name}</dd><dt>Preço</dt><dd class="num">{cur.price.toLocaleString('pt-BR')}</dd><dt>Taxa</dt><dd class="muted">não definida</dd></dl>
                <p class="small muted">Nenhum valor será movido: não existe economia nesta fase.</p>
                <div class="row"><Btn variant="ghost" onClick={() => setConfirm(false)}>Cancelar</Btn><span class="grow" /><Btn class="btn--cta" onClick={() => { toast('Operação simulada concluída. Nada foi debitado.'); setConfirm(false); setSel(null); }}>Confirmar</Btn></div>
              </div>)}
          </div></div>
      </Modal>}
    </div>
  );
}
