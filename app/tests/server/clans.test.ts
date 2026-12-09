import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { openDb } from '../../server/db.ts';
import { createApp } from '../../server/http.ts';
import { fullInvariants, balance } from '../../src/economy/ledger.ts';
import { RULESET } from '../../src/combat/content.ts';

let NOW = Date.parse('2026-12-09T12:00:00Z');
async function boot() {
  const db = openDb(':memory:');
  const app = createApp(db, { clock: () => NOW });
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, body?: unknown, token?: string) => {
    NOW += 250;
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, json: (await res.json()) as any };
  };
  const close = () => new Promise<void>((r) => { app.stop(); app.server.close(() => { db.close(); r(); }); });
  return { db, app, call, close };
}
const reg = async (call: any, u: string) => { const r = await call('POST', '/api/auth/register', { username: u, password: 'senha-forte-1', displayName: u }); assert.equal(r.status, 201); return r.json as { token: string; account: { id: string } }; };
function legalDeck(units: { id: string; characterId: string }[]): string[] {
  const byStars = [...units].sort((a, b) => RULESET.characters[a.characterId].stars - RULESET.characters[b.characterId].stars);
  const seen = new Set<string>(); const out: string[] = [];
  for (const u of byStars) if (!seen.has(u.characterId) && out.length < 8) { seen.add(u.characterId); out.push(u.id); }
  return out;
}
async function playNpc(call: any, token: string, deck: string[], tag: string) {
  let v = (await call('POST', '/api/match/npc', { deck, difficulty: 'facil' }, token)).json;
  for (let r = 0; r < 8 && !['ko', 'finished'].includes(v.status); r++) {
    v = (await call('POST', `/api/match/${v.matchId}/ready`, {}, token)).json;
    if (['ko', 'finished'].includes(v.status)) break;
    v = (await call('POST', `/api/match/${v.matchId}/action`, { round: v.round, slot: v.players.p1.hand.findIndex((f: any) => !f.used), energy: v.bounds.min, actionId: `${tag}${r}` }, token)).json;
  }
  return (await call('GET', `/api/match/${v.matchId}/settlement`, undefined, token)).json.settlement;
}

const act = (call: any, t: string, op: string, extra: Record<string, unknown> = {}) => call('POST', '/api/clan/action', { op, ...extra }, t);

test('clãs: criar, um clã por conta, fechado com pedido/aprovação, cargos e expulsão auditada', async () => {
  const { call, db, close } = await boot();
  try {
    const a = await reg(call, 'lider1'), b = await reg(call, 'membro1'), c = await reg(call, 'membro2');
    assert.equal((await act(call, a.token, 'create', { name: 'Ordem Teste', tag: 'OT' })).status, 200);
    assert.equal((await act(call, a.token, 'create', { name: 'Outro', tag: 'OU' })).json.code, 'IN_CLAN');
    assert.equal((await act(call, b.token, 'create', { name: 'ordem teste', tag: 'XY' })).json.code, 'TAKEN', 'nome único sem diferenciar maiúsculas');
    const id = (await call('GET', '/api/clans?q=ordem', undefined, b.token)).json.clans[0].id;
    await act(call, a.token, 'settings', { open: false });
    assert.equal((await act(call, b.token, 'join', { clanId: id })).json.code, 'NOT_INVITED');
    assert.equal((await act(call, b.token, 'request', { clanId: id })).status, 200);
    assert.equal((await act(call, c.token, 'approve', { playerId: b.account.id })).json.code, 'NOT_MEMBER', 'quem não é membro não aprova');
    assert.equal((await act(call, a.token, 'approve', { playerId: b.account.id })).status, 200);
    await act(call, a.token, 'settings', { open: true });
    assert.equal((await act(call, c.token, 'join', { clanId: id })).status, 200);
    // membro comum não expulsa; líder expulsa e bane
    assert.equal((await act(call, b.token, 'kick', { playerId: c.account.id })).json.code, 'FORBIDDEN');
    assert.equal((await act(call, a.token, 'kick', { playerId: c.account.id, ban: true })).status, 200);
    assert.equal((await act(call, c.token, 'join', { clanId: id })).json.code, 'BANNED');
    const audit = db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action = 'clan.kick'").get() as { n: number };
    assert.equal(audit.n, 1);
    // cargo personalizado com permissão de convite
    const role = (await act(call, a.token, 'role.upsert', { role: { name: 'Recrutador', rank: 3, perms: ['invite', 'banana'] } })).json.result.roleId;
    assert.equal((await act(call, a.token, 'role.assign', { playerId: b.account.id, roleId: role })).status, 200);
    const mine = (await call('GET', '/api/clan', undefined, b.token)).json.clan;
    assert.deepEqual(mine.me.perms, ['invite']);
    assert.equal((await act(call, a.token, 'war')).json.code, 'FEATURE_DISABLED');
    // líder não sai sem transferir; transferência em duas etapas
    assert.equal((await act(call, a.token, 'leave')).json.code, 'LEADER_MUST_TRANSFER');
    await act(call, a.token, 'transfer.propose', { playerId: b.account.id });
    assert.equal((await act(call, c.token, 'transfer.accept')).json.code, 'NOT_MEMBER');
    assert.equal((await act(call, b.token, 'transfer.accept')).status, 200);
    assert.equal((await call('GET', '/api/clan', undefined, b.token)).json.clan.me.roleId, 'leader');
  } finally { await close(); }
});

test('clãs: chat com limite, links bloqueados, ocultar/denunciar e bloqueio pessoal', async () => {
  const { call, close } = await boot();
  try {
    const a = await reg(call, 'chat1'), b = await reg(call, 'chat2');
    const id = (await act(call, a.token, 'create', { name: 'Conversa', tag: 'CV' })).json.result.id;
    await act(call, a.token, 'settings', { open: true });
    await act(call, b.token, 'join', { clanId: id });
    assert.equal((await act(call, b.token, 'chat.post', { text: 'veja www.golpe.com' })).json.code, 'BAD_TEXT');
    for (let i = 0; i < 5; i++) assert.equal((await act(call, b.token, 'chat.post', { text: `oi ${i}` })).status, 200);
    assert.equal((await act(call, b.token, 'chat.post', { text: 'spam' })).json.code, 'RATE_LIMITED');
    const msg = (await call('GET', '/api/clan', undefined, a.token)).json.clan.chat[0];
    assert.equal((await act(call, a.token, 'chat.report', { msgId: msg.id, reason: 'teste' })).status, 200);
    assert.equal((await act(call, b.token, 'chat.hide', { msgId: msg.id })).json.code, 'FORBIDDEN');
    assert.equal((await act(call, a.token, 'chat.hide', { msgId: msg.id })).status, 200);
    assert.ok(!(await call('GET', '/api/clan', undefined, b.token)).json.clan.chat.some((m: any) => m.id === msg.id), 'mensagem oculta some para membros comuns');
    await act(call, a.token, 'block', { playerId: b.account.id });
    assert.equal((await call('GET', '/api/clan', undefined, a.token)).json.clan.chat.length, 0, 'bloqueado some do chat de quem bloqueou');
  } finally { await close(); }
});

test('clãs: missão do clã paga uma única vez mesmo com resgates simultâneos; exige atividade', async () => {
  const { call, db, app, close } = await boot();
  try {
    const a = await reg(call, 'miss1');
    const id = (await act(call, a.token, 'create', { name: 'Missoes', tag: 'MS' })).json.result.id;
    assert.equal((await act(call, a.token, 'mission.claim', { id: 'c.matches100' })).json.code, 'NOT_DONE');
    // simula a semana cumprida (o contador vem de partidas liquidadas pelo servidor)
    const row = db.prepare('SELECT doc FROM clans WHERE id = ?').get(id) as { doc: string };
    const doc = JSON.parse(row.doc); doc.v5.week.matches = 100; doc.v5.week.activity[a.account.id] = 2;
    db.prepare('UPDATE clans SET doc = ? WHERE id = ?').run(JSON.stringify(doc), id);
    assert.equal((await act(call, a.token, 'mission.claim', { id: 'c.matches100' })).json.code, 'LOW_ACTIVITY');
    doc.v5.week.activity[a.account.id] = 5; db.prepare('UPDATE clans SET doc = ? WHERE id = ?').run(JSON.stringify(doc), id);
    const before = balance(app.world.state, a.account.id, 'credits');
    const rs = await Promise.all([1, 2, 3, 4].map(() => act(call, a.token, 'mission.claim', { id: 'c.matches100' })));
    assert.equal(rs.filter((r) => r.status === 200).length, 1, 'só um resgate passa');
    assert.ok(rs.filter((r) => r.status !== 200).every((r) => ['ALREADY_CLAIMED', 'RATE_LIMITED'].includes(r.json.code)));
    assert.equal(balance(app.world.state, a.account.id, 'credits') - before, 150);
    assert.deepEqual(fullInvariants(app.world.state), []);
  } finally { await close(); }
});

test('clãs: líder inativo 30 dias → oficial ativo mais antigo assume; antes disso não', async () => {
  const { call, close } = await boot();
  try {
    const a = await reg(call, 'velho1'), b = await reg(call, 'ofic1'), c = await reg(call, 'ofic2');
    const id = (await act(call, a.token, 'create', { name: 'Herdeiros', tag: 'HD' })).json.result.id;
    await act(call, a.token, 'settings', { open: true });
    await act(call, b.token, 'join', { clanId: id }); await act(call, c.token, 'join', { clanId: id });
    await act(call, a.token, 'role.assign', { playerId: b.account.id, roleId: 'officer' });
    await act(call, a.token, 'role.assign', { playerId: c.account.id, roleId: 'officer' });
    assert.equal((await act(call, b.token, 'takeover')).json.code, 'LEADER_ACTIVE');
    NOW += 31 * 86_400_000;
    await act(call, b.token, 'chat.post', { text: 'voltei' });
    await act(call, c.token, 'chat.post', { text: 'alguém aí?' });
    assert.equal((await act(call, c.token, 'takeover')).json.code, 'FORBIDDEN', 'o oficial ativo mais antigo é quem assume');
    assert.equal((await act(call, b.token, 'takeover')).status, 200);
    assert.equal((await call('GET', '/api/clan', undefined, b.token)).json.clan.me.roleId, 'leader');
  } finally { await close(); }
});

test('clãs: partida liquidada pelo servidor conta para o clã (gancho da liquidação)', async () => {
  const { call, app, close } = await boot();
  try {
    const a = await reg(call, 'part1');
    await act(call, a.token, 'create', { name: 'Partidas', tag: 'PT' });
    const deck = legalDeck(app.world.myInventory(a.account.id).units);
    const st = await playNpc(call, a.token, deck, 'c');
    const w = (await call('GET', '/api/clan', undefined, a.token)).json.clan.week;
    assert.equal(w.matches, 1);
    assert.equal(w.wins, st.result === 'win' ? 1 : 0);
    assert.equal(w.mine, 1);
    assert.ok(w.xp >= 10);
  } finally { await close(); }
});
