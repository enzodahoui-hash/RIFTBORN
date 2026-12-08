import { useEffect, useState } from 'preact/hooks';
import { ROUTES, type RouteDef } from './routes';
import { Icon } from './art/icons';
import { Emblem } from './art/emblems';
import { useStore } from './state/store';
import { profileStore, settingsStore } from './state/stores';
import { Currency, Meter } from './ui/common';
import { ToastLayer } from './ui/toast';
import { audio } from './audio/engine';
import { myBalance as econBal } from './econ-client/host';
import { useEcon } from './econ-client/useEcon';
import { BRAND } from './config/brand';
import { rewardsStore } from './battle/present';
import { levelFromXp } from './meta/progression.ts';

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
  const [key = '', ...params] = raw.split('/');
  return { key, params };
}
function useRoute() {
  const [r, setR] = useState(parseHash());
  useEffect(() => { const f = () => setR(parseHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

function Screen({ def, params }: { def: RouteDef; params: string[] }) {
  const [Comp, setComp] = useState<null | ((p: { params: string[] }) => preact.JSX.Element)>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { let on = true; setComp(null); setErr(null); def.load().then(m => on && setComp(() => m.default)).catch(e => on && setErr(String(e))); return () => { on = false; }; }, [def.key]);
  if (err) return <div class="screen"><div class="empty"><Icon name="info" size={32} /><p>Não foi possível carregar esta tela.</p><small>{err}</small></div></div>;
  if (!Comp) return <div class="screen" style="display:grid;place-items:center"><div class="spinner" role="status" aria-label="Carregando" /></div>;
  return <Comp params={params} />;
}

const TAB_MAIN = ['', 'collection', 'battle', 'decks'];
export function App() {
  const { key, params } = useRoute();
  const p = useStore(profileStore);
  const lv = levelFromXp(useStore(rewardsStore).orgXp);
  useEcon();
  const [more, setMore] = useState(false);
  const def = ROUTES.find(r => r.key === key) ?? ROUTES[0];
  const isFound = def.key === 'found';

  useEffect(() => { if (!p.founded && def.key !== 'found' && def.key !== 'lab') location.hash = '#/found'; }, [p.founded, def.key]);
  useEffect(() => { setMore(false); audio.music(def.key === 'battle' ? 'combat' : isFound ? null : 'menu'); }, [def.key]);
  useEffect(() => { document.title = `${def.label} — ${BRAND.name} (protótipo)`; }, [def.key]);
  useEffect(() => { const u = () => audio.unlock(); addEventListener('pointerdown', u, { once: true }); return () => removeEventListener('pointerdown', u); }, []);

  const nav = ROUTES.filter(r => r.nav);
  const mobileMore = nav.filter(r => !TAB_MAIN.includes(r.key));
  if (isFound) return (<><Screen def={def} params={params} /><ToastLayer /></>);

  const cur = (k: string) => (def.key === k || (k === 'collection' && def.key === 'inspect') ? 'page' : undefined);
  return (
    <div class="shell" data-route={def.key || 'home'}>
      <header class="hud">
        <span class="brand" title={BRAND.status}>{BRAND.name}</span>
        <a class="hud__org" href="#/profile" aria-label="Perfil da organização" onClick={() => audio.sfx('nav')}>
          <span class="hud__emblem" style={`background:linear-gradient(135deg, ${p.primary}33, ${p.secondary}55)`}><Emblem index={p.emblem} size={30} primary={p.primary} secondary="#0b0912" /></span>
          <span class="who"><span class="hud__name">{p.orgName}</span></span>
        </a>
        <div class="hud__lvl"><div class="row"><span>NÍVEL {lv.level}</span><span>{lv.xpInLevel}/{lv.xpForNext}</span></div><Meter v={lv.progress * 100} thin /></div>
        <span class="hud__spacer" />
        <div class="hud__currencies"><Currency icon="coin" value={econBal('credits')} label="Créditos — moeda gratuita (economia local de demonstração)" /><Currency icon="sparkle" value={econBal('essence')} label="Essência cosmética (economia local de demonstração)" minor /><Currency icon="gem" value={p.gems} label="Moeda premium (simulada: sem pagamentos; apenas cosméticos)" minor /></div>
        <button class="iconbtn" aria-label={settingsStore.get().muted ? 'Ativar som' : 'Silenciar'} onClick={() => settingsStore.set(s => ({ ...s, muted: !s.muted }))}><Icon name={settingsStore.get().muted ? 'mute' : 'sound'} /></button>
      </header>
      <nav class="rail" aria-label="Navegação principal">
        {nav.map(r => <a key={r.key} href={`#/${r.key}`} aria-current={cur(r.key)} class={r.key === 'battle' ? 'is-battle' : ''} onClick={() => audio.sfx('nav')}><Icon name={r.icon} size={22} />{r.label}</a>)}
        {ROUTES.filter(r => r.dev).map(r => <a key={r.key} href={`#/${r.key}`} aria-current={cur(r.key)} onClick={() => audio.sfx('nav')} title="Ferramenta interna (somente desenvolvimento)"><Icon name={r.icon} size={22} />{r.label}</a>)}
      </nav>
      <main class="main" id="main"><Screen def={def} params={params} /></main>
      <nav class="tabbar" aria-label="Navegação">
        <a href="#/" aria-current={cur('')}><Icon name="home" size={22} />Início</a>
        <a href="#/collection" aria-current={cur('collection')}><Icon name="collection" size={22} />Coleção</a>
        <a href="#/battle" class="battle-btn" aria-current={cur('battle')}><span class="ring"><Icon name="battle" size={26} /></span>Batalhar</a>
        <a href="#/decks" aria-current={cur('decks')}><Icon name="decks" size={22} />Decks</a>
        <button onClick={() => setMore(true)} aria-expanded={more}><Icon name="menu" size={22} />Mais</button>
      </nav>
      {more && (
        <div class="more-sheet" onClick={e => { if (e.target === e.currentTarget) setMore(false); }}>
          <div class="more-sheet__body">
            <div class="more-grid">{mobileMore.map(r => <a key={r.key} href={`#/${r.key}`} aria-current={cur(r.key)}><Icon name={r.icon} size={26} />{r.label}</a>)}
              {ROUTES.filter(r => r.dev).map(r => <a key={r.key} href={`#/${r.key}`}><Icon name={r.icon} size={26} />{r.label}</a>)}</div>
          </div>
        </div>
      )}
      <ToastLayer />
    </div>
  );
}
