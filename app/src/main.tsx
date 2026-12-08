import { render } from 'preact';
import '@fontsource-variable/big-shoulders-display';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/card.css';
import './styles/screens.css';
import './styles/battle.css';
import './styles/economy.css';
import './styles/riftborn.css';
import './styles/meta.css';
import { App } from './app';
import { applyRootSettings } from './state/fx';

applyRootSettings();
render(<App />, document.getElementById('app')!);
