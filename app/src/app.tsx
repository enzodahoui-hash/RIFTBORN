import { useEffect, useState } from 'preact/hooks';
import { ROUTES, SECTIONS, sectionOf, type RouteDef } from './routes';
import { sceneArt, resourceIcon } from './config/assetCatalog';
import { useMyUnits } from './inventory/units';
import { RASTER_ART } from './art/rasterArt';
import { CHAR_BY_ID } from './demo/characters';
import { RARITIES } from './config/universe';
import { Icon } from './art/icons';
import { Emblem } from './art/emblems';
import { useStore } from './state/store';
import { profileStore, settingsStore } from './state/stores';
import { Meter } from './ui/common';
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
/** Avatar = full art of the best owned character that has approved art (no new asset, no invented portrait). */
function useAvatar() {
  const units = useMyUnits();
  let best: { tier: number; src: string } | null = null;
  for (const u of units) { const a = RASTER_ART[u.characterId]?.full; const c = CHAR_BY_ID[u.characterId]; if (!a || !c) continue; const t = RARITIES[c.rarity].tier; if (!best || t > best.tier) best = { tier: t, src: a.src }; }
  return best?.src;
}
function CurIcon({ k }: { k: string }) { const a = resourceIcon(k); return a ? <img class="hud__curimg" src={a.src} alt="" aria-hidden="true" decoding="async" /> : <Icon name={k === 'credits' ? 'coin' : 'sparkle'} size={18} />; }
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

  if (isFound) return (<><Screen def={def} params={params} /><ToastLayer /></>);

  const cur = (k: string) => (def.key === k || (k === 'collection' && def.key === 'inspect') ? 'page' : undefined);
  const sec = sectionOf(def.key);
  const secCur = (key: string) => (sec?.key === key ? 'page' : undefined);
  const logo = sceneArt('logo');
  const avatar = useAvatar();
  const showTabs = !!sec && sec.tabs.length > 1 && def.key !== 'inspect';
  return (
    <div class="shell" data-route={def.key || 'home'} data-section={sec?.key ?? 'none'}>
      <header class="hud">
        <a class="hud__org" href="#/profile" aria-label="Seu perfil" onClick={() => audio.sfx('nav')}>
          <span class="hud__avatar">{avatar ? <img src={avatar} alt="" decoding="async" /> : <Emblem index={p.emblem} size={34} primary={p.primary} secondary="#0b0912" />}</span>
          <span class="who"><span class="hud__name">{me.account?.displayName ?? p.orgName}</span>
            <span class="hud__lvl"><span class="hud__lvtxt">Nv. {lv.level}</span><Meter v={lv.progress * 100} thin /><span class="sr-only">{lv.xpInLevel} de {lv.xpForNext} XP</span></span></span>
        </a>
        <a class="hud__logo" href="#/" aria-label={`${BRAND.name}: início`} title={BRAND.status}>{logo ? <img src={logo.src} alt={BRAND.name} decoding="async" /> : <span class="brand">{BRAND.name}</span>}</a>
        <span class="hud__spacer" />
        <div class="hud__currencies">
          <span class="hud__cur" title="Créditos (saldo do servidor)"><CurIcon k="credits" /><b class="num">{econBal('credits').toLocaleString('pt-BR')}</b><span class="sr-only"> créditos</span></span>
          <span class="hud__cur hud__cur--minor" title="Essência cosmética (saldo do servidor)"><CurIcon k="essence" /><b class="num">{econBal('essence').toLocaleString('pt-BR')}</b><span class="sr-only"> de essência</span></span>
        </div>
        <button class="iconbtn hud__btn" aria-label={settingsStore.get().muted ? 'Ativar som' : 'Silenciar'} onClick={() => settingsStore.set(s => ({ ...s, muted: !s.muted }))}><Icon name={settingsStore.get().muted ? 'mute' : 'sound'} /></button>
        <a class="iconbtn hud__btn" href="#/settings" aria-label="Ajustes" aria-current={cur('settings')}><Icon name="settings" /></a>
        <button class="iconbtn hud__btn" aria-label="Sair da conta" title="Sair" onClick={() => { if (confirm('Sair desta conta?')) void logout(); }}><Icon name="back" /></button>
      </header>
      <nav class="rail" aria-label="Navegação principal">
        {SECTIONS.map(s => <a key={s.key} href={`#/${s.tabs[0].key}`} aria-current={secCur(s.key)} onClick={() => audio.sfx('nav')}><Icon name={s.icon} size={24} /><span>{s.label}</span></a>)}
        {ROUTES.filter(r => r.dev).map(r => <a key={r.key} class="rail__dev" href={`#/${r.key}`} aria-current={cur(r.key)} onClick={() => audio.sfx('nav')} title="Ferramenta interna (somente desenvolvimento)"><Icon name={r.icon} size={18} /><span>{r.label}</span></a>)}
      </nav>
      <main class="main" id="main">
        {showTabs && <nav class="sectabs" aria-label={`Seções de ${sec!.label}`}>{sec!.tabs.map(t => <a key={t.key} href={`#/${t.key}`} aria-current={def.key === t.key ? 'page' : undefined} onClick={() => audio.sfx('nav')}>{t.label}</a>)}</nav>}
        <div class="main__body"><Screen def={def} params={params} /></div>
      </main>
      <nav class="tabbar" aria-label="Navegação">
        <a href="#/" aria-current={cur('')}><Icon name="home" size={22} />Início</a>
        <a href="#/collection" aria-current={cur('collection')}><Icon name="collection" size={22} />Coleção</a>
        <a href="#/battle" class="battle-btn" aria-current={cur('battle')}><span class="ring"><Icon name="battle" size={26} /></span>Jogar</a>
        <a href="#/decks" aria-current={cur('decks')}><Icon name="decks" size={22} />Decks</a>
        <button onClick={() => setMore(true)} aria-expanded={more}><Icon name="menu" size={22} />Mais</button>
      </nav>
      {more && (
        <div class="more-sheet" onClick={e => { if (e.target === e.currentTarget) setMore(false); }}>
          <div class="more-sheet__body">
            {SECTIONS.filter(sc => !['home', 'collection', 'decks'].includes(sc.key) || sc.tabs.length > 1).map(sc => (
              <div class="more-sec" key={sc.key}><h3><Icon name={sc.icon} size={18} />{sc.label}</h3>
                <div class="more-grid">{sc.tabs.filter(t => !TAB_MAIN.includes(t.key)).map(t => <a key={t.key} href={`#/${t.key}`} aria-current={cur(t.key)}>{t.label}</a>)}</div></div>))}
            <div class="more-sec"><h3><Icon name="settings" size={18} />Conta</h3><div class="more-grid"><a href="#/settings" aria-current={cur('settings')}>Ajustes</a><button onClick={() => { if (confirm('Sair desta conta?')) void logout(); }}>Sair</button>
              {ROUTES.filter(r => r.dev).map(r => <a key={r.key} href={`#/${r.key}`}>{r.label}</a>)}</div></div>
          </div>
        </div>
      )}
      <ToastLayer />
    </div>
  );
}
