import { useEffect, useState } from 'preact/hooks';
import { Btn, PageHead } from '@/ui/common';
import { useStore } from '@/state/store';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { PERMISSIONS, nameOk, tagOk, BLOCKED, type Permission } from '@/meta/clans.ts';
import { CLAN_V5 } from '@/meta/clanV5.ts';
import { OffTag } from '@/meta-client/ui';
import { clanStore, loadClan, searchClans, clanAct, type ClanListRow, type MyClan } from '@/net/clans';
import { rewardText } from '@/net/quests';

const PERM_LABEL: Record<Permission, string> = { invite: 'Convidar/aprovar', kick: 'Remover', editRoles: 'Editar cargos', assignRoles: 'Atribuir cargos', moderateChat: 'Moderar chat', editInfo: 'Editar perfil', disband: 'Dissolver' };
const DAY = 86_400_000;
async function run(op: string, args: Record<string, unknown> = {}, ok?: string) {
  const r = await clanAct(op, args);
  if (!r.ok) { toast(r.message); return null; }
  if (ok) toast(ok); audio.sfx('select'); return r.result ?? true;
}

export default function Clans() {
  const { v } = useStore(clanStore);
  const [err, setErr] = useState('');
  useEffect(() => { loadClan().catch((e) => setErr(e?.message ?? 'Servidor indisponível.')); }, []);
  return (
    <div class="screen">
      <PageHead eyebrow="Social" title="Clãs" sub={`Até 50 membros, cargos personalizados, missões semanais e chat moderado. Tudo é guardado e conferido no servidor.`} accent="#6fc3ff" />
      {err && <p class="panel panel--glass small" role="alert">{err}</p>}
      {!v ? <p class="muted small">Carregando…</p> : v.clan ? <MyClanView c={v.clan} /> : <NoClan invites={v.invites} />}
      <section class="panel panel--glass" style="margin-top:16px"><h2 class="panel__title">Reservado</h2>
        <div class="row row--wrap"><OffTag>Territórios</OffTag><OffTag>Guerras</OffTag><OffTag>Alianças</OffTag><span class="tiny muted">Desligados no lançamento.</span></div></section>
    </div>
  );
}

function NoClan({ invites }: { invites: { id: string; name: string; tag: string }[] }) {
  const [name, setName] = useState(''); const [tag, setTag] = useState(''); const [q, setQ] = useState('');
  const [found, setFound] = useState<ClanListRow[] | null>(null);
  const search = async () => { try { setFound(await searchClans(q)); } catch { toast('Servidor indisponível.'); } };
  useEffect(() => { void search(); }, []);
  return (
    <div class="meta-grid">
      <section class="panel panel--glass" data-testid="clan-create"><h2 class="panel__title">Fundar clã</h2>
        <label class="stack small">Nome<input class="input" value={name} maxLength={24} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
        <label class="stack small" style="margin-top:8px">Sigla<input class="input" value={tag} maxLength={5} onInput={(e) => setTag((e.target as HTMLInputElement).value.toUpperCase())} /></label>
        <div style="margin-top:12px" /><Btn onClick={() => { if (!nameOk(name)) toast('Nome: 3–24 letras, números, espaço ou hífen.'); else if (!tagOk(tag)) toast('Sigla: 2–5 letras maiúsculas ou números.'); else void run('create', { name, tag }, 'Clã fundado.'); }}>Fundar</Btn>
        <p class="tiny muted" style="margin-top:8px">Um clã por conta. Clãs novos começam fechados: abra nas configurações ou aprove pedidos.</p></section>
      <section class="panel panel--glass" data-testid="clan-search"><h2 class="panel__title">Buscar</h2>
        <div class="row"><input class="input grow" placeholder="Nome ou sigla" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') void search(); }} aria-label="Buscar clã" /><Btn size="sm" variant="secondary" onClick={() => void search()}>Buscar</Btn></div>
        {invites.length > 0 && <div style="margin-top:8px"><b class="small">Convites</b><ul class="stack small">{invites.map((c) => <li key={c.id} class="row"><span class="grow">[{c.tag}] {c.name}</span><Btn size="sm" onClick={() => void run('join', { clanId: c.id }, 'Você entrou.')}>Aceitar</Btn></li>)}</ul></div>}
        {found === null ? <p class="small muted">Buscando…</p> : found.length ? <ul class="stack small" style="margin-top:8px">{found.map((c) => <li key={c.id} class="row"><b class="grow">[{c.tag}] {c.name} <span class="tiny muted">nv {c.level} · {c.weeklyXp} XP na semana</span></b><span>{c.members}/50</span>
          {c.open ? <Btn size="sm" variant="ghost" onClick={() => void run('join', { clanId: c.id }, 'Você entrou.')}>Entrar</Btn> : <Btn size="sm" variant="ghost" onClick={() => void run('request', { clanId: c.id }, 'Pedido enviado.')}>Pedir</Btn>}</li>)}</ul>
          : <p class="small muted" style="margin-top:8px">Nenhum clã encontrado.</p>}
      </section>
    </div>
  );
}

function MyClanView({ c }: { c: MyClan }) {
  const [msg, setMsg] = useState(''); const [roleName, setRoleName] = useState(''); const [perms, setPerms] = useState<Permission[]>(['invite']);
  const [inviteName, setInviteName] = useState(''); const [desc, setDesc] = useState(c.description);
  const me = c.me; const can = (p: Permission) => me.perms.includes(p);
  const isLeader = me.roleId === 'leader';
  const roleOf = (id: string) => c.roles.find((r) => r.id === id)?.name ?? id;
  const send = async () => { const t = msg.trim(); if (!t) return; if (BLOCKED.test(t)) { toast('Links não são permitidos no chat.'); return; } if (await run('chat.post', { text: t })) setMsg(''); };
  const nameOf = (id: string) => c.members.find((m) => m.playerId === id)?.name ?? 'ex-membro';
  const leader = c.members.find((m) => m.roleId === 'leader');
  const leaderIdle = leader ? Math.floor((Date.now() - leader.lastActive) / DAY) : 0;
  return (
    <div class="stack meta-root" style="gap:16px">
      <section class="panel panel--glass row row--wrap" data-testid="my-clan"><div class="grow"><span class="eyebrow">[{c.tag}] · {c.open ? 'aberto' : 'fechado'}</span><h2 class="display">{c.name}</h2>
        <p class="small">Nível {c.level.level} · {c.xp} XP total · {c.week.xp} XP nesta semana · {c.members.length}/50 membros</p>
        {c.description && <p class="small">{c.description}</p>}
        <p class="tiny muted">O nível do clã é social; nunca dá poder em combate.</p></div>
        <Btn size="sm" variant="ghost" onClick={() => void run('leave', {}, 'Você saiu do clã.')}>Sair</Btn></section>

      {c.pendingTransfer?.to === me.id && <section class="panel panel--glass row" data-testid="transfer-offer"><span class="grow small">{nameOf(c.pendingTransfer.from)} quer transferir a liderança para você.</span><Btn size="sm" onClick={() => void run('transfer.accept', {}, 'Agora você lidera o clã.')}>Aceitar liderança</Btn></section>}
      {me.roleId === 'officer' && leaderIdle >= CLAN_V5.inactiveLeaderDays && <section class="panel panel--glass row"><span class="grow small">O líder está inativo há {leaderIdle} dias. O oficial ativo mais antigo pode assumir.</span><Btn size="sm" onClick={() => void run('takeover', {}, 'Liderança assumida.')}>Assumir liderança</Btn></section>}

      <div class="meta-grid">
        <section class="panel panel--glass" data-testid="clan-missions"><h2 class="panel__title">Missões da semana <span class="tiny muted">{c.week.key}</span></h2>
          <ul class="stack small">{c.missions.map((m) => <li key={m.id} class="row" data-clan-mission={m.id}><span class="grow">{m.label}: <b>{m.progress}/{m.target}</b><br /><span class="tiny muted">{rewardText(m.reward)} por membro (provisório)</span></span>
            <Btn size="sm" disabled={m.claimed || m.progress < m.target || c.week.mine < CLAN_V5.minContributionForReward} onClick={() => void run('mission.claim', { id: m.id }, 'Recompensa recebida.')}>{m.claimed ? 'Resgatado' : 'Resgatar'}</Btn></li>)}</ul>
          <p class="tiny muted">Sua atividade nesta semana: {c.week.mine} (mínimo {CLAN_V5.minContributionForReward} para resgatar). Contam partidas liquidadas pelo servidor e missões resgatadas.</p></section>

        <section class="panel panel--glass"><h2 class="panel__title">Membros</h2>
          <table class="meta-table"><thead><tr><th>Nome</th><th>Cargo</th><th>Semana</th><th /></tr></thead><tbody>{c.members.map((m) => (
            <tr key={m.playerId} class={m.playerId === me.id ? 'is-me' : ''}><td>{m.name}{m.blocked && <span class="tiny muted"> (bloqueado)</span>}<br /><span class="tiny muted">ativo há {Math.floor((Date.now() - m.lastActive) / DAY)} d</span></td><td>
              {m.playerId !== me.id && can('assignRoles') && m.roleId !== 'leader' ? <select aria-label={`Cargo de ${m.name}`} value={m.roleId} onChange={(e) => void run('role.assign', { playerId: m.playerId, roleId: (e.target as HTMLSelectElement).value })}>{c.roles.filter((r) => r.id !== 'leader').map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select> : roleOf(m.roleId)}</td>
              <td class="num">{m.weekActivity}</td><td class="row row--wrap" style="gap:4px">{m.playerId !== me.id && <>
                {can('kick') && m.roleId !== 'leader' && <Btn size="sm" variant="ghost" onClick={() => { if (confirm(`Remover ${m.name} do clã?`)) void run('kick', { playerId: m.playerId }, `${m.name} removido.`); }}>Remover</Btn>}
                {isLeader && <Btn size="sm" variant="ghost" onClick={() => { if (confirm(`Propor a liderança para ${m.name}? Ela só muda quando ${m.name} aceitar.`)) void run('transfer.propose', { playerId: m.playerId }, 'Proposta enviada.'); }}>Passar liderança</Btn>}
                <Btn size="sm" variant="ghost" onClick={() => void run('block', { playerId: m.playerId, on: !m.blocked }, m.blocked ? 'Desbloqueado.' : 'Bloqueado: você não verá mais as mensagens.')}>{m.blocked ? 'Desbloquear' : 'Bloquear'}</Btn></>}</td></tr>))}</tbody></table>
          {can('invite') && <div class="row" style="margin-top:8px"><input class="input grow" placeholder="Usuário" value={inviteName} onInput={(e) => setInviteName((e.target as HTMLInputElement).value)} aria-label="Usuário para convidar" /><Btn size="sm" variant="secondary" onClick={async () => { if (await run('invite', { username: inviteName.trim() }, 'Convite enviado.')) setInviteName(''); }}>Convidar</Btn></div>}
          {can('invite') && c.requests.length > 0 && <div style="margin-top:8px" data-testid="clan-requests"><b class="small">Pedidos de entrada</b><ul class="stack small">{c.requests.map((r) => <li key={r.playerId} class="row"><span class="grow">{r.name}</span><Btn size="sm" onClick={() => void run('approve', { playerId: r.playerId }, `${r.name} entrou.`)}>Aprovar</Btn><Btn size="sm" variant="ghost" onClick={() => void run('reject', { playerId: r.playerId })}>Recusar</Btn></li>)}</ul></div>}
        </section>

        <section class="panel panel--glass" data-testid="clan-roles"><h2 class="panel__title">Cargos</h2>
          <ul class="small">{[...c.roles].sort((a, b) => a.rank - b.rank).map((r) => <li key={r.id}><b>{r.name}</b>: {r.perms.length ? r.perms.map((p) => PERM_LABEL[p]).join(', ') : 'sem permissões'}
            {can('editRoles') && !['leader', 'officer', 'member'].includes(r.id) && <button class="tiny" style="margin-left:6px" onClick={() => void run('role.delete', { roleId: r.id })}>excluir</button>}</li>)}</ul>
          {can('editRoles') && <div class="stack" style="gap:6px;margin-top:8px"><input class="input" placeholder="Novo cargo" value={roleName} maxLength={24} onInput={(e) => setRoleName((e.target as HTMLInputElement).value)} aria-label="Nome do novo cargo" />
            <div class="row row--wrap">{PERMISSIONS.filter((p) => p !== 'disband').map((p) => <label key={p} class="tiny"><input type="checkbox" checked={perms.includes(p)} onChange={() => setPerms(perms.includes(p) ? perms.filter((x) => x !== p) : [...perms, p])} /> {PERM_LABEL[p]}</label>)}</div>
            <Btn size="sm" onClick={async () => { if (await run('role.upsert', { role: { name: roleName, rank: 5, perms } }, 'Cargo salvo.')) setRoleName(''); }}>Salvar cargo</Btn></div>}
          {can('editInfo') && <div class="stack" style="gap:6px;margin-top:12px"><b class="small">Perfil do clã</b>
            <textarea class="input" rows={2} maxLength={280} value={desc} onInput={(e) => setDesc((e.target as HTMLTextAreaElement).value)} aria-label="Descrição do clã" />
            <div class="row"><Btn size="sm" variant="secondary" onClick={() => void run('settings', { description: desc }, 'Perfil salvo.')}>Salvar descrição</Btn>
              <Btn size="sm" variant="ghost" onClick={() => void run('settings', { open: !c.open }, c.open ? 'Clã fechado: só por pedido ou convite.' : 'Clã aberto.')}>{c.open ? 'Fechar clã' : 'Abrir clã'}</Btn></div></div>}
        </section>

        <section class="panel panel--glass"><h2 class="panel__title">Chat</h2>
          <div class="chat" aria-live="polite">{c.chat.length ? c.chat.map((x) => <p key={x.id} class={x.hidden ? 'is-hidden' : ''}><b>{nameOf(x.playerId)}:</b> {x.hidden ? 'mensagem ocultada pela moderação' : x.text}
            {!x.hidden && can('moderateChat') && <button class="tiny" style="margin-left:6px" onClick={() => void run('chat.hide', { msgId: x.id })}>ocultar</button>}
            {!x.hidden && x.playerId !== me.id && <button class="tiny" style="margin-left:6px" onClick={() => void run('chat.report', { msgId: x.id, reason: 'denúncia' }, 'Denúncia registrada.')}>denunciar</button>}</p>) : <p class="muted small">Sem mensagens.</p>}</div>
          <div class="row" style="margin-top:8px"><input class="input grow" maxLength={280} value={msg} onInput={(e) => setMsg((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') void send(); }} aria-label="Mensagem" /><Btn size="sm" onClick={() => void send()}>Enviar</Btn></div>
          <p class="tiny muted">Máx. 280 caracteres e {CLAN_V5.chatPerMinute} mensagens por minuto; links bloqueados.</p>
          {can('moderateChat') && c.reports.length > 0 && <p class="tiny">Denúncias pendentes: {c.reports.length}</p>}</section>

        <section class="panel panel--glass"><h2 class="panel__title">Registro</h2><ul class="tiny">{c.log.slice().reverse().map((l, i) => <li key={i}>{l}</li>)}</ul></section>
      </div>
    </div>
  );
}
