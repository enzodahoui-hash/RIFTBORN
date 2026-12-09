import './net/migrate-run';   // must stay first: archives pre-V5 local saves before stores load
import { render } from 'preact';
import '@fontsource-variable/big-shoulders-display';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/800.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/card.css';
import './styles/screens.css';
import './styles/battle.css';
import './styles/economy.css';
import './styles/riftborn.css';
import './styles/menu-v3.css';
import './styles/map-v3.css';
import './styles/meta.css';
import './styles/rift-theme.css';
import './styles/rift-collection.css';
import { App } from './app';
import { applyRootSettings } from './state/fx';

applyRootSettings();
render(<App />, document.getElementById('app')!);

// Installable web app (PWA). Production only: in dev the Vite server must stay uncached.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => undefined); });
}
