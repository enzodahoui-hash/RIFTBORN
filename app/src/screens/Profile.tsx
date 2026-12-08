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
import { rewardsStore } from '@/battle/present';
import { metaStore, claimLevelRewards } from '@/meta-client/store';
import { levelFromXp, pendingLevelRewards, unlocksAt, nextUnlock } from '@/meta/progression.ts';
import { toast } from '@/ui/toast';

export default function Profile() {
  const p = useStore(profileStore); const lib = useStore(libraryStore);
  const led = useStore(rewardsStore); const meta = useStore(metaStore);
  const lv = levelFromXp(led.orgXp);
  const pend = pendingLevelRewards(lv.level, meta.levelClaims);
  const nu = nextUnlock(lv.level);
  const claim = () => { const r = claimLevelRewards(); toast(r.levels ? `${r.levels} nível(is) resgatado(s): +${r.credits} créditos, ${r.relics} relicário(s) na economia local.` : r.errors[0] ?? 'Nada a resgatar.'); };
  const battles = DEMO_UNITS.reduce((s, u) => s + u.stats.battles, 0); const wins = DEMO_UNITS.reduce((s, u) => s + u.stats.wins, 0);
  const top = useMemo(() => [...DEMO_UNITS].sort((a, b) => RARITIES[charOf(b).rarity].tier - RARITIES[charOf(a).rarity].tier).slice(0, 4).map(toCardView), []);
  const limited = DEMO_UNITS.filter(u => u.cosmetic.limited).length;
  return (
    <div class="screen profile">
      <PageHead eyebrow="Organização" title={p.orgName} sub={p.motto || 'Sem lema definido.'} accent={p.primary}><DemoTag /></PageHead>
      <div class="profile__top panel panel--glass" style={`--c1:${p.primary};--c2:${p.secondary}`}>
        <div class="profile__emb"><Emblem index={p.emblem} size={110} primary={p.primary} secondary="#0b0912" /></div>
        <div class="stack grow"><div class="row"><Avatar index={p.avatar} size={56} /><div><span class="small muted">Líder</span><h2 class="display">{p.leaderName}</h2></div></div>
          <div data-testid="org-level"><div class="row"><b>Nível {lv.level}</b>{lv.prestige > 0 && <span class="tag">Prestígio {lv.prestige}</span>}<span class="grow" /><span class="num small">{lv.xpInLevel}/{lv.xpForNext} XP</span></div><Meter v={lv.progress * 100} />
            <p class="tiny muted">XP real das partidas locais concluídas ({lv.totalXp} XP no total). Níveis ilimitados; curva experimental (meta-0.1.0-exp).</p></div>
          <div class="row"><Btn size="sm" variant="secondary" icon="refresh" onClick={() => { if (confirm('Refazer a fundação? Isso apaga o perfil local.')) { profileStore.reset(); libraryStore.reset(); location.hash = '#/found'; } }}>Refazer fundação</Btn></div></div>
      </div>
      <section class="panel panel--glass" style="margin:16px 0" data-testid="progression">
        <h2 class="panel__title">Progressão da organização</h2>
        <div class="meta-grid">
          <div><b>Recompensas de nível</b><p class="small">{pend.length ? `${pend.length} nível(is) a resgatar: ${pend.reduce((a, r) => a + r.credits, 0)} créditos e ${pend.reduce((a, r) => a + r.relics.length, 0)} relicário(s).` : 'Tudo resgatado.'}</p>
            <Btn size="sm" disabled={!pend.length} onClick={claim}>Resgatar</Btn><p class="tiny muted">Creditado pela economia local com chave idempotente por nível: repetir não duplica.</p></div>
          <div><b>Desbloqueios</b><ul class="checks">{unlocksAt(lv.level).map(u => <li key={u.id} class="done"><Icon name="unlock" size={14} /><span>{u.label} <small class="muted">(nível {u.level})</small></span></li>)}{nu && <li><Icon name="lock" size={14} /><span>{nu.label} <small class="muted">(nível {nu.level})</small></span></li>}</ul>
            <p class="tiny muted">Desbloqueios dão acesso a recursos, nunca poder direto. Nesta demo os recursos já ficam acessíveis para teste.</p></div>
          <div><b>Maestria e nível competitivo de unidades</b><p class="small muted">Fórmulas de XP/maestria de personagens ainda não definidas — aguardam aprovação (CLAUDE.md). Nada é calculado aqui.</p></div>
        </div>
      </section>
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
