import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { openDb } from '../../server/db.ts';
import { createApp } from '../../server/http.ts';
import { RateLimiter } from '../../server/ratelimit.ts';
import { eloUpdate } from '../../server/players.ts';
import { fullInvariants } from '../../src/economy/ledger.ts';
import { RULESET } from '../../src/combat/content.ts';

async function boot() {
  const db = openDb(':memory:');
  const app = createApp(db);
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, body?: unknown, token?: string) => {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, json: (await res.json()) as any };
  };
  const close = () => new Promise<void>((r) => { app.stop(); app.server.close(() => { db.close(); r(); }); });
  return { db, app, call, close };
}
const reg = async (call: any, u: string) => { const r = await call('POST', '/api/auth/register', { username: u, password: 'senha-forte-1', displayName: u }); assert.equal(r.status, 201, JSON.stringify(r.json)); return r.json; };
/** A legal 8-card deck (≤25★, distinct characters) from the account's own units. */
function legalDeck(units: { id: string; characterId: string }[]): string[] {
  const byStars = [...units].sort((a, b) => RULESET.characters[a.characterId].stars - RULESET.characters[b.characterId].stars);
  const seen = new Set<string>(); const out: string[] = [];
  for (const u of byStars) if (!seen.has(u.characterId) && out.length < 8) { seen.add(u.characterId); out.push(u.id); }
  return out;
}

test('migrations são versionadas e idempotentes', () => {
  const db = openDb(':memory:');
  const ids = (db.prepare('SELECT id FROM schema_migrations ORDER BY id').all() as { id: number }[]).map((r) => r.id);
  assert.deepEqual(ids, [1, 2, 3, 4, 5]);
  db.close();
});

test('cadastro: senha nunca armazenada em claro; token só como hash; pacote inicial concedido uma vez', async () => {
  const { db, call, close } = await boot();
  try {
    const r = await reg(call, 'alice');
    assert.equal(r.starter.length, 10);
    const row = db.prepare('SELECT * FROM accounts WHERE username = ?').get('alice') as Record<string, unknown>;
    assert.ok(!JSON.stringify(row).includes('senha-forte-1'));
    const sess = db.prepare('SELECT token_hash FROM sessions').all() as { token_hash: string }[];
    assert.ok(sess.every((s) => s.token_hash !== r.token && s.token_hash.length === 64));
    const me = await call('GET', '/api/me', undefined, r.token);
    assert.equal(me.json.inventory.units.length, 10);
    // duplicate username refused; wrong password refused with the same generic message as unknown user
    assert.equal((await call('POST', '/api/auth/register', { username: 'ALICE', password: 'outra-senha-1' })).status, 409);
    const bad1 = await call('POST', '/api/auth/login', { username: 'alice', password: 'errada-123' });
    const bad2 = await call('POST', '/api/auth/login', { username: 'ninguem', password: 'errada-123' });
    assert.equal(bad1.status, 401); assert.equal(bad1.json.message, bad2.json.message);
    assert.equal((await call('GET', '/api/me')).status, 401);
    assert.equal((await call('GET', '/api/me', undefined, 'x'.repeat(43))).status, 401);
  } finally { await close(); }
});

test('comando idempotente: mesma chave devolve o mesmo resultado; chave reutilizada com outra entrada é rejeitada', async () => {
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'bruno');
    // the server grants credits only through its own faucets; give a level reward via the world for the test
    app.world.mutate((s) => { s.balances[`p:${a.account.id}`] = s.balances[`p:${a.account.id}`] ?? {}; });
    const { grantLevelReward } = await import('../../src/economy/inventory.ts');
    const { ctx } = await import('../../server/econ.ts');
    app.world.mutate((s) => { for (let l = 2; l <= 6; l++) grantLevelReward(s, ctx, a.account.id, l); });
    const before = (await call('GET', '/api/me', undefined, a.token)).json.inventory.credits;
    assert.ok(before >= 150, `créditos ${before}`);
    const c1 = await call('POST', '/api/cmd', { name: 'relic.buy', idemKey: 'buy-0001-xyz', input: { tier: 'comum' } }, a.token);
    assert.equal(c1.json.ok, true, JSON.stringify(c1.json));
    const c2 = await call('POST', '/api/cmd', { name: 'relic.buy', idemKey: 'buy-0001-xyz', input: { tier: 'comum' } }, a.token);
    assert.equal(c2.json.replayed, true); assert.equal(c2.json.value.id, c1.json.value.id);
    const after = (await call('GET', '/api/me', undefined, a.token)).json.inventory.credits;
    assert.equal(after, before - 150, 'cobrado exatamente uma vez');
    const c3 = await call('POST', '/api/cmd', { name: 'relic.buy', idemKey: 'buy-0001-xyz', input: { tier: 'raro' } }, a.token);
    assert.equal(c3.json.code, 'IDEMPOTENCY_CONFLICT');
    // eclipse is never sold; unknown commands / faucets are not reachable
    assert.equal((await call('POST', '/api/cmd', { name: 'relic.buy', idemKey: 'buy-0002-xyz', input: { tier: 'eclipse' } }, a.token)).json.code, 'BAD_INPUT');
    for (const name of ['grantStarterPack', 'labGrant', 'match.reward', 'progression.level', '__proto__', 'constructor'])
      assert.equal((await call('POST', '/api/cmd', { name, idemKey: `x-${name}-0001`, input: {} }, a.token)).json.code, 'UNKNOWN_COMMAND');
    // open: result persisted; replay returns the same rewards
    const o1 = await call('POST', '/api/cmd', { name: 'relic.open', idemKey: 'open-0001-xyz', input: { relicId: c1.json.value.id } }, a.token);
    assert.equal(o1.json.ok, true);
    const o2 = await call('POST', '/api/cmd', { name: 'relic.open', idemKey: 'open-0002-xyz', input: { relicId: c1.json.value.id } }, a.token);
    assert.deepEqual(o2.json.value.rewards, o1.json.value.rewards);
    assert.deepEqual(fullInvariants(app.world.state), []);
  } finally { await close(); }
});

test('IDOR: um jogador não abre relicário nem anuncia unidade de outro', async () => {
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'carla'); const b = await reg(call, 'davi');
    const bUnit = (await call('GET', '/api/me', undefined, b.token)).json.inventory.units[0].id;
    const r = await call('POST', '/api/cmd', { name: 'market.list', idemKey: 'list-0001-xyz', input: { item: { type: 'unit', id: bUnit }, price: 100 } }, a.token);
    assert.equal(r.json.ok, false); assert.equal(r.json.code, 'NOT_OWNER');
    assert.equal(Object.values(app.world.state.listings).length, 0);
  } finally { await close(); }
});

test('persistência: estado sobrevive a reabrir o mundo a partir do banco (salvar/restaurar)', async () => {
  const { db, app, call, close } = await boot();
  try {
    const a = await reg(call, 'elisa');
    const units = app.world.myInventory(a.account.id).units.map((u) => u.id).sort();
    const { World } = await import('../../server/econ.ts');
    const w2 = new World(db);
    assert.deepEqual(w2.myInventory(a.account.id).units.map((u) => u.id).sort(), units);
    assert.equal(w2.version, app.world.version);
    const journal = (db.prepare('SELECT COUNT(*) AS n FROM ledger_journal').get() as { n: number }).n;
    assert.ok(journal >= 0);
  } finally { await close(); }
});

test('partida NPC no servidor: visão redigida, ação validada, liquidação única com créditos e XP', async () => {
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'fabio');
    const inv = (await call('GET', '/api/me', undefined, a.token)).json.inventory;
    const deck = legalDeck(inv.units);
    let v = (await call('POST', '/api/match/npc', { deck, difficulty: 'facil' }, a.token)).json;
    assert.equal(v.me, 'p1'); assert.equal(v.status, 'intro', 'servidor espera a apresentação do cliente');
    v = (await call('POST', `/api/match/${v.matchId}/ready`, {}, a.token)).json;
    assert.ok(['selecting', 'waiting'].includes(v.status), v.status);
    assert.equal(v.seed, undefined, 'semente nunca revelada antes do fim');
    const credits0 = inv.credits;
    // client-supplied side/attack fields are ignored; wrong round rejected
    const bad = await call('POST', `/api/match/${v.matchId}/action`, { round: 9, slot: 0, energy: 1, actionId: 'a-bad-1' }, a.token);
    assert.equal(bad.status, 409); assert.equal(bad.json.code, 'WRONG_ROUND');
    for (let guard = 0; guard < 6 && !['ko', 'finished', 'rewarded'].includes(v.status); guard++) {
      const slot = v.players.p1.hand.findIndex((f: any) => !f.used);
      const energy = v.bounds.min;
      const r = await call('POST', `/api/match/${v.matchId}/action`, { round: v.round, slot, energy, actionId: `a-${v.round}`, side: 'p2', attack: 999 }, a.token);
      assert.equal(r.status, 200, JSON.stringify(r.json)); v = r.json;
      if (!['ko', 'finished'].includes(v.status)) v = (await call('POST', `/api/match/${v.matchId}/ready`, {}, a.token)).json;
    }
    assert.ok(['ko', 'finished'].includes(v.status));
    assert.ok(typeof v.seed === 'number', 'semente revelada no fim para auditoria');
    const me = (await call('GET', '/api/me', undefined, a.token)).json;
    assert.ok(me.inventory.credits > credits0, 'recompensa em créditos liquidada pelo servidor');
    assert.equal(me.progress.matches, 1);
    const xpUnits = me.inventory.units.filter((u: any) => (u.xp ?? 0) > 0);
    assert.equal(xpUnits.length, 4, 'XP para as 4 cartas sorteadas');
    // replaying the view / reconnecting never settles twice
    await call('GET', `/api/match/${v.matchId}`, undefined, a.token);
    app.matches.tick();
    const me2 = (await call('GET', '/api/me', undefined, a.token)).json;
    assert.equal(me2.inventory.credits, me.inventory.credits);
    assert.equal(me2.progress.matches, 1);
    assert.deepEqual(fullInvariants(app.world.state), []);
  } finally { await close(); }
});

test('PvP: fila por habilidade, escolha do oponente nunca vaza antes da revelação, derrota ranqueada não custa créditos', async () => {
  const { call, close } = await boot();
  try {
    const a = await reg(call, 'gabi'); const b = await reg(call, 'heitor');
    const da = legalDeck((await call('GET', '/api/me', undefined, a.token)).json.inventory.units);
    const db_ = legalDeck((await call('GET', '/api/me', undefined, b.token)).json.inventory.units);
    assert.equal((await call('POST', '/api/match/queue', { deck: da, kind: 'ranqueada' }, a.token)).json.status, 'queued');
    const m = (await call('POST', '/api/match/queue', { deck: db_, kind: 'ranqueada' }, b.token)).json;
    assert.equal(m.status, 'matched');
    const id = m.matchId;
    const credits = { a: (await call('GET', '/api/me', undefined, a.token)).json.inventory.credits, b: (await call('GET', '/api/me', undefined, b.token)).json.inventory.credits };
    await call('POST', `/api/match/${id}/ready`, {}, a.token);
    await call('POST', `/api/match/${id}/ready`, {}, b.token);
    let va = (await call('GET', `/api/match/${id}`, undefined, a.token)).json;
    // A locks a secret choice; B's view shows only "confirmed", never A's slot/energy
    const act = await call('POST', `/api/match/${id}/action`, { round: va.round, slot: 0, energy: 3, actionId: 'r1' }, a.token);
    assert.equal(act.status, 200, JSON.stringify(act.json)); va = act.json;
    const vb = (await call('GET', `/api/match/${id}`, undefined, b.token)).json;
    const sideA = va.me; const sideB = vb.me;
    assert.equal(vb.players[sideA].confirmed, true);
    assert.equal(vb.myPending, null);
    assert.ok(!JSON.stringify(vb).includes('"r1"'), 'actionId do oponente não aparece');
    assert.equal(vb.rounds.length, 0);
    // spectators never see pending choices
    const sp = (await call('GET', `/api/match/${id}/spectate`, undefined, b.token)).json;
    assert.equal(sp.myPending, null);
    // a third account cannot act in the match
    const c = await reg(call, 'iara');
    assert.equal((await call('POST', `/api/match/${id}/action`, { round: 1, slot: 0, energy: 1, actionId: 'zz1' }, c.token)).json.code, 'NOT_PARTICIPANT');
    // B forfeits → A wins; B (loser) never pays credits
    await call('POST', `/api/match/${id}/forfeit`, {}, b.token);
    const after = { a: (await call('GET', '/api/me', undefined, a.token)).json, b: (await call('GET', '/api/me', undefined, b.token)).json };
    assert.ok(after.b.inventory.credits >= credits.b, 'derrota ranqueada nunca custa créditos');
    // anti win-trading: forfeit before 2 rounds ⇒ no rewards and no rating change for anyone
    assert.equal(after.a.inventory.credits, credits.a);
    assert.equal(after.a.rating.mmr, 1000); assert.equal(after.b.rating.mmr, 1000);
    void sideB;
  } finally { await close(); }
});

test('decks salvos no servidor guardam só unidades próprias', async () => {
  const { call, close } = await boot();
  try {
    const a = await reg(call, 'joana'); const b = await reg(call, 'kaua');
    const ua = (await call('GET', '/api/me', undefined, a.token)).json.inventory.units;
    const ub = (await call('GET', '/api/me', undefined, b.token)).json.inventory.units;
    const r = await call('PUT', '/api/decks', { decks: [{ id: 'principal', name: 'Principal', unitIds: [...legalDeck(ua).slice(0, 7), ub[0].id] }] }, a.token);
    assert.equal(r.status, 200);
    assert.equal(r.json.decks[0].unitIds.length, 7);
    assert.equal(r.json.decks[0].report.ok, false);
    const full = await call('PUT', '/api/decks', { decks: [{ id: 'principal', name: 'Principal', unitIds: legalDeck(ua) }] }, a.token);
    assert.equal(full.json.decks[0].report.ok, true, JSON.stringify(full.json.decks[0].report.issues));
  } finally { await close(); }
});

test('limites: corpo grande, JSON inválido e limite de taxa', async () => {
  const { call, close } = await boot();
  try {
    const a = await reg(call, 'lara');
    const big = await call('PUT', '/api/decks', { decks: [{ name: 'x'.repeat(40_000) }] }, a.token);
    assert.equal(big.status, 413);
    const rl = new RateLimiter(2, 0, () => 0);
    assert.equal(rl.take('k'), true); assert.equal(rl.take('k'), true); assert.equal(rl.take('k'), false);
    let limited = false;
    for (let i = 0; i < 15; i++) { const r = await call('POST', '/api/auth/login', { username: 'lara', password: 'errada-123' }); if (r.status === 429) { limited = true; break; } }
    assert.ok(limited, 'login limitado por IP');
  } finally { await close(); }
});

test('Elo: soma constante e vitória sobe', () => {
  const [a, b] = eloUpdate(1000, 1000, 1);
  assert.equal(a + b, 2000); assert.ok(a > 1000);
});

test('concorrência: 20 compras paralelas da mesma oferta ⇒ exatamente uma venda; saldo nunca negativo', async () => {
  const { app, call, close } = await boot();
  try {
    const seller = await reg(call, 'mara');
    const buyers = await Promise.all(['nina', 'otto', 'paulo', 'quel'].map((u) => reg(call, u)));
    const { grantLevelReward } = await import('../../src/economy/inventory.ts');
    const { ctx } = await import('../../server/econ.ts');
    app.world.mutate((s) => { for (const b of buyers) for (let l = 2; l <= 10; l++) grantLevelReward(s, ctx, b.account.id, l); });
    const unit = app.world.myInventory(seller.account.id).units.find((u) => u.rarity !== 'mitico')!;
    const l = await call('POST', '/api/cmd', { name: 'market.list', idemKey: 'list-conc-0001', input: { item: { type: 'unit', id: unit.id }, price: 50 } }, seller.token);
    assert.equal(l.json.ok, true, JSON.stringify(l.json));
    const rs = await Promise.all(Array.from({ length: 20 }, (_, i) => call('POST', '/api/cmd', { name: 'market.buyNow', idemKey: `buy-conc-${String(i).padStart(4, '0')}`, input: { listingId: l.json.value.id, expectedPrice: 50 } }, buyers[i % 4].token)));
    assert.equal(rs.filter((r) => r.json.ok).length, 1);
    assert.equal(Object.values(app.world.state.units).filter((u) => u.id === unit.id).length, 1);
    assert.notEqual(app.world.state.units[unit.id].owner, seller.account.id);
    assert.deepEqual(fullInvariants(app.world.state), []);
  } finally { await close(); }
});

test('cronômetro do servidor: jogador ausente recebe jogada automática mínima; partida termina e liquida', async () => {
  let now = 1_000_000;
  const db = openDb(':memory:');
  const app = createApp(db, { clock: () => now });
  try {
    const { register } = await import('../../server/auth.ts');
    const acc = register(db, 'rui', 'senha-forte-1');
    app.world.onboard(acc.id, 'rui');
    const deck = legalDeck(app.world.myInventory(acc.id).units);
    let v = app.matches.startNpc(acc.id, deck, 'normal');
    for (let i = 0; i < 20 && !['ko', 'finished'].includes(v.status); i++) { now += 31_000; app.matches.tick(); v = app.matches.view(acc.id, v.matchId); }
    assert.ok(['ko', 'finished'].includes(v.status), v.status);
    assert.ok(v.players.p1.autoActions >= 1);
    assert.equal((db.prepare('SELECT settled FROM matches WHERE id = ?').get(v.matchId) as { settled: number }).settled, 1);
  } finally { app.stop(); db.close(); }
});

test('anti-farm: desistir de partida NPC não paga nada; teto diário de créditos NPC', async () => {
  let now = Date.UTC(2026, 11, 8, 12);
  const db = openDb(':memory:');
  const app = createApp(db, { clock: () => now });
  try {
    const { register } = await import('../../server/auth.ts');
    const { ECON_CONFIG } = await import('../../src/economy/tables.ts');
    const acc = register(db, 'sara', 'senha-forte-1');
    app.world.onboard(acc.id, 'sara');
    const deck = legalDeck(app.world.myInventory(acc.id).units);
    const credits = () => app.world.myInventory(acc.id).credits;
    const c0 = credits();
    for (let i = 0; i < 5; i++) { const v = app.matches.startNpc(acc.id, deck, 'facil'); app.matches.forfeit(acc.id, v.matchId); }
    assert.equal(credits(), c0, 'desistência não é fonte de créditos');
    let paid = 0;
    for (let i = 0; i < ECON_CONFIG.npcDailyCreditMatches + 3; i++) {
      let v = app.matches.startNpc(acc.id, deck, 'facil');
      const before = credits();
      for (let r = 0; r < 6 && !['ko', 'finished'].includes(v.status); r++) {
        v = app.matches.ready(acc.id, v.matchId);
        const slot = v.players.p1.hand.findIndex((f) => !f.used);
        v = app.matches.act(acc.id, v.matchId, { round: v.round, slot, energy: v.bounds.min, actionId: `x${r}` });
      }
      if (credits() > before) paid += 1;
      now += 60_000;
    }
    assert.ok(paid <= ECON_CONFIG.npcDailyCreditMatches, `pagas ${paid}`);
    now += 24 * 3600_000;
    let v = app.matches.startNpc(acc.id, deck, 'facil'); const before = credits();
    for (let r = 0; r < 6 && !['ko', 'finished'].includes(v.status); r++) { v = app.matches.ready(acc.id, v.matchId); const slot = v.players.p1.hand.findIndex((f) => !f.used); v = app.matches.act(acc.id, v.matchId, { round: v.round, slot, energy: v.bounds.min, actionId: `y${r}` }); }
    assert.ok(credits() > before, 'teto reinicia no dia seguinte (UTC)');
  } finally { app.stop(); db.close(); }
});

test('V5: réplica do cliente é redigida; carteira inicial 600 + relicário; venda remove unidade do deck; troca entre contas', async () => {
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'tais'); const b = await reg(call, 'ugo');
    const st = (await call('GET', '/api/state', undefined, a.token)).json.state;
    assert.equal(st.seed, 0); assert.deepEqual(st.rngLog, []); assert.deepEqual(st.processed, {});
    assert.deepEqual(Object.keys(st.balances), [`p:${a.account.id}`], 'só o próprio saldo');
    assert.equal(st.balances[`p:${a.account.id}`].credits, 600);
    assert.equal(Object.values(st.relics).length, 1);
    assert.ok(Object.values(st.units).every((u: any) => u.owner === a.account.id));
    // deck with a unit, then sell it → it disappears from the deck on read
    const units = Object.values(st.units) as any[];
    const deck = legalDeck(units);
    await call('PUT', '/api/decks', { decks: [{ id: 'd1', name: 'D1', unitIds: deck }] }, a.token);
    const sold = units.find((u) => u.id === deck[0])!;
    const l = await call('POST', '/api/cmd', { name: 'market.list', idemKey: 'v5-list-0001', input: { item: { type: 'unit', id: sold.id }, price: 9 } }, a.token);
    assert.equal(l.json.code, 'BAD_INPUT', 'preço mínimo 10');
    const l2 = await call('POST', '/api/cmd', { name: 'market.list', idemKey: 'v5-list-0002', input: { item: { type: 'unit', id: sold.id }, price: 50 } }, a.token);
    assert.equal(l2.json.ok, true);
    assert.equal((await call('GET', '/api/decks', undefined, a.token)).json.decks[0].report.ok, false, 'unidade anunciada não pode jogar');
    const buy = await call('POST', '/api/cmd', { name: 'market.buyNow', idemKey: 'v5-buy-0001', input: { listingId: l2.json.value.id, expectedPrice: 50 } }, b.token);
    assert.equal(buy.json.ok, true, JSON.stringify(buy.json));
    const d = (await call('GET', '/api/decks', undefined, a.token)).json.decks[0];
    assert.equal(d.unitIds.length, 7); assert.ok(!d.unitIds.includes(sold.id));
    assert.ok(Object.values(buy.json.state.units).some((u: any) => u.id === sold.id && u.owner === b.account.id));
    // direct trade a ↔ b
    const t = await call('POST', '/api/cmd', { name: 'trade.open', idemKey: 'v5-trade-0001', input: { withPlayer: b.account.id } }, a.token);
    assert.equal(t.json.ok, true, JSON.stringify(t.json));
    const ua = units.find((u) => u.id === deck[1])!.id; const ub = Object.values((await call('GET', '/api/state', undefined, b.token)).json.state.units).find((u: any) => u.id !== sold.id) as any;
    await call('POST', '/api/cmd', { name: 'trade.offer', idemKey: 'v5-off-a-001', input: { tradeId: t.json.value.id, units: [ua] } }, a.token);
    const ob = await call('POST', '/api/cmd', { name: 'trade.offer', idemKey: 'v5-off-b-001', input: { tradeId: t.json.value.id, units: [ub.id] } }, b.token);
    const ver = ob.json.value.version ?? ob.json.state.trades[t.json.value.id].version;
    await call('POST', '/api/cmd', { name: 'trade.confirm', idemKey: 'v5-cf-a-001', input: { tradeId: t.json.value.id, version: ver } }, a.token);
    const cb = await call('POST', '/api/cmd', { name: 'trade.confirm', idemKey: 'v5-cf-b-001', input: { tradeId: t.json.value.id, version: ver } }, b.token);
    assert.equal(cb.json.ok, true, JSON.stringify(cb.json));
    assert.equal(app.world.state.units[ua].owner, b.account.id); assert.equal(app.world.state.units[ub.id].owner, a.account.id);
    assert.deepEqual(fullInvariants(app.world.state), []);
  } finally { await close(); }
});

test('V5: tutorial concede 1 relicário comum uma única vez; liquidação devolvida ao cliente', async () => {
  const { app, call, close } = await boot();
  try {
    const a = await reg(call, 'vera');
    const deck = legalDeck(app.world.myInventory(a.account.id).units);
    for (let k = 0; k < 2; k++) {
      let v = (await call('POST', '/api/match/npc', { deck, difficulty: 'facil' }, a.token)).json;
      for (let r = 0; r < 8 && !['ko', 'finished'].includes(v.status); r++) {
        v = (await call('POST', `/api/match/${v.matchId}/ready`, {}, a.token)).json;
        if (['ko', 'finished'].includes(v.status)) break;
        v = (await call('POST', `/api/match/${v.matchId}/action`, { round: v.round, slot: v.players.p1.hand.findIndex((f: any) => !f.used), energy: v.bounds.min, actionId: `t${k}${r}` }, a.token)).json;
      }
      const st = (await call('GET', `/api/match/${v.matchId}/settlement`, undefined, a.token)).json.settlement;
      assert.ok(st && st.unitXp >= 12 && st.orgXp >= 15, JSON.stringify(st));
      if (k === 0) assert.ok(st.tutorialRelic); else assert.equal(st.tutorialRelic, undefined);
    }
    assert.equal(app.world.myInventory(a.account.id).relics.length, 2, 'inicial + tutorial');
  } finally { await close(); }
});
