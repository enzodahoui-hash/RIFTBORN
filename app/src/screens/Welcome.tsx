import { Btn, PageHead } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { useMyUnits } from '@/inventory/units';
import { useStore } from '@/state/store';
import { meStore } from '@/net/me';
import { econ, myBalance } from '@/econ-client/host';

/** First screen of a new account: the starter pack that the SERVER granted, then the tutorial path. */
export default function Welcome() {
  const units = useMyUnits();
  const me = useStore(meStore);
  const relics = Object.values(econ().relics).filter((r) => !r.opened);
  const done = !!me.progress?.tutorialDone;
  return (
    <div class="screen">
      <PageHead eyebrow="Conta criada no servidor local" title="Bem-vindo," em={me.account?.displayName ?? 'Líder'} sub="Este é o seu pacote inicial, registrado no servidor. Tudo o que aparece aqui é seu de verdade nesta Alpha local (sem valor em dinheiro)." />
      <section class="panel panel--glass stack">
        <h2 class="panel__title">Pacote inicial</h2>
        <div class="row row--wrap"><span class="chip">{units.length} personagens</span><span class="chip">{myBalance('credits')} créditos</span><span class="chip">{relics.length} relicário(s) fechado(s)</span></div>
        <div class="grid-cards" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">{units.slice(0, 10).map((u) => <Card key={u.id} view={toCardView(u)} variant="compact" />)}</div>
      </section>
      <section class="panel panel--glass stack">
        <h2 class="panel__title">Tutorial</h2>
        <ol class="small">
          <li>Confira o deck inicial em <a href="#/decks">Decks</a> (8 personagens distintos, até 25★).</li>
          <li>Jogue uma partida contra o NPC no modo Fácil em <a href="#/battle">Batalhar</a>. Ao terminar a primeira partida você recebe o relicário do tutorial.</li>
          <li>Abra seus relicários em <a href="#/relics">Relicários</a> e coloque a unidade nova no deck.</li>
        </ol>
        <p class="small muted">{done ? 'Tutorial concluído: relicário do tutorial já recebido.' : 'Tutorial ainda não concluído.'}</p>
        <div class="row"><Btn class="btn--cta" icon="battle" href="#/battle">Jogar a primeira partida</Btn><Btn variant="ghost" href="#/">Ir ao menu</Btn></div>
      </section>
    </div>
  );
}
