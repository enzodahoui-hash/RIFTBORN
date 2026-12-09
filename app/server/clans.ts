/**
 * V5 §6 clans on the server. Single writer of `clans` / `clan_members` (one clan per account, enforced by PRIMARY KEY).
 * Every operation: authenticated actor, permission check in the pure core, optimistic version, audit log on sensitive
 * actions (kick, ban, roles, leadership). Clan mission rewards go through the economy faucet with a derived key.
 */
import { randomUUID } from 'node:crypto';
import { type Db, tx, auditLog } from './db.ts';
import { ctx, type World } from './econ.ts';
import { getDoc, putDoc } from './players.ts';
import { grantQuestReward } from '../src/economy/inventory.ts';
import * as C from '../src/meta/clans.ts';
import * as V from '../src/meta/clanV5.ts';

export class ClanError extends Error { code: string; constructor(code: string, msg?: string) { super(msg ?? code); this.code = code; } }
const MSG: Record<string, string> = {
  BAD_NAME: 'Nome inválido (3–24 letras, números, espaço, hífen).', BAD_TAG: 'Sigla inválida (2–5 letras maiúsculas ou números).',
  FULL: 'Clã cheio (50 membros) ou fila de pedidos cheia.', ALREADY_MEMBER: 'Já é membro.', NOT_MEMBER: 'Não é membro deste clã.',
  NOT_INVITED: 'Este clã é fechado: peça para entrar ou aguarde convite.', BANNED: 'Banido deste clã.', FORBIDDEN: 'Seu cargo não permite isso.',
  OUTRANKED: 'Só é possível agir sobre cargos abaixo do seu.', LEADER_MUST_TRANSFER: 'Transfira a liderança antes de sair.',
  NO_ROLE: 'Cargo inexistente.', ROLE_IN_USE: 'Cargo em uso.', BAD_TEXT: 'Mensagem vazia, longa demais ou com link.',
  FEATURE_DISABLED: 'Recurso desligado no lançamento.', NOT_FOUND: 'Não encontrado.', NOT_DONE: 'Missão do clã ainda não concluída.',
  ALREADY_CLAIMED: 'Recompensa já resgatada nesta semana.', LOW_ACTIVITY: `É preciso ao menos ${V.CLAN_V5.minContributionForReward} atividades no clã nesta semana.`,
  NO_TRANSFER: 'Não há transferência pendente para você.', LEADER_ACTIVE: 'O líder esteve ativo nos últimos 30 dias.',
  RATE_LIMITED: 'Muitas mensagens: aguarde um minuto.', ALREADY_REQUESTED: 'Pedido já enviado.', IN_CLAN: 'Você já está em um clã.', TAKEN: 'Nome ou sigla já em uso.',
  BAD_INPUT: 'Dados inválidos.',
};
const fail = (code: string): never => { throw new ClanError(code, MSG[code] ?? code); };
const str = (v: unknown, max = 80) => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : fail('BAD_INPUT'));

export class Clans {
  private db: Db; private world: World; private clock: () => number;
  constructor(db: Db, world: World, clock: () => number) { this.db = db; this.world = world; this.clock = clock; }

  private name(acc: string) { return (this.db.prepare('SELECT display_name FROM accounts WHERE id = ?').get(acc) as { display_name: string } | undefined)?.display_name ?? 'Jogador'; }
  clanIdOf(acc: string) { return (this.db.prepare('SELECT clan_id FROM clan_members WHERE account_id = ?').get(acc) as { clan_id: string } | undefined)?.clan_id ?? null; }
  load(id: string): { clan: V.ServerClan; version: number } | null {
    const r = this.db.prepare('SELECT doc, version FROM clans WHERE id = ?').get(id) as { doc: string; version: number } | undefined;
    return r ? { clan: V.upgrade(JSON.parse(r.doc) as C.Clan, this.clock()), version: r.version } : null;
  }
  /** Persist doc + membership index. Must run inside tx. */
  private persist(clan: V.ServerClan, version: number | null) {
    const now = this.clock();
    if (!clan.members.length) { this.db.prepare('DELETE FROM clan_members WHERE clan_id = ?').run(clan.id); this.db.prepare('DELETE FROM clans WHERE id = ?').run(clan.id); return; }
    if (version === null) {
      try { this.db.prepare('INSERT INTO clans (id, tag, name, doc, version, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)').run(clan.id, clan.tag, clan.name, JSON.stringify(clan), now, now); }
      catch { fail('TAKEN'); }
    } else {
      const r = this.db.prepare('UPDATE clans SET doc = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?').run(JSON.stringify(clan), now, clan.id, version);
      if (r.changes !== 1) fail('CONFLICT');
    }
    this.db.prepare('DELETE FROM clan_members WHERE clan_id = ?').run(clan.id);
    const ins = this.db.prepare('INSERT INTO clan_members (account_id, clan_id) VALUES (?, ?)');
    for (const m of clan.members) { try { ins.run(m.playerId, clan.id); } catch { fail('IN_CLAN'); } }
  }
  private mutateClanA(actor: string, id: string, fn: (c: V.ServerClan) => V.ServerClan) { return this.mutateClan(id, fn, actor); }
  private mutateClan(id: string, fn: (c: V.ServerClan) => V.ServerClan, actor?: string) {
    return tx(this.db, () => {
      const cur = this.load(id) ?? fail('NOT_FOUND');
      const next = fn(cur.clan);
      if (actor && next.members.some((m) => m.playerId === actor)) next.v5.lastActive[actor] = this.clock();
      this.persist(next, cur.version);
      return next;
    });
  }
  private res(r: C.Res): V.ServerClan { if (!r.ok) fail(r.error); return (r as { ok: true; clan: C.Clan }).clan as V.ServerClan; }
  private v5(e: V.V5Error | null) { if (e) fail(e); }

  /* ---------------------------------------------------------------- hooks from the match runtime and quests */
  onMatch(acc: string, win: boolean, campaignWin: boolean) {
    const id = this.clanIdOf(acc); if (!id) return;
    const cur = this.load(id); if (!cur) return;
    V.recordMemberMatch(cur.clan, acc, win, campaignWin, this.clock());
    this.persist(cur.clan, cur.version);     // caller already holds the settlement transaction
  }
  onMissionClaim(acc: string) {
    const id = this.clanIdOf(acc); if (!id) return;
    const cur = this.load(id); if (!cur) return;
    V.recordMemberMission(cur.clan, acc, this.clock());
    this.persist(cur.clan, cur.version);
  }

  /* ---------------------------------------------------------------- reads */
  list(q: string) {
    const rows = this.db.prepare('SELECT doc FROM clans').all() as { doc: string }[];
    const s = q.trim().toLowerCase();
    return rows.map((r) => V.upgrade(JSON.parse(r.doc) as C.Clan, this.clock()))
      .filter((c) => !s || c.name.toLowerCase().includes(s) || c.tag.toLowerCase().includes(s))
      .map((c) => ({ id: c.id, name: c.name, tag: c.tag, open: c.open, members: c.members.length, level: V.clanLevelV5(c.xp).level, weeklyXp: c.v5.week.xp, description: c.description }))
      .sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name)).slice(0, 100);
  }
  mine(acc: string) {
    const id = this.clanIdOf(acc);
    const invites = (this.db.prepare('SELECT doc FROM clans').all() as { doc: string }[]).map((r) => JSON.parse(r.doc) as C.Clan).filter((c) => c.invites.includes(acc)).map((c) => ({ id: c.id, name: c.name, tag: c.tag }));
    if (!id) return { clan: null, invites };
    const { clan } = this.load(id)!;
    const blocked = new Set((getDoc(this.db, acc, 'social') as { blocked: string[] }).blocked);
    const can = (p: C.Permission) => C.can(clan, acc, p);
    const w = clan.v5.week;
    return {
      invites,
      clan: {
        id: clan.id, name: clan.name, tag: clan.tag, description: clan.description, open: clan.open, xp: clan.xp, level: V.clanLevelV5(clan.xp),
        roles: clan.roles, members: clan.members.map((m) => ({ ...m, lastActive: clan.v5.lastActive[m.playerId] ?? m.joinedAt, weekActivity: w.activity[m.playerId] ?? 0, blocked: blocked.has(m.playerId) })),
        chat: clan.chat.filter((m) => !blocked.has(m.playerId) && (!m.hidden || can('moderateChat'))).slice(-100),
        log: clan.log.slice(-30), requests: can('invite') ? clan.v5.requests : [], reports: can('moderateChat') ? clan.v5.reports.slice(-50) : [],
        pendingTransfer: clan.v5.pendingTransfer ?? null,
        week: { key: w.key, xp: w.xp, matches: w.matches, wins: w.wins, campaign: w.campaign, mine: w.activity[acc] ?? 0 },
        missions: V.CLAN_MISSIONS.map((m) => ({ ...m, progress: Math.min(m.target, w[m.counter]), claimed: !!w.claimed[m.id]?.includes(acc) })),
        me: { id: acc, roleId: clan.members.find((m) => m.playerId === acc)!.roleId, perms: C.PERMISSIONS.filter(can) },
        version: V.CLAN_V5.version, flags: { territories: false, wars: false, alliances: false },
      },
    };
  }

  /* ---------------------------------------------------------------- the single action endpoint */
  act(acc: string, op: unknown, i: Record<string, unknown>) {
    const now = this.clock(); const me = { id: acc, name: this.name(acc) };
    const myClan = () => this.clanIdOf(acc) ?? fail('NOT_MEMBER');
    switch (op) {
      case 'create': {
        if (this.clanIdOf(acc)) fail('IN_CLAN');
        const c = V.upgrade(this.res(C.createClan(`clan_${randomUUID()}`, String(i.name ?? ''), String(i.tag ?? ''), me, now)), now);
        tx(this.db, () => this.persist(c, null));
        auditLog(this.db, acc, 'clan.create', { id: c.id, tag: c.tag });
        return { id: c.id };
      }
      case 'join': {   // open clan or pending invite
        if (this.clanIdOf(acc)) fail('IN_CLAN');
        const id = str(i.clanId);
        this.mutateClanA(acc, id, (c) => { const n = V.upgrade(this.res(C.join(c, me, now)), now); n.v5.requests = n.v5.requests.filter((r) => r.playerId !== acc); n.v5.lastActive[acc] = now; return n; });
        return { ok: true };
      }
      case 'request': {
        if (this.clanIdOf(acc)) fail('IN_CLAN');
        this.mutateClanA(acc, str(i.clanId), (c) => { this.v5(V.requestJoin(c, me, now)); return c; });
        return { ok: true };
      }
      case 'invite': {
        const u = str(i.username, 24);
        const t = this.db.prepare('SELECT id FROM accounts WHERE username = ?').get(u) as { id: string } | undefined ?? fail('NOT_FOUND');
        this.mutateClanA(acc, myClan(), (c) => V.upgrade(this.res(C.invite(c, acc, t.id)), now));
        return { ok: true };
      }
      case 'approve': case 'reject': {
        const target = str(i.playerId);
        if (op === 'approve' && this.clanIdOf(target)) fail('IN_CLAN');
        this.mutateClanA(acc, myClan(), (c) => {
          if (!C.can(c, acc, 'invite')) fail('FORBIDDEN');
          const req = c.v5.requests.find((r) => r.playerId === target) ?? fail('NOT_FOUND');
          c.v5.requests = c.v5.requests.filter((r) => r.playerId !== target);
          if (op === 'reject') return c;
          const invited = V.upgrade(this.res(C.invite(c, acc, target)), now);
          const n = V.upgrade(this.res(C.join(invited, { id: target, name: req.name }, now)), now);
          n.v5.lastActive[target] = now; return n;
        });
        auditLog(this.db, acc, `clan.${op}`, { target });
        return { ok: true };
      }
      case 'leave': {
        const id = myClan();
        this.mutateClanA(acc, id, (c) => V.upgrade(this.res(C.leave(c, acc)), now));
        return { ok: true };
      }
      case 'kick': {
        const target = str(i.playerId); const ban = i.ban === true;
        this.mutateClanA(acc, myClan(), (c) => V.upgrade(this.res(C.kick(c, acc, target, ban)), now));
        auditLog(this.db, acc, 'clan.kick', { target, ban });
        return { ok: true };
      }
      case 'role.upsert': {
        const r = (i.role ?? {}) as Record<string, unknown>;
        const perms = Array.isArray(r.perms) ? r.perms.filter((p): p is C.Permission => C.PERMISSIONS.includes(p as C.Permission)) : [];
        const role: C.ClanRole = { id: typeof r.id === 'string' && /^[a-z0-9-]{2,24}$/.test(r.id) ? r.id : `r-${randomUUID().slice(0, 8)}`, name: String(r.name ?? ''), rank: Number.isInteger(r.rank) ? (r.rank as number) : 5, perms };
        this.mutateClanA(acc, myClan(), (c) => V.upgrade(this.res(C.upsertRole(c, acc, role)), now));
        auditLog(this.db, acc, 'clan.role_upsert', role);
        return { ok: true, roleId: role.id };
      }
      case 'role.delete': { const rid = str(i.roleId); this.mutateClanA(acc, myClan(), (c) => V.upgrade(this.res(C.deleteRole(c, acc, rid)), now)); auditLog(this.db, acc, 'clan.role_delete', { rid }); return { ok: true }; }
      case 'role.assign': { const t = str(i.playerId), rid = str(i.roleId); this.mutateClanA(acc, myClan(), (c) => V.upgrade(this.res(C.assignRole(c, acc, t, rid)), now)); auditLog(this.db, acc, 'clan.role_assign', { t, rid }); return { ok: true }; }
      case 'transfer.propose': { const t = str(i.playerId); this.mutateClanA(acc, myClan(), (c) => { this.v5(V.proposeTransfer(c, acc, t, now)); return c; }); auditLog(this.db, acc, 'clan.transfer_propose', { t }); return { ok: true }; }
      case 'transfer.accept': { this.mutateClanA(acc, myClan(), (c) => { this.v5(V.acceptTransfer(c, acc)); c.log = [...c.log, `${me.name} assumiu a liderança`]; return c; }); auditLog(this.db, acc, 'clan.transfer_accept', {}); return { ok: true }; }
      case 'takeover': { this.mutateClanA(acc, myClan(), (c) => { this.v5(V.takeover(c, acc, now)); return c; }); auditLog(this.db, acc, 'clan.takeover', {}); return { ok: true }; }
      case 'settings': {
        this.mutateClanA(acc, myClan(), (c) => {
          if (!C.can(c, acc, 'editInfo')) fail('FORBIDDEN');
          if (typeof i.open === 'boolean') c.open = i.open;
          if (typeof i.description === 'string') { const d = i.description.trim().slice(0, 280); if (/\b(https?:\/\/|www\.)/i.test(d)) fail('BAD_TEXT'); c.description = d; }
          return c;
        });
        return { ok: true };
      }
      case 'chat.post': {
        const text = typeof i.text === 'string' ? i.text : '';
        this.mutateClanA(acc, myClan(), (c) => { if (!V.chatAllowed(c, acc, now)) fail('RATE_LIMITED'); const n = V.upgrade(this.res(C.postChat(c, acc, text, now)), now); n.v5.lastActive[acc] = now; return n; });
        return { ok: true };
      }
      case 'chat.hide': { const id = Number(i.msgId); this.mutateClanA(acc, myClan(), (c) => V.upgrade(this.res(C.hideChat(c, acc, id)), now)); auditLog(this.db, acc, 'clan.chat_hide', { id }); return { ok: true }; }
      case 'chat.report': {
        const id = Number(i.msgId); const reason = typeof i.reason === 'string' ? i.reason.slice(0, 120) : '';
        this.mutateClanA(acc, myClan(), (c) => { if (!c.chat.some((m) => m.id === id)) fail('NOT_FOUND'); if (!c.v5.reports.some((r) => r.msgId === id && r.by === acc)) c.v5.reports.push({ msgId: id, by: acc, at: now, reason }); return c; });
        auditLog(this.db, acc, 'clan.chat_report', { id, reason });
        return { ok: true };
      }
      case 'block': {
        const t = str(i.playerId); if (t === acc) fail('BAD_INPUT');
        const soc = getDoc(this.db, acc, 'social') as { blocked: string[] };
        soc.blocked = i.on === false ? soc.blocked.filter((x) => x !== t) : [...new Set([...soc.blocked, t])].slice(-500);
        tx(this.db, () => putDoc(this.db, acc, 'social', soc));
        return { ok: true };
      }
      case 'mission.claim': {
        const id = myClan(); const mid = str(i.id);
        const cur = this.load(id)!;
        const chk = V.checkMissionClaim(cur.clan, acc, mid);
        if ('error' in chk) fail(chk.error);
        const m = (chk as { mission: V.ClanMissionDef }).mission;
        const key = `clan:${cur.clan.v5.week.key}:${m.id}:${acc}`;
        const granted = this.world.mutate((s) => grantQuestReward(s, ctx, acc, key, { credits: m.reward.credits, essence: m.reward.essence, relic: m.reward.relic }, `missão do clã: ${m.label}`), () => {
          const again = this.load(id)!; V.markClaimed(again.clan, acc, m.id); this.persist(again.clan, again.version);
        });
        return { ok: true, granted };
      }
      case 'territory': case 'war': case 'alliance': fail('FEATURE_DISABLED');
    }
    return fail('BAD_INPUT');
  }
}
