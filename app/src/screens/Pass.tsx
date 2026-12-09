import { useEffect, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { useStore } from '@/state/store';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { META_CONFIG } from '@/meta/config.ts';
import { DEMO_SHOP, validateShop, buyShopItem } from '@/meta/pass.ts';
import { OffTag, Tabs } from '@/meta-client/ui';
import { questsStore, loadQuests, claim, rewardText } from '@/net/quests';

export default function Pass() {
  const [tab, setTab] = useState<'passe' | 'loja' | 'assinatura'>('passe');
  return (
    <div class="screen">
      <PageHead eyebrow="Cosméticos" title="Passe" em="e loja" sub="Monetização apenas cosmética. Pagamentos DESATIVADOS nesta etapa: nada aqui cobra dinheiro, e relicários competitivos nunca são vendidos." accent="#c08bff" />
      <p class="validity warn" role="note" data-testid="payments-off">Pagamentos desativados · nenhuma compra com dinheiro real ou moeda premium é possível nesta versão.</p>
      <Tabs label="Seções" value={tab} onChange={setTab} tabs={[['passe', 'Passe da temporada'], ['loja', 'Loja cosmética'], ['assinatura', 'Assinatura']]} />
      {tab === 'passe' && <PassTrack />}
      {tab === 'loja' && <Shop />}
      {tab === 'assinatura' && <section class="panel panel--glass"><h2 class="panel__title">Assinatura opcional <OffTag /></h2><p class="small muted">Prevista como opcional e só cosmética/conveniência sem vantagem competitiva. Benefícios e preço não definidos; desativada ({String(META_CONFIG.monetization.subscriptionEnabled)}).</p></section>}
    </div>
  );
}

function PassTrack() {
  const { v } = useStore(questsStore);
  const [busy, setBusy] = useState(0);
  useEffect(() => { void loadQuests().catch(() => toast('Não foi possível carregar o passe do servidor.')); }, []);
  if (!v) return <p class="muted">Carregando…</p>;
  const p = v.pass;
  const take = async (level: number) => {
    if (busy) return; setBusy(level);
    const r = await claim({ kind: 'pass', level }); setBusy(0);
    if (!r.ok) { toast(r.message); return; }
    audio.sfx('select'); toast(`Nível ${level}: ${rewardText(r.granted)}`);
  };
  return (
    <div class="stack meta-root" style="gap:12px">
      <div class="panel panel--glass row row--wrap" data-testid="pass-head"><b class="grow">Temporada {p.season} · nível {p.level}/{p.levels}</b>
        <span class="small">{p.xp} XP de passe ({p.xpPerLevel} por nível): 20 por partida concluída, 100 por missão diária e 300 por semanal resgatada</span></div>
      <div class="pass-row eyebrow"><span>Nível</span><span>Gratuita</span><span>Premium (só cosméticos)</span></div>
      {p.track.map((t) => (
        <div key={t.level} class="pass-row" data-pass-level={t.level}>
          <span class="pass-tier">{t.level}</span>
          <div class={`pass-cell ${t.unlocked ? '' : 'is-locked'} ${t.claimed ? 'is-claimed' : ''}`}>
            <span class="small">{rewardText(t.reward)}</span>
            <Btn size="sm" variant={t.claimed ? 'ghost' : 'primary'} disabled={t.claimed || !t.unlocked || !!busy} onClick={() => take(t.level)}>{t.claimed ? 'Resgatado' : t.unlocked ? 'Resgatar' : 'Bloqueado'}</Btn>
          </div>
          <div class="pass-cell is-locked"><span class="tiny muted">Premium desligada na Alpha</span></div>
        </div>))}
      <p class="tiny muted">Trilha gratuita paga pelo servidor (créditos, essência e relicários). A trilha premium (cosméticos e 1000 moeda premium) não pode ser comprada nesta versão; nenhum nível é vendido e nada dá vantagem competitiva.</p>
    </div>
  );
}

function Shop() {
  const issues = validateShop(DEMO_SHOP);
  return (
    <div class="stack meta-root" style="gap:12px">
      <p class="small muted">Catálogo cosmético separado do mercado entre jogadores. Itens com preço fixo e conteúdo conhecido — nada aleatório é vendido. Validação do catálogo: {issues.length ? `${issues.length} problema(s)` : 'sem problemas'}.</p>
      <div class="meta-grid">{DEMO_SHOP.map((it) => (
        <article key={it.id} class="panel panel--glass" data-testid="shop-item"><span class="eyebrow">{it.kind}</span><h3>{it.label}</h3><p class="small">{it.price.amount} {it.price.currency === 'premium' ? 'moeda premium' : 'créditos'} <span class="muted">(preço de referência, não vigente)</span></p><span class="tiny muted">arte pendente</span>
          <Btn size="sm" variant="secondary" onClick={() => { buyShopItem(it.id); toast('Compra indisponível: pagamentos desativados nesta etapa.'); }}>Comprar</Btn></article>))}</div>
    </div>
  );
}
