import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { openDb } from '../../server/db.ts';
import { createApp } from '../../server/http.ts';
import { putDoc } from '../../server/players.ts';
import { fullInvariants, balance } from '../../src/economy/ledger.ts';
import { RULESET } from '../../src/combat/content.ts';
import { weekKey } from '../../src/meta/quests.ts';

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
const reg = async (call: any, u: string) => { NOW += 7000; const r = await call('POST', '/api/auth/register', { username: u, password: 'senha-forte-1', displayName: u }); assert.equal(r.status, 201); return r.json as { token: string; account: { id: string } }; };
function legalDeck(units: { id: string; characterId: string }[]): string[] {
  const byStars = [...units].sort((a, b) => RULESET.characters[a.characterId].stars - RULESET.characters[b.characterId].stars);
  const seen = new Set<string>(); const out: string[] = [];
  for (const u of byStars) if (!seen.has(u.characterId) && out.length < 8) { seen.add(u.characterId); out.push(u.id); }
  return out;
}
const tick = () => new Promise((r) => setImmediate(r));

/** Plays a whole PvP game: both sides mark ready and lock the first unused card with minimum energy each round. */
async function playGame(call: any, id: string, ta: string, tb: string) {
  for (let r = 0; r < 12; r++) {
    for (const t of [ta, tb]) await call('POST', `/api/match/${id}/ready`, {}, t);
    for (const t of [ta, tb]) {
      const v = (await call('GET', `/api/match/${id}`, undefined, t)).json;
      if (['ko', 'finished'].includes(v.status)) return v;
      if (v.myPending) continue;
      await call('POST', `/api/match/${id}/action`, { round: v.round, slot: v.players[v.me].hand.findIndex((f: any) => !f.used), energy: v.bounds.min, actionId: `g${id.slice(-6)}${r}${t.slice(-3)}` }, t);
    }
  }
  return (await call('GET', `/api/match/${id}`, undefined, ta)).json;
}

test('torneio de 8 no servidor: inscrição, chaveamento, MD3 com partidas reais, prêmios únicos e limite semanal', async () => {
  const { call, db, app, close } = await boot();
  try {
    const accs = [] as { token: string; account: { id: string }; deck: string[] }[];
    for (let i = 0; i < 9; i++) { const a = await reg(call, `torn${i}`); accs.push({ ...a, deck: legalDeck(app.world.myInventory(a.account.id).units) }); }
    const list = (await call('GET', '/api/tournaments', undefined, accs[0].token)).json.tournaments;
    const t8 = list.find((t: any) => t.size === 8 && t.status === 'open');
    assert.ok(t8 && list.some((t: any) => t.size === 16 && t.status === 'open'), 'um torneio aberto de 8 e um de 16');
    assert.equal((await call('POST', `/api/tournaments/${t8.id}/join`, { deck: ['nao-e-meu'] }, accs[0].token)).status, 409, 'deck inválido recusado');
    for (let i = 0; i < 8; i++) assert.equal((await call('POST', `/api/tournaments/${t8.id}/join`, { deck: accs[i].deck }, accs[i].token)).status, 200);
    assert.equal((await call('POST', `/api/tournaments/${t8.id}/join`, { deck: accs[8].deck }, accs[8].token)).json.code, 'NOT_OPEN', 'cheio: começou');
    assert.equal((await call('POST', `/api/tournaments/${t8.id}/leave`, {}, accs[0].token)).json.code, 'NOT_OPEN');
    const next = (await call('GET', '/api/tournaments', undefined, accs[8].token)).json.tournaments.find((t: any) => t.size === 8 && t.status === 'open');
    assert.ok(next && next.id !== t8.id, 'um novo torneio de 8 abre automaticamente');
    assert.equal((await call('POST', `/api/tournaments/${next.id}/join`, { deck: accs[0].deck }, accs[0].token)).json.code, 'IN_TOURNAMENT');
    const v0 = (await call('GET', `/api/tournaments/${t8.id}`, undefined, accs[8].token)).json;
    assert.equal(v0.status, 'running'); assert.equal(v0.rounds[0].length, 4);
    assert.ok(!JSON.stringify(v0).includes(accs[0].deck[0]), 'decks não aparecem na visão pública');

    // the champion-to-be already has a tournament prize this week → limit applies
    const byId = new Map(accs.map((a) => [a.account.id, a]));
    const before = new Map(accs.map((a) => [a.account.id, balance(app.world.state, a.account.id, 'credits')]));
    let full = 0; let limited = '';
    for (let guard = 0; guard < 40; guard++) {
      const t = app.tournaments.load(t8.id)!.doc;
      if (t.status === 'done') break;
      const s = Object.values(t.series).find((x) => !x.done)!;
      const A = byId.get(s.a)!, B = byId.get(s.b)!;
      if (s.round === 2 && !limited) { limited = s.a; putDoc(db, s.a, 'tourn', { prizeWeeks: [weekKey(NOW)] }); }   // finalist "a" already won a prize this week
      await call('POST', `/api/tournaments/${t8.id}/checkin`, {}, A.token);
      const v = (await call('POST', `/api/tournaments/${t8.id}/checkin`, {}, B.token)).json;
      const mid = v.mySeries.matchId; assert.ok(mid, 'partida criada quando os dois fazem check-in');
      if (full < 2) { const end = await playGame(call, mid, A.token, B.token); assert.ok(['ko', 'finished'].includes(end.status)); full++; }
      else await call('POST', `/api/match/${mid}/forfeit`, {}, B.token);
      await tick();
    }
    const done = app.tournaments.load(t8.id)!.doc;
    assert.equal(done.status, 'done');
    await tick(); await tick();
    const paid = app.tournaments.load(t8.id)!.doc.prizes!;
    const gain = (acc: string) => balance(app.world.state, acc, 'credits') - before.get(acc)!;
    for (const p of done.placements!) {
      const pr = paid.find((x) => x.acc === p.acc)!;
      if (p.acc === limited) { assert.equal(pr.paid, false); assert.match(pr.reason ?? '', /semana/); assert.equal(gain(p.acc), 0, 'limite semanal: sem segundo prêmio'); continue; }
      assert.equal(pr.paid, true, `prêmio ${p.place} pago`);
      assert.equal(gain(p.acc), ({ 1: 500, 2: 250, 3: 100 } as Record<number, number>)[p.place], `lugar ${p.place}: só o prêmio (partidas de torneio não pagam créditos)`);
    }
    for (const a of accs.slice(0, 8)) if (!done.placements!.some((p) => p.acc === a.account.id)) assert.equal(gain(a.account.id), 0, 'eliminado nas quartas não ganha créditos');
    // idempotent: paying again changes nothing
    app.tournaments.payPrizes(t8.id); app.tournaments.tick();
    for (const p of done.placements!) assert.equal(gain(p.acc), p.acc === limited ? 0 : ({ 1: 500, 2: 250, 3: 100 } as Record<number, number>)[p.place]);
    assert.deepEqual(fullInvariants(app.world.state), []);
    const audit = db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action = 'tournament.prize'").get() as { n: number };
    assert.equal(audit.n, 3, '3 prêmios pagos (1 finalista barrado pelo limite semanal)');
  } finally { await close(); }
});

test('torneio no servidor: W.O. após 10 minutos sem check-in, sem prêmio para quem só avançou por W.O.', async () => {
  const { call, app, close } = await boot();
  try {
    const accs = [] as { token: string; account: { id: string }; deck: string[] }[];
    for (let i = 0; i < 8; i++) { const a = await reg(call, `wo${i}`); accs.push({ ...a, deck: legalDeck(app.world.myInventory(a.account.id).units) }); }
    const t8 = (await call('GET', '/api/tournaments', undefined, accs[0].token)).json.tournaments.find((t: any) => t.size === 8 && t.status === 'open');
    for (const a of accs) await call('POST', `/api/tournaments/${t8.id}/join`, { deck: a.deck }, a.token);
    const before = accs.map((a) => balance(app.world.state, a.account.id, 'credits'));
    // nobody ever checks in: every round resolves by W.O.
    for (let r = 0; r < 4; r++) { NOW += 11 * 60_000; app.tournaments.tick(); }
    await tick(); app.tournaments.tick(); await tick();
    const t = app.tournaments.load(t8.id)!.doc;
    assert.equal(t.status, 'done');
    assert.ok(Object.values(t.series).every((s) => s.done?.wo === 'noshow'));
    assert.ok(t.prizes!.every((p) => p.credits === 0 && !p.paid && /W\.O\./.test(p.reason ?? '')));
    accs.forEach((a, i) => assert.equal(balance(app.world.state, a.account.id, 'credits'), before[i]));
  } finally { await close(); }
});
