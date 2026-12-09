import test from 'node:test';
import assert from 'node:assert/strict';
import { META_CONFIG } from '../../src/meta/config.ts';
import { seasonAt, eventPhase, castVote, tally, emptyNarrative, choose, claimUnique, type Vote } from '../../src/meta/seasons.ts';
import { xpToNext, levelFromXp, totalXpForLevel, rewardForLevel, pendingLevelRewards, unlocksAt, nextUnlock, refreshBank, consumeMission, markAttendance, dayIndex } from '../../src/meta/progression.ts';
import { rankOf, applyResult, seasonReset, leaderboard, makeBracket, reportMatch, champion, buildReplay, spectatorView } from '../../src/meta/ranked.ts';
import { passTiers, tierFromXp, emptyPass, claimTier, unlockPremium, validateShop, DEMO_SHOP, buyShopItem } from '../../src/meta/pass.ts';
import { createClan, invite, join, leave, kick, upsertRole, deleteRole, assignRole, transferLeadership, contribute, clanLevel, postChat, hideChat, searchClans, territoryAction, can, type Clan } from '../../src/meta/clans.ts';
import { createMatch, startRound } from '../../src/combat/match.ts';
import { playHeadless } from '../../src/combat/local.ts';
import { M, R, entry } from '../combat/helpers.ts';

const D = 86_400_000;
const at = (iso: string) => Date.parse(`${iso}T12:00:00Z`);

/* ---------------- 08 seasons / events / votes / narrative */
test('seasons: 90-day windows from the epoch, names rotate, pre-season before the epoch', () => {
  const s1 = seasonAt(at('2027-01-04'));
  assert.equal(s1.number, 1); assert.equal(s1.day, 1); assert.equal(s1.daysLeft, 89); assert.equal(s1.end, '2027-04-03');
  assert.equal(seasonAt(at('2027-04-04')).number, 2);
  assert.equal(seasonAt(at('2026-12-08')).name, 'Pré-temporada');
  assert.equal(seasonAt(Date.parse('2027-01-04T00:00:00Z') + 4 * 90 * D).name, META_CONFIG.seasons.names[0]);
});
test('events: phase futuro/ativo/encerrado (end day inclusive)', () => {
  const e = { start: '2027-02-01', end: '2027-02-07' };
  assert.equal(eventPhase(e, at('2027-01-31')), 'futuro');
  assert.equal(eventPhase(e, Date.parse('2027-02-07T23:00:00Z')), 'ativo');
  assert.equal(eventPhase(e, at('2027-02-08')), 'encerrado');
});
const V: Vote = { id: 'v1', question: 'q', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], opensAt: '2027-01-10', closesAt: '2027-01-20', note: '' };
test('votes: one vote per eligible player; closed, bad option and low level rejected; tally counts', () => {
  let book = { ballots: {} };
  const now = at('2027-01-12');
  assert.equal(castVote(book, V, 'p1', 'a', 2, now).error, 'NOT_ELIGIBLE');
  assert.equal(castVote(book, V, 'p1', 'z', 5, now).error, 'BAD_OPTION');
  assert.equal(castVote(book, V, 'p1', 'a', 5, at('2027-01-21')).error, 'CLOSED');
  book = castVote(book, V, 'p1', 'a', 5, now).book;
  assert.equal(castVote(book, V, 'p1', 'b', 5, now).error, 'ALREADY_VOTED');
  book = castVote(book, V, 'p2', 'b', 3, now).book;
  book = castVote(book, V, 'p3', 'a', 9, now).book;
  assert.deepEqual(tally(book, V).map((t) => t.votes), [2, 1]);
});
test('narrative: personal choice is fixed except in archive replay; unique rewards never re-granted', () => {
  let n = choose(emptyNarrative(), 's1', 'x');
  n = choose(n, 's1', 'y'); assert.equal(n.choices.s1, 'x');
  n = choose(n, 's1', 'y', true); assert.equal(n.choices.s1, 'y'); assert.deepEqual(n.seen, ['s1']);
  const c1 = claimUnique(n, 'story:s1'); assert.equal(c1.granted, true);
  assert.equal(claimUnique(c1.state, 'story:s1').granted, false);
});

/* ---------------- 09 progression / missions */
test('progression: V5 curve 100+40(n-1)+5(n-1)², monotonic; levelFromXp inverts totalXpForLevel; unlimited', () => {
  for (let l = 1; l < 300; l++) assert.ok(xpToNext(l + 1) >= xpToNext(l));
  assert.equal(xpToNext(1), 100); assert.equal(xpToNext(2), 145); assert.equal(xpToNext(11), 100 + 400 + 500);
  for (const l of [1, 2, 7, 25, 120, 500]) { const i = levelFromXp(totalXpForLevel(l)); assert.equal(i.level, l); assert.equal(i.xpInLevel, 0); }
  assert.equal(levelFromXp(totalXpForLevel(5) - 1).level, 4);
  assert.equal(levelFromXp(-50).level, 1);
  assert.equal(levelFromXp(totalXpForLevel(30)).prestige, 3);
});
test('progression: level rewards have stable idempotency keys and are listed once', () => {
  const r = rewardForLevel(10);
  assert.equal(r.key, 'prog:level:10'); assert.deepEqual(r.relics, ['raro'], 'V5: raro replaces comum'); assert.equal(r.prestigeTitle, 'Prestígio 1');
  assert.deepEqual(rewardForLevel(25).relics, ['comum']); assert.equal(rewardForLevel(7).credits, 100);
  const p = pendingLevelRewards(6, ['prog:level:3']);
  assert.deepEqual(p.map((x) => x.level), [2, 4, 5, 6]);
  assert.equal(new Set(p.map((x) => x.key)).size, p.length);
});
test('progression: unlocks are features only, ordered', () => {
  assert.deepEqual(unlocksAt(1).map((u) => u.id), ['arena']);
  assert.equal(nextUnlock(5)?.id, 'clas');
  assert.equal(nextUnlock(99), undefined);
});
test('missions: accumulate during absence up to the cap, never lost; attendance is cumulative', () => {
  const t0 = at('2027-01-04');
  let b = refreshBank({ lastDay: -1, banked: 0 }, t0); assert.equal(b.banked, 3);
  b = consumeMission(b).bank; assert.equal(b.banked, 2);
  b = refreshBank(b, t0 + 2 * D); assert.equal(b.banked, 8);
  b = refreshBank(b, t0 + 30 * D); assert.equal(b.banked, META_CONFIG.missions.dailyPerDay * META_CONFIG.missions.bankMaxDays);
  b = refreshBank(b, t0 + 30 * D); assert.equal(b.banked, 21, 'same-day refresh adds nothing');
  let e = { bank: { lastDay: 0, banked: 0 }, ok: true }; e = consumeMission(e.bank); assert.equal(e.ok, false);
  let days = markAttendance([], t0); days = markAttendance(days, t0 + 1000); days = markAttendance(days, t0 + 5 * D);
  assert.deepEqual(days, [dayIndex(t0), dayIndex(t0) + 5]);
});

/* ---------------- 10 ranked / tournaments / replays */
test('ranked: tiers and divisions, Mestre/Lenda continuous, Desafiante only with a top position', () => {
  assert.equal(rankOf(0).label, 'Escória IV');
  assert.equal(rankOf(399).label, 'Escória I');
  assert.equal(rankOf(400).label, 'Iniciante IV');
  assert.equal(rankOf(1999).label, 'Superior I');
  assert.equal(rankOf(2000).tier, 'mestre');
  assert.equal(rankOf(2600).tier, 'lenda');
  assert.equal(rankOf(3000, 1).tier, 'desafiante');
  assert.equal(rankOf(3000, 101).tier, 'lenda');
  assert.equal(rankOf(1500, 1).tier, 'avancado', 'position alone never grants Desafiante');
});
test('ranked: win gains, loss loses, floor 0, underdog gains more; season reset halves toward the start', () => {
  const me = { mmr: 1000, points: 10 };
  const w = applyResult(me, { mmr: 1000, points: 0 }, true); assert.ok(w.delta > 0 && w.mmr > 1000);
  const l = applyResult(me, { mmr: 1000, points: 0 }, false); assert.equal(l.points, 0); assert.equal(l.delta, -10);
  const up = applyResult(me, { mmr: 1400, points: 0 }, true), down = applyResult(me, { mmr: 600, points: 0 }, true);
  assert.ok(up.delta > down.delta);
  assert.deepEqual(seasonReset({ mmr: 1400, points: 2700 }), { mmr: 1200, points: 1350 });
});
test('ranked: leaderboard positions; Desafiante counted among Lenda only', () => {
  const lb = leaderboard([{ id: 'a', points: 2700 }, { id: 'b', points: 2000 }, { id: 'c', points: 3100 }]);
  assert.deepEqual(lb.map((x) => [x.id, x.rank.tier]), [['c', 'desafiante'], ['a', 'desafiante'], ['b', 'mestre']]);
});
test('tournament: standard seeding with byes, results propagate, champion; invalid/double report rejected', () => {
  let b = makeBracket(['s1', 's2', 's3', 's4', 's5', 's6']);
  assert.equal(b.size, 8); assert.equal(b.rounds.length, 3);
  assert.deepEqual(b.rounds[0].map((m) => [m.a, m.b]), [['s1', null], ['s4', 's5'], ['s2', null], ['s3', 's6']]);
  assert.equal(b.rounds[1][0].a, 's1');
  assert.throws(() => reportMatch(b, 1, 0, 's1'), /inválido/);
  assert.throws(() => reportMatch(b, 0, 1, 's9'), /inválido/);
  b = reportMatch(b, 0, 1, 's5'); assert.throws(() => reportMatch(b, 0, 1, 's4'), /já registrada/);
  b = reportMatch(b, 0, 3, 's3');
  b = reportMatch(b, 1, 0, 's5'); b = reportMatch(b, 1, 1, 's2');
  assert.equal(champion(b), null);
  b = reportMatch(b, 2, 0, 's2'); assert.equal(champion(b), 's2');
});
test('replay: refused during the match; after the end it has seed + all rounds; spectator never sees a pending choice', () => {
  const live = startRound(createMatch({ matchId: 'mx', seed: 5, mode: M, ruleset: R, p1: entry('a'), p2: entry('b') }), 0);
  assert.throws(() => buildReplay(live), /após o fim/);
  const withPending = { ...live, pending: { p1: { slot: 1, energy: 4, actionId: 'x', at: 0, auto: false }, p2: null } } as unknown as typeof live;
  const sv = spectatorView(withPending) as Record<string, unknown>;
  assert.equal('myPending' in sv, false); assert.equal(sv.seed, undefined);
  assert.deepEqual(sv.confirmed, { p1: true, p2: false });
  assert.equal(JSON.stringify(sv).includes('"energy":4,'), false);
  const done = playHeadless({ matchId: 'my', seed: 9, mode: M, ruleset: R, p1: entry('a'), p2: entry('b'), npc: { p1: { difficulty: 'normal', personality: 'equilibrada', seed: 1 }, p2: { difficulty: 'normal', personality: 'equilibrada', seed: 2 } } });
  const rp = buildReplay(done);
  assert.equal(rp.seed, 9); assert.equal(rp.rounds.length, done.rounds.length); assert.ok(rp.rounds.length >= 1); assert.ok(rp.result);
});

/* ---------------- 11 pass / shop */
test('pass: 30 tiers, premium track cosmetic only, never relics or power', () => {
  const t = passTiers(1); assert.equal(t.length, META_CONFIG.pass.tiers);
  for (const x of t) { assert.notEqual(x.premium?.kind, 'credits'); assert.ok(!/relic|relicário/i.test(JSON.stringify(x))); }
  assert.equal(tierFromXp(399), 0); assert.equal(tierFromXp(400), 1); assert.equal(tierFromXp(1e9), 30);
});
test('pass: claims are idempotent, locked above the reached tier, premium needs premium; premium cannot be bought', () => {
  let s = { ...emptyPass(1), xp: 800 };
  assert.deepEqual(claimTier(s, 3, 'free'), { ok: false, error: 'LOCKED' });
  assert.deepEqual(claimTier(s, 1, 'premium'), { ok: false, error: 'NO_PREMIUM' });
  assert.deepEqual(claimTier(s, 2, 'free'), { ok: false, error: 'EMPTY' });
  const c = claimTier(s, 1, 'free'); assert.ok(c.ok); if (c.ok) { assert.equal(c.key, 'pass:s1:free:1'); s = c.state; }
  assert.deepEqual(claimTier(s, 1, 'free'), { ok: false, error: 'ALREADY' });
  assert.deepEqual(unlockPremium(s), { ok: false, error: 'PAYMENTS_DISABLED' });
  assert.equal(META_CONFIG.monetization.paymentsEnabled, false);
});
test('shop: demo catalogue passes validation; random paid / competitive / non-cosmetic items are flagged; purchases disabled', () => {
  assert.deepEqual(validateShop(DEMO_SHOP), []);
  const bad = validateShop([
    { id: 'box', kind: 'cosmetic', label: '', price: { currency: 'premium', amount: 1 }, random: true, competitive: false },
    { id: 'relic', kind: 'cosmetic', label: '', price: { currency: 'premium', amount: 1 }, random: false, competitive: true },
    { id: 'pow', kind: 'boost' as never, label: '', price: { currency: 'credits', amount: 1 }, random: false, competitive: false },
  ]);
  assert.deepEqual(bad.map((x) => x.problem), ['RANDOM_PAID', 'COMPETITIVE', 'NON_COSMETIC']);
  assert.deepEqual(buyShopItem('frame-eclipse-ink'), { ok: false, error: 'PAYMENTS_DISABLED' });
});

/* ---------------- 12 clans */
const mk = (): Clan => { const r = createClan('c1', 'Lâminas do Eclipse', 'LDE', { id: 'L', name: 'Líder' }, 0); assert.ok(r.ok); return (r as { clan: Clan }).clan; };
const must = (r: ReturnType<typeof join>): Clan => { if (!r.ok) assert.fail(r.error); return r.clan; };
test('clans: name/tag validation', () => {
  assert.deepEqual(createClan('x', 'ab', 'TAG', { id: 'a', name: 'a' }, 0), { ok: false, error: 'BAD_NAME' });
  assert.deepEqual(createClan('x', 'Bom nome', 'tag', { id: 'a', name: 'a' }, 0), { ok: false, error: 'BAD_TAG' });
  assert.deepEqual(createClan('x', 'http://spam.example', 'TAG', { id: 'a', name: 'a' }, 0), { ok: false, error: 'BAD_NAME' });
});
test('clans: invite-only join, max 50 members, ban blocks rejoin, leader must transfer before leaving', () => {
  let c = mk();
  assert.deepEqual(join(c, { id: 'x', name: 'x' }, 1), { ok: false, error: 'NOT_INVITED' });
  c = { ...c, open: true };
  for (let i = 0; c.members.length < 50; i++) c = must(join(c, { id: `m${i}`, name: `m${i}` }, 1));
  assert.deepEqual(join(c, { id: 'late', name: 'late' }, 1), { ok: false, error: 'FULL' });
  assert.deepEqual(join(c, { id: 'm0', name: 'm0' }, 1), { ok: false, error: 'ALREADY_MEMBER' });
  c = must(kick(c, 'L', 'm0', true));
  assert.deepEqual(join(c, { id: 'm0', name: 'm0' }, 1), { ok: false, error: 'BANNED' });
  assert.deepEqual(leave(c, 'L'), { ok: false, error: 'LEADER_MUST_TRANSFER' });
  c = must(transferLeadership(c, 'L', 'm1'));
  assert.ok(can(c, 'm1', 'disband')); c = must(leave(c, 'L'));
  assert.equal(c.members.some((m) => m.playerId === 'L'), false);
});
test('clans: custom roles with permissions; nobody acts above their authority or grants perms they lack', () => {
  let c = { ...mk(), open: true };
  for (const p of ['o', 'a', 'b']) c = must(join(c, { id: p, name: p }, 1));
  c = must(assignRole(c, 'L', 'o', 'officer'));
  assert.deepEqual(kick(c, 'a', 'b'), { ok: false, error: 'FORBIDDEN' });
  assert.deepEqual(kick(c, 'o', 'L'), { ok: false, error: 'OUTRANKED' });
  c = must(upsertRole(c, 'L', { id: 'recruiter', name: 'Recrutador', rank: 5, perms: ['invite'] }));
  c = must(assignRole(c, 'o', 'a', 'recruiter'));
  assert.ok(can(c, 'a', 'invite')); assert.equal(can(c, 'a', 'kick'), false);
  assert.deepEqual(upsertRole(c, 'L', { id: 'boss', name: 'Chefe', rank: 0, perms: [] }), { ok: false, error: 'OUTRANKED' });
  assert.deepEqual(upsertRole(c, 'o', { id: 'z', name: 'Zelador', rank: 4, perms: [] }), { ok: false, error: 'FORBIDDEN' }, 'officer lacks editRoles');
  assert.deepEqual(assignRole(c, 'o', 'b', 'leader'), { ok: false, error: 'FORBIDDEN' });
  assert.deepEqual(deleteRole(c, 'L', 'recruiter'), { ok: false, error: 'ROLE_IN_USE' });
  c = must(assignRole(c, 'L', 'a', 'member')); c = must(deleteRole(c, 'L', 'recruiter'));
  assert.equal(c.roles.some((r) => r.id === 'recruiter'), false);
  c = must(invite(c, 'o', 'newbie')); assert.ok(c.invites.includes('newbie'));
});
test('clans: contribution XP and level, chat limits and moderation, search, territories disabled', () => {
  let c = { ...mk(), open: true }; c = must(join(c, { id: 'a', name: 'a' }, 1));
  c = must(contribute(c, 'a', 1500.7)); c = must(contribute(c, 'L', -50));
  assert.equal(c.xp, 1500); assert.equal(clanLevel(c), 2);
  assert.deepEqual(contribute(c, 'nobody', 5), { ok: false, error: 'NOT_MEMBER' });
  assert.deepEqual(postChat(c, 'a', 'x'.repeat(281), 1), { ok: false, error: 'BAD_TEXT' });
  assert.deepEqual(postChat(c, 'a', 'veja www.golpe.example', 1), { ok: false, error: 'BAD_TEXT' });
  c = must(postChat(c, 'a', 'boa partida', 1));
  assert.deepEqual(hideChat(c, 'a', 1), { ok: false, error: 'FORBIDDEN' });
  c = must(hideChat(c, 'L', 1)); assert.equal(c.chat[0].hidden, true);
  const other = { ...mk(), id: 'c2', name: 'Corvos', tag: 'CRV', xp: 9000 };
  assert.deepEqual(searchClans([c, other], '').map((x) => x.id), ['c2', 'c1']);
  assert.deepEqual(searchClans([c, other], 'lde').map((x) => x.id), ['c1']);
  assert.deepEqual(territoryAction(c), { ok: false, error: 'FEATURE_DISABLED' });
  assert.deepEqual(META_CONFIG.clans.flags, { territories: false, wars: false, alliances: false, diplomacy: false });
});

test('ladder sim: deterministic per seed; rank tracks hidden skill (Spearman > 0.8); shares sum to 1', async () => {
  const { runLadder } = await import('../../src/meta/ladderSim.ts');
  const o = { seed: 7, players: 200, matchesPerSeason: 60, seasons: 1, skillSd: 200 };
  const a = runLadder(o), b = runLadder(o);
  assert.deepEqual(a, b);
  assert.ok(a.spearman > 0.8, `spearman ${a.spearman}`);
  assert.ok(Math.abs(Object.values(a.tierShare).reduce((x, y) => x + y, 0) - 1) < 1e-9);
});
