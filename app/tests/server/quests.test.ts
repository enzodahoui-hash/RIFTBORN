import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { openDb } from '../../server/db.ts';
import { createApp } from '../../server/http.ts';
import { fullInvariants, balance } from '../../src/economy/ledger.ts';
import { RULESET } from '../../src/combat/content.ts';
import * as Q from '../../src/meta/quests.ts';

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
const reg = async (call: any, u: string) => { const r = await call('POST', '/api/auth/register', { username: u, password: 'senha-forte-1', displayName: u }); assert.equal(r.status, 201); return r.json; };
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

test('quests puro: passe gratuito segue a tabela V5 e semana ISO', () => {
  assert.deepEqual(Q.passFreeReward(1), { credits: 50 });
  assert.deepEqual(Q.passFreeReward(2), { essence: 10 });
  assert.deepEqual(Q.passFreeReward(5), { relic: 'comum' });
  assert.deepEqual(Q.passFreeReward(10), { relic: 'raro' });
  assert.deepEqual(Q.passFreeReward(25), { relic: 'epico' });
  assert.deepEqual(Q.passFreeReward(50), { relic: 'lendario' });
  assert.equal(Q.passFreeReward(51), null);
  assert.equal(Q.weekKey(Date.parse('2026-12-09T12:00:00Z')), '2026-W50');
  assert.equal(Q.weekKey(Date.parse('2021-01-03T12:00:00Z')), '2020-W53');
});

test('missões: progresso só por partidas liquidadas no servidor; resgate único; diária fica 7 dias', async () => {
  NOW = Date.parse('2026-12-09T12:00:00Z');
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'quester');
    const id = a.account.id;
    const deck = legalDeck(app.world.myInventory(id).units);
    // not done yet → refused; unknown mission → refused; bad kind → refused
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'd.play3' }, a.token)).json.code, 'NOT_DONE');
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'x.free' }, a.token)).json.code, 'NOT_FOUND');
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'gift', id: 'd.play3' }, a.token)).json.code, 'BAD_INPUT');
    for (let k = 0; k < 3; k++) await playNpc(call, a.token, deck, `q${k}`);
    const v = (await call('GET', '/api/quests', undefined, a.token)).json;
    assert.equal(v.days[0].missions.find((m: any) => m.id === 'd.play3').progress, 3);
    assert.equal(v.pass.xp, 60);
    const before = balance(app.world.state, id, 'credits');
    // parallel double-claim: exactly one pays
    const both = await Promise.all([0, 1].map(() => call('POST', '/api/quests/claim', { kind: 'mission', id: 'd.play3' }, a.token)));
    assert.equal(both.filter((r) => r.json.ok).length, 1, JSON.stringify(both.map((r) => r.json.code)));
    assert.ok(both.some((r) => r.json.code === 'ALREADY_CLAIMED'));
    assert.equal(balance(app.world.state, id, 'credits'), before + 100);
    const after = (await call('GET', '/api/quests', undefined, a.token)).json;
    assert.equal(after.pass.xp, 160, 'missão diária dá 100 XP de passe');
    // next day: yesterday's daily still claimable only if done; day 8 → expired
    NOW += 86_400_000;
    const v2 = (await call('GET', '/api/quests', undefined, a.token)).json;
    assert.equal(v2.days.length, 2);
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'd.play3', day: '2026-12-09' }, a.token)).json.code, 'ALREADY_CLAIMED');
    NOW += 8 * 86_400_000;
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'd.play3', day: '2026-12-09' }, a.token)).json.code, 'EXPIRED');
    // pass level 1 unlocked (160 XP) → 50 credits once; level 2 still locked
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'pass', level: 1 }, a.token)).json.ok, true);
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'pass', level: 1 }, a.token)).json.code, 'ALREADY_CLAIMED');
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'pass', level: 2 }, a.token)).json.code, 'NOT_DONE');
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'pass', level: 1.5 }, a.token)).json.code, 'NOT_FOUND');
    // permanent achievement: first win (if any win happened) / first deck needs a saved valid deck
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'a.firstDeck' }, a.token)).json.code, 'NOT_DONE');
    await call('PUT', '/api/decks', { decks: [{ id: 'deck-1', name: 'D', unitIds: deck }] }, a.token);
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'a.firstDeck' }, a.token)).json.ok, true);
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'mission', id: 'a.firstDeck' }, a.token)).json.code, 'ALREADY_CLAIMED');
    fullInvariants(app.world.state);
  } finally { await close(); }
});

test('calendário de login: um resgate por dia, sem reset por falta, reinicia após 7', async () => {
  NOW = Date.parse('2026-12-09T12:00:00Z');
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'logger');
    const id = a.account.id;
    const relics0 = app.world.myInventory(id).relics.length;
    const r1 = await call('POST', '/api/quests/claim', { kind: 'login' }, a.token);
    assert.equal(r1.json.granted.credits, 50);
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'login' }, a.token)).json.code, 'ALREADY_CLAIMED');
    // skipping days does not reset the sequence
    NOW += 5 * 86_400_000;
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'login' }, a.token)).json.granted.credits, 100);
    for (let d = 3; d <= 7; d++) { NOW += 86_400_000; assert.equal((await call('POST', '/api/quests/claim', { kind: 'login' }, a.token)).json.ok, true); }
    assert.equal(app.world.myInventory(id).relics.length, relics0 + 2, 'dia 3 comum + dia 7 raro');
    assert.equal(balance(app.world.state, id, 'essence'), 20);
    NOW += 86_400_000;
    assert.equal((await call('POST', '/api/quests/claim', { kind: 'login' }, a.token)).json.granted.credits, 50, 'reinicia após 7');
    fullInvariants(app.world.state);
  } finally { await close(); }
});

test('faucet de missão: chave precisa ser derivada da conta; limites rígidos', async () => {
  const { app, close } = await boot();
  try {
    const { grantQuestReward } = await import('../../src/economy/inventory.ts');
    const { ctx } = await import('../../server/econ.ts');
    const acc = Object.keys(app.world.state.players)[0] ?? 'x';
    assert.throws(() => app.world.mutate((s) => grantQuestReward(s, ctx, acc, `free:${acc}`, { credits: 10 }, 'x')), /chave/);
    assert.throws(() => app.world.mutate((s) => grantQuestReward(s, ctx, acc, `quest:k:other`, { credits: 10 }, 'x')), /chave/);
  } finally { await close(); }
});

test('campanha S1: 63 encontros; ordem obrigatória; recompensa de capítulo paga uma vez', async () => {
  const C = await import('../../src/meta/campaign.ts');
  assert.equal(C.ENCOUNTERS.length, 63);
  assert.equal(C.REGIONS.length, 7);
  const doc = C.emptyCampaign();
  assert.equal(C.isUnlocked(doc, 's1.veu.c1.e1'), true, 'todas as regiões abertas');
  assert.equal(C.isUnlocked(doc, 's1.veu.c1.e2'), false);
  assert.equal(C.isUnlocked(doc, 's1.veu.c2.e1'), false);
  C.applyWin(doc, 's1.veu.c1.e1'); C.applyWin(doc, 's1.veu.c1.e2');
  const r = C.applyWin(doc, 's1.veu.c1.e3');
  assert.equal(r.newChapter?.id, 's1.veu.c1');
  assert.equal(C.applyWin(doc, 's1.veu.c1.e3').newChapter, undefined, 'repetição não paga capítulo de novo');
  assert.equal(C.isUnlocked(doc, 's1.veu.c2.e1'), true);

  NOW = Date.parse('2026-12-09T12:00:00Z');
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'campeiro');
    const id = a.account.id;
    const deck = legalDeck(app.world.myInventory(id).units);
    assert.equal((await call('POST', '/api/campaign/start', { deck, encounter: 's1.ferrum.c1.e2' }, a.token)).json.code, 'LOCKED');
    assert.equal((await call('POST', '/api/campaign/start', { deck, encounter: 's1.nada' }, a.token)).json.code, 'NOT_FOUND');
    // play the three encounters of Ferrum ch.1 until each is won (facil/normal NPC); cap attempts
    let tries = 0; let chapterPaid = 0;
    for (const e of ['s1.ferrum.c1.e1', 's1.ferrum.c1.e2', 's1.ferrum.c1.e3']) {
      for (;;) {
        assert.ok(++tries < 60, 'NPC fácil deveria perder às vezes');
        let v = (await call('POST', '/api/campaign/start', { deck, encounter: e }, a.token)).json;
        assert.ok(v.matchId, JSON.stringify(v));
        for (let r = 0; r < 8 && !['ko', 'finished'].includes(v.status); r++) {
          v = (await call('POST', `/api/match/${v.matchId}/ready`, {}, a.token)).json;
          if (['ko', 'finished'].includes(v.status)) break;
          assert.ok(v.players, JSON.stringify(v).slice(0, 300));
          const left = v.players.p1.hand.filter((f: any) => !f.used).length;
          v = (await call('POST', `/api/match/${v.matchId}/action`, { round: v.round, slot: v.players.p1.hand.findIndex((f: any) => !f.used), energy: left === 1 ? v.bounds.max : Math.min(v.bounds.max, Math.max(v.bounds.min, 4)), actionId: `c${tries}r${r}` }, a.token)).json;
        }
        const st = (await call('GET', `/api/match/${v.matchId}/settlement`, undefined, a.token)).json.settlement;
        assert.equal(st.campaign.encounter, e);
        if (st.campaign.chapterReward) chapterPaid++;
        if (st.result === 'win') break;
      }
    }
    assert.equal(chapterPaid, 1);
    const view = (await call('GET', '/api/campaign', undefined, a.token)).json;
    assert.equal(view.totals.chapters, 1);
    assert.equal(view.regions.find((r: any) => r.id === 'ferrum').chapters[1].encounters[0].unlocked, true);
    const relics = app.world.myInventory(id).relics.filter((r: any) => r.source === 'campanha');
    assert.equal(relics.length, 1); assert.equal(relics[0].tier, 'comum');
    const q = (await call('GET', '/api/quests', undefined, a.token)).json;
    assert.ok(q.weekly.missions.find((m: any) => m.id === 'w.campaign3').progress >= 3);
    fullInvariants(app.world.state);
  } finally { await close(); }
});

test('chefe final da região recebe a mecânica pública; elites e encontros comuns não', async () => {
  NOW = Date.parse('2026-12-09T12:00:00Z');
  const C = await import('../../src/meta/campaign.ts');
  const { putDoc } = await import('../../server/players.ts');
  const { db, app, call, close } = await boot();
  try {
    const a = await reg(call, 'chefeiro');
    const deck = legalDeck(app.world.myInventory(a.account.id).units);
    // unlock the whole Véu region except the final boss (tests the start path, not the progression)
    const reg_ = C.REGIONS.find((r) => r.id === 'veu')!;
    const all = reg_.chapters.flatMap((c) => c.encounters.map((e) => e.id));
    putDoc(db, a.account.id, 'campaign', { v: 1, done: all.slice(0, -1), chaptersPaid: [], regionsDone: [] });
    const elite = (await call('POST', '/api/campaign/start', { deck, encounter: 's1.veu.c2.e3' }, a.token)).json;
    assert.equal(elite.mutators, undefined, 'elite do capítulo 2 é NPC comum');
    await call('POST', `/api/match/${elite.matchId}/forfeit`, {}, a.token);
    const boss = (await call('POST', '/api/campaign/start', { deck, encounter: 's1.veu.c3.e3' }, a.token)).json;
    assert.equal(boss.mutators?.p2?.boss, 'A Boca do Vazio');
    assert.equal(boss.mutators?.p1, undefined, 'o jogador nunca recebe mutador');
    await call('POST', `/api/match/${boss.matchId}/forfeit`, {}, a.token);
  } finally { await close(); }
});

