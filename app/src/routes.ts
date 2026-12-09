export interface RouteDef { key: string; label: string; icon: string; load: () => Promise<{ default: (p: { params: string[] }) => preact.JSX.Element }>; nav?: boolean; theme?: string; dev?: boolean }
const LAB = import.meta.env.DEV || import.meta.env.VITE_ENABLE_LAB === 'true';

export const ROUTES: RouteDef[] = [
  { key: '', label: 'Início', icon: 'home', nav: true, load: () => import('./screens/Home') },
  { key: 'battle', label: 'Batalhar', icon: 'battle', nav: true, load: () => import('./screens/Arena') },
  { key: 'collection', label: 'Coleção', icon: 'collection', nav: true, load: () => import('./screens/Collection') },
  { key: 'roster', label: 'Elenco', icon: 'gallery', nav: true, load: () => import('./screens/Roster') },
  { key: 'inspect', label: 'Inspeção', icon: 'zoom', load: () => import('./screens/Inspect') },
  { key: 'decks', label: 'Decks', icon: 'decks', nav: true, load: () => import('./screens/Decks') },
  { key: 'relics', label: 'Relicários', icon: 'relic', nav: true, load: () => import('./screens/Relics') },
  { key: 'workshop', label: 'Oficina', icon: 'forge', nav: true, load: () => import('./screens/Workshop') },
  { key: 'gallery', label: 'Galeria', icon: 'gallery', nav: true, load: () => import('./screens/Gallery') },
  { key: 'market', label: 'Mercado', icon: 'market', nav: true, load: () => import('./screens/Market') },
  { key: 'recruit', label: 'Expedições (demo)', icon: 'recruit', load: () => import('./screens/Recruit') },
  { key: 'campaign', label: 'Campanha', icon: 'campaign', nav: true, load: () => import('./screens/Campaign') },
  { key: 'missions', label: 'Missões', icon: 'missions', nav: true, load: () => import('./screens/Missions') },
  { key: 'ranking', label: 'Ranking', icon: 'ranking', nav: true, load: () => import('./screens/Ranking') },
  { key: 'pass', label: 'Passe', icon: 'tag', nav: true, load: () => import('./screens/Pass') },
  { key: 'clans', label: 'Clãs', icon: 'flag', nav: true, load: () => import('./screens/Clans') },
  { key: 'map', label: 'Mapa', icon: 'map', nav: true, load: () => import('./screens/Map') },
  { key: 'story', label: 'História', icon: 'story', nav: true, load: () => import('./screens/Story') },
  { key: 'profile', label: 'Perfil', icon: 'profile', nav: true, load: () => import('./screens/Profile') },
  { key: 'settings', label: 'Ajustes', icon: 'settings', nav: true, load: () => import('./screens/Settings') },
  { key: 'found', label: 'Fundação', icon: 'flag', load: () => import('./screens/Found') },
  { key: 'welcome', label: 'Boas-vindas', icon: 'flag', load: () => import('./screens/Welcome') },
  ...(LAB ? [{ key: 'lab', label: 'Card Lab', icon: 'flask', dev: true, load: () => import('./lab/CardLab') },
    { key: 'econlab', label: 'Econ Lab', icon: 'flask', dev: true, load: () => import('./lab/EconLab') },
    { key: 'assets', label: 'Assets', icon: 'flask', dev: true, load: () => import('./lab/AssetAudit') }] : []),
];
export const LAB_ENABLED = LAB;

/**
 * RESERVED modules (architecture only, not implemented): they get a route key, nav slot and
 * feature flag later without touching the shell. See docs/game-design/architecture/frontend.md
 */
export const RESERVED_MODULES = [
  { key: 'alliances', label: 'Alianças', note: 'Pactos entre organizações.' },
  { key: 'territories', label: 'Territórios', note: 'Disputa e controle de regiões do mapa.' },
  { key: 'equipment', label: 'Equipamentos', note: 'Itens equipáveis em personagens.' },
];
