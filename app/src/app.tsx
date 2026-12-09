import { useEffect, useState } from 'preact/hooks';
import { ROUTES, type RouteDef } from './routes';
import { Icon } from './art/icons';
import { Emblem } from './art/emblems';
import { useStore } from './state/store';
import { profileStore, settingsStore } from './state/stores';
import { Currency, Meter } from './ui/common';
import { ToastLayer } from './ui/toast';
import { audio } from './audio/engine';
import { myBalance as econBal, refresh, clearReplica, econLoaded } from './econ-client/host';
import { useEcon } from './econ-client/useEcon';
import { BRAND } from './config/brand';
import { sessionStore, logout } from './net/api';
import { loadDecks, resetDecksCache } from './net/decks';
import { meStore, loadMe } from './net/me';
import Login from './screens/Login';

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
/** Load everything the account owns from the server (replica, decks, progress). */
async function bootstrap() { await refresh(); await Promise.all([loadDecks(), loadMe()]); }

export function App() {
  const session = useStore(sessionStore);
  const [ready, setReady] = useState(false);
  const [bootErr, setBootErr] = useState<string | null>(null);
  useEffect(() => {
    if (!session.token) { setReady(false); clearReplica(); resetDecksCache(); return; }
    let on = true; setBootErr(null);
    bootstrap().then(() => on && setReady(true)).catch((e) => on && setBootErr(String(e?.message ?? e)));
    // keep the replica fresh (market changes made by other players, auctions settling)
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh().catch(() => {}); }, 15000);
    return () => { on = false; clearInterval(t); };
  }, [session.token]);
  if (!session.token) return <><Login onDone={(isNew) => { if (isNew) location.hash = '#/welcome'; }} /><ToastLayer /></>;
  if (bootErr) return <div class="screen" style="display:grid;place-items:center;min-height:100vh"><div class="panel stack"><b>Não foi possível falar com o servidor.</b><p class="small muted">{bootErr}</p><button class="btn" onClick={() => location.reload()}>Tentar de novo</button><button class="btn btn--ghost" onClick={() => logout()}>Sair</button></div></div>;
  if (!ready || !econLoaded()) return <div class="screen" style="display:grid;place-items:center;min-height:100vh"><div class="spinner" role="status" aria-label="Carregando sua conta" /></div>;
  return <Shell />;
}

function Shell() {
  const { key, params } = useRoute();
  const p = useStore(profileStore);
  const me = useStore(meStore);
  const lv = me.progress?.level ?? { level: 1, xpInLevel: 0, xpForNext: 100, progress: 0 };
  useEcon();
  const [more, setMore] = useState(false);
  const def = ROUTES.find(r => r.key === key) ?? ROUTES[0];
  const isFound = def.key === 'found';
  useEffect(() => { loadMe().catch(() => {}); }, [def.key]);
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
          <span class="who"><span class="hud__name">{me.account?.displayName ?? p.orgName}</span></span>
        </a>
        <div class="hud__lvl"><div class="row"><span>NÍVEL {lv.level}</span><span>{lv.xpInLevel}/{lv.xpForNext}</span></div><Meter v={lv.progress * 100} thin /></div>
        <span class="hud__spacer" />
        <div class="hud__currencies"><Currency icon="coin" value={econBal('credits')} label="Créditos (saldo do servidor)" /><Currency icon="sparkle" value={econBal('essence')} label="Essência cosmética (saldo do servidor)" minor /></div>
        <button class="iconbtn" aria-label="Sair da conta" title="Sair" onClick={() => { if (confirm('Sair desta conta?')) void logout(); }}><Icon name="back" /></button>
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
