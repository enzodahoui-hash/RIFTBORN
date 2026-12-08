import { useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { useStore } from '@/state/store';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { META_CONFIG } from '@/meta/config.ts';
import { passTiers, tierFromXp, claimTier, unlockPremium, DEMO_SHOP, validateShop, buyShopItem, type ClaimError } from '@/meta/pass.ts';
import { metaStore } from '@/meta-client/store';
import { run, ME } from '@/econ-client/host';
import { grantPassCredits } from '@/economy/inventory.ts';
import { LocalTag, OffTag, Tabs } from '@/meta-client/ui';

const MSG: Record<ClaimError, string> = { LOCKED: 'Nível do passe ainda não alcançado.', NO_PREMIUM: 'Trilha premium bloqueada.', ALREADY: 'Já resgatado.', EMPTY: 'Sem recompensa neste nível.', BAD_TIER: 'Nível inválido.' };

export default function Pass() {
  const [tab, setTab] = useState<'passe' | 'loja' | 'assinatura'>('passe');
  return (
    <div class="screen">
      <PageHead eyebrow="Cosméticos" title="Passe" em="e loja" sub="Monetização apenas cosmética. Pagamentos DESATIVADOS nesta etapa: nada aqui cobra dinheiro, e relicários competitivos nunca são vendidos." accent="#c08bff"><LocalTag /></PageHead>
      <p class="validity warn" role="note" data-testid="payments-off">Pagamentos desativados · nenhuma compra com dinheiro real ou moeda premium é possível nesta versão.</p>
      <Tabs label="Seções" value={tab} onChange={setTab} tabs={[['passe', 'Passe da temporada'], ['loja', 'Loja cosmética'], ['assinatura', 'Assinatura']]} />
      {tab === 'passe' && <PassTrack />}
      {tab === 'loja' && <Shop />}
      {tab === 'assinatura' && <section class="panel panel--glass"><h2 class="panel__title">Assinatura opcional <OffTag /></h2><p class="small muted">Prevista como opcional e só cosmética/conveniência sem vantagem competitiva. Benefícios e preço não definidos; desativada ({String(META_CONFIG.monetization.subscriptionEnabled)}).</p></section>}
    </div>
  );
}

function PassTrack() {
  const m = useStore(metaStore); const p = m.pass;
  const reached = tierFromXp(p.xp);
  const claim = (tier: number, track: 'free' | 'premium') => {
    const r = claimTier(p, tier, track);
    if (!r.ok) { toast(MSG[r.error]); return; }
    if (r.reward.kind === 'credits') {
      // credits from the FREE track go through the local economy (key derived in the core per season/tier)
      const o = run((s) => grantPassCredits(s, ME, p.season, tier));
      if (!o.ok) { toast(o.message); return; }
    }
    metaStore.set((s) => ({ ...s, pass: r.state })); audio.sfx('select');
    toast(r.reward.kind === 'credits' ? `+${r.reward.amount} créditos na economia local (demo).` : `${r.reward.label}: registrado (arte pendente).`);
  };
  return (
    <div class="stack meta-root" style="gap:12px">
      <div class="panel panel--glass row row--wrap" data-testid="pass-head"><b class="grow">Temporada {p.season} · nível {reached}/{META_CONFIG.pass.tiers}</b><span class="small">{p.xp} XP de passe ({META_CONFIG.pass.xpPerTier} por nível) · vem do XP das partidas concluídas</span>
        <Btn size="sm" variant="secondary" onClick={() => { unlockPremium(p); toast('Trilha premium indisponível: pagamentos desativados.'); }}>Desbloquear premium</Btn></div>
      <div class="pass-row eyebrow"><span>Nível</span><span>Gratuita</span><span>Premium (só cosméticos)</span></div>
      {passTiers(p.season).map((t) => (['free', 'premium'] as const).map((k) => [k, t[k]] as const)).map((cells, i) => { const tier = i + 1; return (
        <div key={tier} class="pass-row">
          <span class="pass-tier">{tier}</span>
          {cells.map(([k, rw]) => { const key = `pass:s${p.season}:${k}:${tier}`; const claimed = p.claimed.includes(key); const locked = tier > reached || (k === 'premium' && !p.premium); return (
            <div key={k} class={`pass-cell ${locked ? 'is-locked' : ''} ${claimed ? 'is-claimed' : ''}`}>
              {rw ? <><span class="small">{rw.label}</span>{rw.kind !== 'credits' && <span class="tiny muted">arte pendente</span>}
                <Btn size="sm" variant={claimed ? 'ghost' : 'primary'} disabled={claimed || locked} onClick={() => claim(tier, k)}>{claimed ? 'Resgatado' : locked ? 'Bloqueado' : 'Resgatar'}</Btn></> : <span class="tiny muted">—</span>}
            </div>); })}
        </div>); })}
      <p class="tiny muted">Créditos da trilha gratuita entram pela economia local com a chave do resgate como chave de idempotência (demonstração; em produção seria uma fonte de servidor). A trilha premium contém só emblemas, versos e molduras — nunca relicários, créditos ou poder.</p>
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
