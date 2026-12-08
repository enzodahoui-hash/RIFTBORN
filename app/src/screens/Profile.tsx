import { useMemo } from 'preact/hooks';
import { DemoTag, Meter, PageHead, Btn } from '@/ui/common';
import { profileStore, libraryStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { Avatar, Emblem } from '@/art/emblems';
import { Icon } from '@/art/icons';
import { ACHIEVEMENTS } from '@/demo/world';
import { DEMO_UNITS, isDiscovered, charOf } from '@/demo/units';
import { CHARACTERS } from '@/demo/characters';
import { RARITIES } from '@/config/universe';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { RESERVED_MODULES } from '@/routes';

export default function Profile() {
  const p = useStore(profileStore); const lib = useStore(libraryStore);
  const battles = DEMO_UNITS.reduce((s, u) => s + u.stats.battles, 0); const wins = DEMO_UNITS.reduce((s, u) => s + u.stats.wins, 0);
  const top = useMemo(() => [...DEMO_UNITS].sort((a, b) => RARITIES[charOf(b).rarity].tier - RARITIES[charOf(a).rarity].tier).slice(0, 4).map(toCardView), []);
  const limited = DEMO_UNITS.filter(u => u.cosmetic.limited).length;
  return (
    <div class="screen profile">
      <PageHead eyebrow="Organização" title={p.orgName} sub={p.motto || 'Sem lema definido.'} accent={p.primary}><DemoTag /></PageHead>
      <div class="profile__top panel panel--glass" style={`--c1:${p.primary};--c2:${p.secondary}`}>
        <div class="profile__emb"><Emblem index={p.emblem} size={110} primary={p.primary} secondary="#0b0912" /></div>
        <div class="stack grow"><div class="row"><Avatar index={p.avatar} size={56} /><div><span class="small muted">Líder</span><h2 class="display">{p.leaderName}</h2></div></div>
          <div><div class="row"><b>Nível {p.level}</b><span class="grow" /><span class="num small">{p.xp}/{p.xpNext} XP</span></div><Meter v={(p.xp / p.xpNext) * 100} /></div>
          <div class="row"><Btn size="sm" variant="secondary" icon="refresh" onClick={() => { if (confirm('Refazer a fundação? Isso apaga o perfil local.')) { profileStore.reset(); libraryStore.reset(); location.hash = '#/found'; } }}>Refazer fundação</Btn></div></div>
      </div>
      <div class="pgrid">
        <section class="panel panel--glass"><h2 class="panel__title">Combate</h2><dl class="kv"><dt>Duelos</dt><dd class="num">{battles}</dd><dt>Vitórias</dt><dd class="num">{wins}</dd><dt>Aproveitamento</dt><dd class="num">{battles ? Math.round((wins / battles) * 100) : 0}%</dd></dl><p class="tiny muted">Soma das cartas demo.</p></section>
        <section class="panel panel--glass"><h2 class="panel__title">Patrimônio virtual</h2><dl class="kv"><dt>Cartas</dt><dd class="num">{DEMO_UNITS.length}</dd><dt>Personagens</dt><dd class="num">{CHARACTERS.filter(c => isDiscovered(c.id)).length}/{CHARACTERS.length}</dd><dt>Edições limitadas</dt><dd class="num">{limited}</dd><dt>Moedas</dt><dd class="num">{p.coins.toLocaleString('pt-BR')}</dd><dt>Favoritas</dt><dd class="num">{lib.favorites.length}</dd></dl><p class="tiny muted">Valor estimado: não calculado (economia indefinida).</p></section>
        <section class="panel panel--glass"><h2 class="panel__title">Conquistas</h2><ul class="checks">{ACHIEVEMENTS.map(a => <li key={a.id} class={a.done ? 'done' : ''}><Icon name={a.done ? 'trophy' : 'lock'} size={16} /><span><b>{a.name}</b><br /><small class="muted">{a.text}</small></span></li>)}</ul></section>
        <section class="panel panel--glass"><h2 class="panel__title">Reservado para expansões</h2><ul class="checks">{RESERVED_MODULES.map(m => <li key={m.key}><Icon name="lock" size={16} /><span><b>{m.label}</b><br /><small class="muted">{m.note}</small></span></li>)}</ul></section>
      </div>
      <h2 class="display" style="margin:24px 0 12px">Vitrine</h2>
      <div class="shelf">{top.map(v => <a key={v.key} class="shelf__item" href={`#/inspect/${v.key}`}><Card view={v} variant="compact" /></a>)}</div>
    </div>
  );
}
