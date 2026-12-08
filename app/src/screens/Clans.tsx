import { useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { useStore } from '@/state/store';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { META_CONFIG } from '@/meta/config.ts';
import { createClan, join, leave, kick, invite, upsertRole, assignRole, postChat, hideChat, clanLevel, searchClans, can, territoryAction, PERMISSIONS, type Clan, type ClanError, type Permission, type Res } from '@/meta/clans.ts';
import { metaStore } from '@/meta-client/store';
import { profileStore } from '@/state/stores';
import { LocalTag, OffTag } from '@/meta-client/ui';

const ERR: Record<ClanError, string> = {
  BAD_NAME: `Nome: ${META_CONFIG.clans.nameMin}–${META_CONFIG.clans.nameMax} letras/números.`, BAD_TAG: `Sigla: ${META_CONFIG.clans.tagMin}–${META_CONFIG.clans.tagMax} letras maiúsculas/números.`, FULL: `Clã cheio (${META_CONFIG.clans.maxMembers}).`,
  ALREADY_MEMBER: 'Já é membro.', NOT_MEMBER: 'Não é membro.', NOT_INVITED: 'Precisa de convite.', BANNED: 'Banido deste clã.', FORBIDDEN: 'Sem permissão.', OUTRANKED: 'Cargo igual ou superior ao seu.',
  LEADER_MUST_TRANSFER: 'Transfira a liderança antes de sair.', NO_ROLE: 'Cargo inexistente.', ROLE_IN_USE: 'Cargo em uso.', BAD_TEXT: 'Mensagem vazia, longa demais ou com link.', FEATURE_DISABLED: 'Recurso desativado nesta etapa.', NOT_FOUND: 'Não encontrado.',
};
const PERM_LABEL: Record<Permission, string> = { invite: 'Convidar', kick: 'Remover', editRoles: 'Editar cargos', assignRoles: 'Atribuir cargos', moderateChat: 'Moderar chat', editInfo: 'Editar perfil', disband: 'Dissolver' };
/** Simulated members so the role/permission rules can be exercised locally. Labelled as simulated. */
const SIM = ['Vigia (simulado)', 'Âmbar (simulado)', 'Sopro (simulado)'];

export default function Clans() {
  const m = useStore(metaStore); const prof = useStore(profileStore);
  const mine = m.clans.find((c) => c.id === m.myClanId) ?? null;
  const apply = (r: Res, ok?: string) => {
    if (!r.ok) { toast(ERR[r.error]); return false; }
    metaStore.set((s) => ({ ...s, clans: s.clans.some((c) => c.id === r.clan.id) ? s.clans.map((c) => (c.id === r.clan.id ? r.clan : c)) : [...s.clans, r.clan] }));
    if (ok) toast(ok); audio.sfx('select'); return true;
  };
  return (
    <div class="screen">
      <PageHead eyebrow="Social" title="Clãs" sub={`Até ${META_CONFIG.clans.maxMembers} membros, cargos personalizados, contribuição e chat moderado. Funciona localmente com membros simulados: não há servidor nem outros jogadores reais.`} accent="#6fc3ff"><LocalTag /></PageHead>
      {mine ? <MyClan c={mine} apply={apply} /> : <NoClan apply={apply} leader={prof.leaderName || 'Você'} />}
      <section class="panel panel--glass" style="margin-top:16px"><h2 class="panel__title">Reservado</h2>
        <div class="row row--wrap"><OffTag>Territórios</OffTag><OffTag>Guerras</OffTag><OffTag>Alianças</OffTag><OffTag>Diplomacia</OffTag><span class="grow" /><Btn size="sm" variant="ghost" onClick={() => { const r = territoryAction(mine ?? ({} as Clan)); if (!r.ok) toast(ERR[r.error]); }}>Testar território</Btn></div></section>
    </div>
  );
}

function NoClan({ apply, leader }: { apply: (r: Res, ok?: string) => boolean; leader: string }) {
  const m = useStore(metaStore);
  const [name, setName] = useState(''); const [tag, setTag] = useState(''); const [q, setQ] = useState('');
  const found = searchClans(m.clans, q);
  return (
    <div class="meta-grid">
      <section class="panel panel--glass" data-testid="clan-create"><h2 class="panel__title">Fundar clã</h2>
        <label class="stack small">Nome<input class="input" value={name} maxLength={META_CONFIG.clans.nameMax} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
        <label class="stack small" style="margin-top:8px">Sigla<input class="input" value={tag} maxLength={META_CONFIG.clans.tagMax} onInput={(e) => setTag((e.target as HTMLInputElement).value.toUpperCase())} /></label>
        <div style="margin-top:12px" /><Btn onClick={() => {
          const id = `clan-${Date.now().toString(36)}`;
          const r = createClan(id, name, tag, { id: 'me', name: leader }, Date.now());
          if (apply(r, 'Clã fundado (local).') && r.ok) metaStore.set((s) => ({ ...s, myClanId: id }));
        }}>Fundar</Btn></section>
      <section class="panel panel--glass"><h2 class="panel__title">Buscar</h2>
        <input class="input" placeholder="Nome ou sigla" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar clã" />
        {found.length ? <ul class="stack small" style="margin-top:8px">{found.map((c) => <li key={c.id} class="row"><b class="grow">[{c.tag}] {c.name}</b><span>{c.members.length}/{META_CONFIG.clans.maxMembers}</span>
          <Btn size="sm" variant="ghost" onClick={() => { const r = join(c, { id: 'me', name: leader }, Date.now()); if (apply(r, 'Você entrou.')) metaStore.set((s) => ({ ...s, myClanId: c.id })); }}>Entrar</Btn></li>)}</ul>
          : <p class="small muted" style="margin-top:8px">Nenhum clã local. Sem servidor, só aparecem clãs criados neste navegador.</p>}
      </section>
    </div>
  );
}

function MyClan({ c, apply }: { c: Clan; apply: (r: Res, ok?: string) => boolean }) {
  const [msg, setMsg] = useState(''); const [roleName, setRoleName] = useState(''); const [perms, setPerms] = useState<Permission[]>(['invite']);
  const roleOf = (id: string) => c.roles.find((r) => r.id === id)?.name ?? id;
  const addSim = () => { const next = SIM.find((n) => !c.members.some((m) => m.name === n)); if (!next) { toast('Todos os membros simulados já entraram.'); return; }
    const pid = `sim-${SIM.indexOf(next)}`; const inv = invite(c, 'me', pid); if (!inv.ok) { toast(ERR[inv.error]); return; } apply(join(inv.clan, { id: pid, name: next }, Date.now()), `${next} entrou.`); };
  return (
    <div class="stack meta-root" style="gap:16px">
      <section class="panel panel--glass row row--wrap" data-testid="my-clan"><div class="grow"><span class="eyebrow">[{c.tag}]</span><h2 class="display">{c.name}</h2><p class="small">Nível {clanLevel(c)} · {c.xp} XP de contribuição · {c.members.length}/{META_CONFIG.clans.maxMembers} membros</p><p class="tiny muted">Nível do clã é social/cosmético; nunca dá poder em combate.</p></div>
        <Btn size="sm" variant="ghost" onClick={() => { const r = leave(c, 'me'); if (!r.ok) { toast(ERR[r.error]); return; } metaStore.set((s) => ({ ...s, myClanId: null, clans: r.clan.members.length ? s.clans.map((x) => (x.id === c.id ? r.clan : x)) : s.clans.filter((x) => x.id !== c.id) })); toast('Você saiu do clã.'); }}>Sair</Btn></section>
      <div class="meta-grid">
        <section class="panel panel--glass"><h2 class="panel__title">Membros</h2>
          <table class="meta-table"><thead><tr><th>Nome</th><th>Cargo</th><th>Contrib.</th><th /></tr></thead><tbody>{c.members.map((m) => (
            <tr key={m.playerId} class={m.playerId === 'me' ? 'is-me' : ''}><td>{m.name}</td><td>
              {m.playerId !== 'me' && can(c, 'me', 'assignRoles') ? <select aria-label={`Cargo de ${m.name}`} value={m.roleId} onChange={(e) => apply(assignRole(c, 'me', m.playerId, (e.target as HTMLSelectElement).value))}>{c.roles.filter((r) => r.id !== 'leader').map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select> : roleOf(m.roleId)}</td>
              <td class="num">{m.contribution}</td><td>{m.playerId !== 'me' && can(c, 'me', 'kick') && <Btn size="sm" variant="ghost" onClick={() => apply(kick(c, 'me', m.playerId), `${m.name} removido.`)}>Remover</Btn>}</td></tr>))}</tbody></table>
          <div style="margin-top:8px" /><Btn size="sm" variant="secondary" onClick={addSim}>Convidar membro simulado</Btn></section>
        <section class="panel panel--glass" data-testid="clan-roles"><h2 class="panel__title">Cargos</h2>
          <ul class="small">{[...c.roles].sort((a, b) => a.rank - b.rank).map((r) => <li key={r.id}><b>{r.name}</b>: {r.perms.length ? r.perms.map((p) => PERM_LABEL[p]).join(', ') : 'sem permissões'}</li>)}</ul>
          {can(c, 'me', 'editRoles') && <div class="stack" style="gap:6px;margin-top:8px"><input class="input" placeholder="Novo cargo" value={roleName} onInput={(e) => setRoleName((e.target as HTMLInputElement).value)} aria-label="Nome do novo cargo" />
            <div class="row row--wrap">{PERMISSIONS.filter((p) => p !== 'disband').map((p) => <label key={p} class="tiny"><input type="checkbox" checked={perms.includes(p)} onChange={() => setPerms(perms.includes(p) ? perms.filter((x) => x !== p) : [...perms, p])} /> {PERM_LABEL[p]}</label>)}</div>
            <Btn size="sm" onClick={() => { if (apply(upsertRole(c, 'me', { id: `role-${roleName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name: roleName, rank: 5, perms }), 'Cargo salvo.')) setRoleName(''); }}>Salvar cargo</Btn></div>}</section>
        <section class="panel panel--glass"><h2 class="panel__title">Chat</h2>
          <div class="chat" aria-live="polite">{c.chat.length ? c.chat.map((x) => <p key={x.id} class={x.hidden ? 'is-hidden' : ''}><b>{c.members.find((m) => m.playerId === x.playerId)?.name ?? 'ex-membro'}:</b> {x.hidden ? 'mensagem ocultada pela moderação' : x.text}{!x.hidden && can(c, 'me', 'moderateChat') && <button class="tiny" style="margin-left:6px" onClick={() => apply(hideChat(c, 'me', x.id))}>ocultar</button>}</p>) : <p class="muted small">Sem mensagens.</p>}</div>
          <div class="row" style="margin-top:8px"><input class="input grow" maxLength={META_CONFIG.clans.chatMax} value={msg} onInput={(e) => setMsg((e.target as HTMLInputElement).value)} aria-label="Mensagem" /><Btn size="sm" onClick={() => { if (apply(postChat(c, 'me', msg, Date.now()))) setMsg(''); }}>Enviar</Btn></div>
          <p class="tiny muted">Máx. {META_CONFIG.clans.chatMax} caracteres; links bloqueados. Chat local: ninguém mais lê.</p></section>
      </div>
    </div>
  );
}
