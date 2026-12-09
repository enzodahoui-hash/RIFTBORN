import { useEffect, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { useMyUnits } from '@/inventory/units';
import { useStore } from '@/state/store';
import { meStore } from '@/net/me';
import { econ, myBalance } from '@/econ-client/host';
import { relicArt } from '@/config/assetCatalog';

/** Starter chest odds — mirror of `starterChest` in src/economy/tables.ts (server decides; this is disclosure only). */
const ODDS = [
  { label: 'Comum', pct: '65%' }, { label: 'Incomum', pct: '30%' }, { label: 'Rara', pct: '5% (no máximo 1 por baú)' },
];
const RANK: Record<string, number> = { comum: 0, incomum: 1, raro: 2, epico: 3, lendario: 4, mitico: 5 };

/**
 * First screen of a new account: the STARTER CHEST. Its 8 cards were already drawn and saved by the server when the
 * account was created; opening here is only the reveal (nothing is decided on the client).
 */
export default function Welcome() {
  const units = useMyUnits();
  const me = useStore(meStore);
  const relics = Object.values(econ().relics).filter((r) => !r.opened);
  const done = !!me.progress?.tutorialDone;
  const seenKey = `rift.chestSeen.${me.account?.id ?? 'anon'}`;
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>(() => (localStorage.getItem(seenKey) ? 'open' : 'closed'));
  const [shown, setShown] = useState(phase === 'open' ? 99 : 0);
  const cards = [...units].sort((a, b) => (RANK[toCardView(a).rarity] ?? 0) - (RANK[toCardView(b).rarity] ?? 0)).slice(0, 8);

  useEffect(() => {
    if (phase !== 'opening') return;
    if (shown >= cards.length) { localStorage.setItem(seenKey, '1'); setPhase('open'); return; }
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 700 : 380);
    return () => clearTimeout(t);
  }, [phase, shown, cards.length]);

  const chest = relicArt('comum');
  return (
    <div class="screen">
      <PageHead eyebrow="Conta criada" title="Bem-vindo," em={me.account?.displayName ?? 'Líder'} sub="Seu baú inicial chegou. As cartas dele já foram sorteadas e guardadas pelo servidor: abrir só revela o que é seu." />
      <section class={`panel panel--glass stack chest is-${phase}`}>
        <h2 class="panel__title">Baú inicial · 8 cartas</h2>
        {phase === 'closed' ? (
          <div class="chest__closed">
            <button class="chest__btn" onClick={() => setPhase('opening')} aria-label="Abrir o baú inicial">
              {chest ? <img src={chest.src} alt="" /> : <span class="chest__ph" />}
              <span class="chest__glow" />
            </button>
            <Btn class="btn--cta" onClick={() => setPhase('opening')}>Abrir o baú</Btn>
          </div>
        ) : (
          <>
            <div class="chest__grid">
              {cards.map((u, i) => {
                const v = toCardView(u);
                return (
                  <div key={u.id} class={`chest__slot r-${v.rarity} ${i < shown ? 'is-in' : ''}`}>
                    {i < shown ? <Card view={v} variant="compact" /> : <span class="chest__back" />}
                    {i < shown && v.rarity !== 'comum' ? <span class="chest__tag">{v.rarity === 'raro' ? 'RARA!' : 'Incomum'}</span> : null}
                  </div>
                );
              })}
            </div>
            {phase === 'opening' ? <Btn variant="ghost" onClick={() => setShown(99)}>Mostrar todas</Btn> : (
              <div class="row row--wrap"><span class="chip">{units.length} personagens</span><span class="chip">{myBalance('credits')} créditos</span><span class="chip">{relics.length} relicário(s) fechado(s)</span></div>
            )}
          </>
        )}
        <details class="small muted"><summary>Probabilidades do baú</summary>
          <p>Cada uma das 8 cartas é sorteada assim (personagens diferentes, só do elenco lançado):</p>
          <ul>{ODDS.map((o) => <li key={o.label}>{o.label}: {o.pct}</li>)}</ul>
          <p>Cerca de 1 baú em 3 traz uma carta rara. Épicas, lendárias e míticas não saem deste baú. O baú é grátis e aparece uma vez por conta.</p>
        </details>
      </section>
      {phase === 'open' ? (
        <section class="panel panel--glass stack">
          <h2 class="panel__title">Próximos passos</h2>
          <ol class="small">
            <li>As 8 cartas já formam o seu deck inicial em <a href="#/decks">Decks</a>.</li>
            <li>Jogue uma partida contra o NPC no modo Fácil. Ao terminar a primeira você ganha o relicário do tutorial.</li>
            <li>Abra seus relicários em <a href="#/relics">Relicários</a> e coloque a carta nova no deck.</li>
          </ol>
          <p class="small muted">{done ? 'Tutorial concluído: relicário do tutorial já recebido.' : 'Tutorial ainda não concluído.'}</p>
          <div class="row"><Btn class="btn--cta" icon="battle" href="#/battle">Jogar a primeira partida</Btn><Btn variant="ghost" href="#/">Ir ao menu</Btn></div>
        </section>
      ) : null}
    </div>
  );
}
