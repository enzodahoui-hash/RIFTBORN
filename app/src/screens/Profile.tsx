import { useMemo } from 'preact/hooks';
import { DemoTag, Meter, PageHead, Btn } from '@/ui/common';
import { profileStore, libraryStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { Avatar, Emblem } from '@/art/emblems';
import { Icon } from '@/art/icons';
import { ACHIEVEMENTS } from '@/demo/world';
import { useMyUnits, ownedCharacters } from '@/inventory/units';
import { CHAR_BY_ID } from '@/demo/characters';
import { CHARACTERS } from '@/demo/characters';
import { RARITIES } from '@/config/universe';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { RESERVED_MODULES } from '@/routes';
import { meStore } from '@/net/me';
import { levelFromXp, unlocksAt, nextUnlock } from '@/meta/progression.ts';
import { myBalance } from '@/econ-client/host';

export default function Profile() {
  const p = useStore(profileStore); const lib = useStore(libraryStore);
  const me = useStore(meStore);
  const units = useMyUnits();
  const lv = levelFromXp(me.progress?.orgXp ?? 0);
  const nu = nextUnlock(lv.level);
  const battles = me.progress?.matches ?? 0; const wins = me.progress?.wins ?? 0;
  const top = useMemo(() => [...units].sort((a, b) => RARITIES[CHAR_BY_ID[b.characterId].rarity].tier - RARITIES[CHAR_BY_ID[a.characterId].rarity].tier).slice(0, 4).map(toCardView), [units]);
  const limited = units.filter(u => u.cosmetic.limited).length;
  return (
    <div class="screen profile">
      <PageHead eyebrow="Organização" title={me.account?.displayName ?? p.orgName} sub={`Conta @${me.account?.username ?? '—'} no servidor local. ${p.motto || ''}`} accent={p.primary} />
      <div class="profile__top panel panel--glass" style={`--c1:${p.primary};--c2:${p.secondary}`}>
        <div class="profile__emb"><Emblem index={p.emblem} size={110} primary={p.primary} secondary="#0b0912" /></div>
        <div class="stack grow"><div class="row"><Avatar index={p.avatar} size={56} /><div><span class="small muted">Líder</span><h2 class="display">{p.leaderName}</h2></div></div>
          <div data-testid="org-level"><div class="row"><b>Nível {lv.level}</b>{lv.prestige > 0 && <span class="tag">Prestígio {lv.prestige}</span>}<span class="grow" /><span class="num small">{lv.xpInLevel}/{lv.xpForNext} XP</span></div><Meter v={lv.progress * 100} />
            <p class="tiny muted">XP calculado pelo servidor nas partidas concluídas ({lv.totalXp} XP no total). Curva V5: 100 + 40(n−1) + 5(n−1)².</p></div>
          <div class="row"><Btn size="sm" variant="secondary" icon="flag" href="#/found">Emblema e cores</Btn></div></div>
      </div>
      <section class="panel panel--glass" style="margin:16px 0" data-testid="progression">
        <h2 class="panel__title">Progressão da organização</h2>
        <div class="meta-grid">
          <div><b>Recompensas de nível</b><p class="small">Pagas automaticamente pelo servidor ao subir de nível: 100 créditos por nível, relicário comum a cada 5 níveis e raro a cada 10 (o mais raro substitui).</p><p class="tiny muted">Cada nível só é pago uma vez (registro no servidor).</p></div>
          <div><b>Desbloqueios</b><ul class="checks">{unlocksAt(lv.level).map(u => <li key={u.id} class="done"><Icon name="unlock" size={14} /><span>{u.label} <small class="muted">(nível {u.level})</small></span></li>)}{nu && <li><Icon name="lock" size={14} /><span>{nu.label} <small class="muted">(nível {nu.level})</small></span></li>}</ul>
            <p class="tiny muted">Desbloqueios dão acesso a recursos, nunca poder direto. Os bloqueios por nível de região (V5) ainda não são aplicados nesta Alpha.</p></div>
          <div><b>Nível das unidades</b><p class="small">Cada partida dá XP às 4 unidades sorteadas na mão: níveis em 0/100/300/700/1500 XP, depois maestria a cada 500 XP. Cada nível acima do 1 dá +0,25% de ataque (máx. +1%).</p></div>
        </div>
      </section>
      <div class="pgrid">
        <section class="panel panel--glass"><h2 class="panel__title">Combate</h2><dl class="kv"><dt>Duelos</dt><dd class="num">{battles}</dd><dt>Vitórias</dt><dd class="num">{wins}</dd><dt>Aproveitamento</dt><dd class="num">{battles ? Math.round((wins / battles) * 100) : 0}%</dd></dl><p class="tiny muted">Partidas registradas no servidor. Ranking: {me.rating?.rank ?? 'Escória'} · {me.rating?.rp ?? 0} pontos.</p></section>
        <section class="panel panel--glass"><h2 class="panel__title">Patrimônio virtual</h2><dl class="kv"><dt>Unidades</dt><dd class="num">{units.length}</dd><dt>Personagens</dt><dd class="num">{ownedCharacters().size}/{CHARACTERS.filter(c => c.status === 'oficial').length}</dd><dt>Edições vinculadas</dt><dd class="num">{limited}</dd><dt>Créditos</dt><dd class="num">{myBalance('credits').toLocaleString('pt-BR')}</dd><dt>Favoritas</dt><dd class="num">{lib.favorites.length}</dd></dl><p class="tiny muted">Valor estimado em dinheiro: nenhum (sem cash-out).</p></section>
        <section class="panel panel--glass"><h2 class="panel__title">Conquistas</h2><ul class="checks">{ACHIEVEMENTS.map(a => <li key={a.id} class={a.done ? 'done' : ''}><Icon name={a.done ? 'trophy' : 'lock'} size={16} /><span><b>{a.name}</b><br /><small class="muted">{a.text}</small></span></li>)}</ul></section>
        <section class="panel panel--glass"><h2 class="panel__title">Reservado para expansões</h2><ul class="checks">{RESERVED_MODULES.map(m => <li key={m.key}><Icon name="lock" size={16} /><span><b>{m.label}</b><br /><small class="muted">{m.note}</small></span></li>)}</ul></section>
      </div>
      <h2 class="display" style="margin:24px 0 12px">Vitrine</h2>
      <div class="shelf">{top.map(v => <a key={v.key} class="shelf__item" href={`#/inspect/${v.key}`}><Card view={v} variant="compact" /></a>)}</div>
    </div>
  );
}
