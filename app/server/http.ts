/**
 * HTTP API (node:http, JSON). Same-origin behind the Vite proxy in dev. Not production (ADR 0010).
 * Every route: body size cap, rate limit, auth by Bearer token (except register/login/health), per-object ownership checks
 * in the domain modules, generic error bodies (no stack traces), security headers.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { type Db, auditLog, tx } from './db.ts';
import { AuthError, authenticate, login, logout, register, purgeExpiredSessions, type Account } from './auth.ts';
import { RateLimiter } from './ratelimit.ts';
import { World, CommandError } from './econ.ts';
import { Matches, MatchError } from './match.ts';
import { Quests, QuestError } from './quests.ts';
import { Clans, ClanError } from './clans.ts';
import { Tournaments, TournError } from './tournaments.ts';
import { getDoc, putDoc, rankOf, type Deck } from './players.ts';
import { levelFromXp } from '../src/meta/progression.ts';
import { campaignView } from '../src/meta/campaign.ts';
import { RULESET } from '../src/combat/content.ts';
import { MODES } from '../src/combat/modes.ts';
import { validateDeck } from '../src/combat/rules.ts';
import { EconError } from '../src/economy/types.ts';

const MAX_BODY = 32 * 1024;
class HttpError extends Error { status: number; code: string; constructor(status: number, code: string, msg?: string) { super(msg ?? code); this.status = status; this.code = code; } }

export interface AppOpts { clock?: () => number; tickMs?: number }
export function createApp(db: Db, opts: AppOpts = {}) {
  const clock = opts.clock ?? Date.now;
  const world = new World(db, clock);
  const matches = new Matches(db, world, clock);
  const quests = new Quests(db, world, clock);
  matches.quests = quests;
  const clans = new Clans(db, world, clock);
  matches.clans = clans;
  quests.onClaim = (a) => clans.onMissionClaim(a);
  const tournaments = new Tournaments(db, world, matches, clock);
  matches.tournaments = tournaments;
  const authLimiter = new RateLimiter(10, 10 / 60, clock);     // 10 burst, 10/min per IP
  const apiLimiter = new RateLimiter(40, 8, clock);             // per account
  const cmdLimiter = new RateLimiter(20, 4, clock);             // value-changing commands per account

  const readBody = (req: IncomingMessage) => new Promise<unknown>((resolve, reject) => {
    let size = 0; let over = false; const chunks: Buffer[] = [];
    // oversized bodies are drained (not buffered) and answered with 413; the connection is closed afterwards
    req.on('data', (c: Buffer) => { size += c.length; if (size > MAX_BODY) { over = true; chunks.length = 0; } else if (!over) chunks.push(c); });
    req.on('end', () => { if (over) return reject(new HttpError(413, 'TOO_LARGE', 'Requisição grande demais.')); if (!chunks.length) return resolve({}); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new HttpError(400, 'BAD_JSON')); } });
    req.on('error', reject);
  });
  /**
   * Client IP for auth rate limits. By default the socket address (cannot be spoofed). Behind known reverse proxies
   * (ADR 0012: Vercel rewrite → host load balancer) set RIFTBORN_PROXY_HOPS to the number of TRUSTED proxies: the
   * address is taken that many entries from the RIGHT of X-Forwarded-For, never the client-controlled leftmost one.
   */
  const hops = Math.max(0, Math.min(5, Number(process.env.RIFTBORN_PROXY_HOPS ?? 0) || 0));
  const ipOf = (req: IncomingMessage) => {
    const sock = req.socket.remoteAddress ?? 'unknown';
    const xff = req.headers['x-forwarded-for'];
    if (!hops || typeof xff !== 'string') return sock;
    const parts = xff.split(',').map((x) => x.trim()).filter(Boolean);
    return parts[parts.length - hops] ?? sock;
  };
  const bearer = (req: IncomingMessage) => { const h = req.headers.authorization; return typeof h === 'string' && h.startsWith('Bearer ') ? h.slice(7) : ''; };
  const needAuth = (req: IncomingMessage): Account => {
    const acc = authenticate(db, bearer(req));
    if (!apiLimiter.take(acc.id)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas requisições. Aguarde um instante.');
    return acc;
  };
  const body = (b: unknown) => (b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : {});

  function deckReport(acc: string, unitIds: unknown, modeId = 'imperial') {
    if (!Array.isArray(unitIds) || unitIds.length > 8 || unitIds.some((x) => typeof x !== 'string')) throw new HttpError(400, 'BAD_DECK');
    return validateDeck(unitIds as string[], matches.collectionOf(acc), MODES[modeId] ?? MODES.imperial, RULESET);
  }

  quests.validDecks = (acc) => getDoc(db, acc, 'decks').decks.filter((d) => d.unitIds.length && deckReport(acc, d.unitIds).ok).length;

  async function route(req: IncomingMessage, res: ServerResponse): Promise<unknown> {
    const url = new URL(req.url ?? '/', 'http://local');
    const path = url.pathname; const method = req.method ?? 'GET';
    if (path === '/api/health') return { ok: true, configVersion: world.state.configVersion, ruleset: RULESET.id, production: false };

    if (path === '/api/auth/register' && method === 'POST') {
      if (!authLimiter.take(`reg:${ipOf(req)}`, 2)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas tentativas. Aguarde.');
      const b = body(await readBody(req));
      const acc = register(db, b.username, b.password, b.displayName);
      const starter = world.onboard(acc.id, acc.displayName);
      auditLog(db, acc.id, 'account.onboard', { starter: starter.length });
      const s = login(db, b.username, b.password, ipOf(req));
      res.statusCode = 201;
      return { ...s, starter };
    }
    if (path === '/api/auth/login' && method === 'POST') {
      if (!authLimiter.take(`login:${ipOf(req)}`)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas tentativas. Aguarde.');
      const b = body(await readBody(req));
      return login(db, b.username, b.password, ipOf(req));
    }
    if (path === '/api/auth/logout' && method === 'POST') { const t = bearer(req); needAuth(req); logout(db, t); return { ok: true }; }

    const acc = needAuth(req);
    if (path === '/api/me' && method === 'GET') {
      const prog = getDoc(db, acc.id, 'progress');
      const rating = getDoc(db, acc.id, 'rating');
      return { account: acc, inventory: world.myInventory(acc.id), progress: { ...prog, level: levelFromXp(prog.orgXp) }, rating: { ...rating, rank: rankOf(rating.rp) }, activeMatch: matches.activeFor(acc.id)?.id ?? null, queue: matches.queueStatus(acc.id) };
    }
    if (path === '/api/market' && method === 'GET') return world.marketView();
    if (path === '/api/state' && method === 'GET') return { state: world.snapshotFor(acc.id), me: acc.id };
    if (path === '/api/players' && method === 'GET') {
      // trade partner lookup by exact username (no enumeration of all accounts)
      const u = url.searchParams.get('username') ?? '';
      const r = /^[a-zA-Z0-9_.-]{3,24}$/.test(u) ? db.prepare('SELECT id, display_name FROM accounts WHERE username = ?').get(u) as { id: string; display_name: string } | undefined : undefined;
      return r ? { id: r.id, name: r.display_name } : { id: null };
    }
    if (path === '/api/cmd' && method === 'POST') {
      if (!cmdLimiter.take(acc.id)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas operações. Aguarde.');
      const b = body(await readBody(req));
      const r = world.command(acc.id, b.name, b.idemKey, b.input);
      if (!r.ok) res.statusCode = r.code === 'UNEXPECTED' ? 500 : 409;
      // the caller's fresh replica travels with the answer (no second round-trip; never other players' private data)
      return { ...r, state: world.snapshotFor(acc.id) };
    }
    if (path === '/api/decks' && method === 'GET') {
      // V5 §1.2: units sold/traded/discarded drop out of decks automatically (ownership is re-checked on every read)
      const d = getDoc(db, acc.id, 'decks');
      const owned = new Set(matches.collectionOf(acc.id).map((u) => u.unitId));
      return { decks: d.decks.map((x) => { const unitIds = x.unitIds.filter((u) => owned.has(u)); return { ...x, unitIds, report: deckReport(acc.id, unitIds) }; }) };
    }
    if (path === '/api/decks' && method === 'PUT') {
      const b = body(await readBody(req));
      if (!Array.isArray(b.decks) || b.decks.length > 20) throw new HttpError(400, 'BAD_INPUT', 'Até 20 decks.');
      const decks: Deck[] = b.decks.map((x: unknown, i: number) => {
        const o = body(x);
        const name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 40) : `Deck ${i + 1}`;
        const id = typeof o.id === 'string' && /^[a-z0-9-]{1,40}$/.test(o.id) ? o.id : `deck-${i + 1}`;
        deckReport(acc.id, o.unitIds);   // type/shape validation
        // only owned units are stored; legality is reported, not enforced, so drafts can be saved
        const owned = new Set(matches.collectionOf(acc.id).map((u) => u.unitId));
        return { id, name, unitIds: (o.unitIds as string[]).filter((u) => owned.has(u)), updatedAt: clock() };
      });
      tx(db, () => putDoc(db, acc.id, 'decks', { decks }));
      return { decks: decks.map((x) => ({ ...x, report: deckReport(acc.id, x.unitIds) })) };
    }
    if (path === '/api/quests' && method === 'GET') return quests.view(acc.id);
    if (path === '/api/quests/claim' && method === 'POST') {
      if (!cmdLimiter.take(acc.id)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas operações. Aguarde.');
      const b = body(await readBody(req));
      const granted = quests.claim(acc.id, b.kind, { id: b.id, day: b.day, level: b.level });
      return { ok: true, granted, quests: quests.view(acc.id), state: world.snapshotFor(acc.id) };
    }
    if (path === '/api/clans' && method === 'GET') return { clans: clans.list(String(url.searchParams.get('q') ?? '').slice(0, 40)) };
    if (path === '/api/clan' && method === 'GET') return clans.mine(acc.id);
    if (path === '/api/clan/action' && method === 'POST') {
      if (!cmdLimiter.take(acc.id)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas operações. Aguarde.');
      const b = body(await readBody(req));
      const result = clans.act(acc.id, b.op, b);
      return { ok: true, result, clan: clans.mine(acc.id), state: b.op === 'mission.claim' ? world.snapshotFor(acc.id) : undefined };
    }
    if (path === '/api/tournaments' && method === 'GET') return { tournaments: tournaments.list(acc.id) };
    const tm = /^\/api\/tournaments\/(t_[0-9a-f-]{36})(\/(join|leave|checkin))?$/.exec(path);
    if (tm) {
      if (method === 'GET' && !tm[3]) return tournaments.view(acc.id, tm[1]);
      if (method === 'POST' && tm[3]) {
        if (!cmdLimiter.take(acc.id)) throw new HttpError(429, 'RATE_LIMITED', 'Muitas operações. Aguarde.');
        const b = body(await readBody(req));
        return tm[3] === 'join' ? tournaments.join(acc.id, tm[1], b.deck) : tm[3] === 'leave' ? tournaments.leave(acc.id, tm[1]) : tournaments.checkIn(acc.id, tm[1]);
      }
    }
    if (path === '/api/campaign' && method === 'GET') return campaignView(getDoc(db, acc.id, 'campaign'));
    if (path === '/api/campaign/start' && method === 'POST') { const b = body(await readBody(req)); return matches.startCampaign(acc.id, b.deck, b.encounter); }
    if (path === '/api/match/npc' && method === 'POST') { const b = body(await readBody(req)); return matches.startNpc(acc.id, b.deck, b.difficulty, b.mode); }
    if (path === '/api/match/queue') {
      if (method === 'POST') { const b = body(await readBody(req)); return matches.enqueue(acc.id, b.deck, b.kind, b.mode); }
      if (method === 'DELETE') { matches.leaveQueue(acc.id); return { ok: true }; }
      return matches.queueStatus(acc.id);
    }
    if (path === '/api/matches' && method === 'GET') return { matches: matches.history(acc.id) };
    if (path === '/api/ranking' && method === 'GET') {
      const rows = db.prepare("SELECT a.display_name AS name, d.doc FROM player_docs d JOIN accounts a ON a.id = d.account_id WHERE d.kind = 'rating'").all() as { name: string; doc: string }[];
      // public ladder: rank points and rank only (MMR stays hidden)
      return { ladder: 'ranqueada-imperial', entries: rows.map((r) => { const d = JSON.parse(r.doc); return { name: r.name, rp: d.rp ?? 0, rank: rankOf(d.rp), games: d.games, wins: d.wins }; }).filter((r) => r.games > 0).sort((a, b) => b.rp - a.rp).slice(0, 100) };
    }
    const mm = /^\/api\/match\/(m_[0-9a-f-]{36})(\/(action|forfeit|spectate|ready|settlement))?$/.exec(path);
    if (mm) {
      const [, id, , sub] = mm;
      if (!sub && method === 'GET') return matches.view(acc.id, id);
      if (sub === 'action' && method === 'POST') return matches.act(acc.id, id, await readBody(req));
      if (sub === 'forfeit' && method === 'POST') return matches.forfeit(acc.id, id);
      if (sub === 'spectate' && method === 'GET') return matches.spectate(id);
      if (sub === 'ready' && method === 'POST') return matches.ready(acc.id, id);
      if (sub === 'settlement' && method === 'GET') return { settlement: matches.settlementFor(acc.id, id) };
    }
    if (path === '/api/admin/audit' && method === 'GET') {
      if (acc.role !== 'admin') throw new HttpError(403, 'FORBIDDEN');
      auditLog(db, acc.id, 'admin.read_audit', {});
      return { entries: db.prepare('SELECT * FROM audit_log ORDER BY seq DESC LIMIT 200').all() };
    }
    throw new HttpError(404, 'NOT_FOUND');
  }

  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    try {
      const out = await route(req, res);
      res.end(JSON.stringify(out));
    } catch (e) {
      let status = 500, code = 'UNEXPECTED', message = 'Erro inesperado.';
      if (e instanceof HttpError) { status = e.status; code = e.code; message = e.message; }
      else if (e instanceof AuthError) { status = e.code === 'TAKEN' ? 409 : e.code === 'BAD_INPUT' ? 400 : 401; code = e.code; message = e.message; }
      else if (e instanceof MatchError || e instanceof QuestError || e instanceof ClanError || e instanceof TournError || e instanceof CommandError || e instanceof EconError) { status = 409; code = e.code; message = e.message; }
      else console.error('[http]', e);
      res.statusCode = status;
      if (status === 413) res.setHeader('Connection', 'close');
      res.end(JSON.stringify({ ok: false, code, message }));
    }
  });

  let timer: NodeJS.Timeout | undefined;
  const start = () => { timer = setInterval(() => { try { world.tick(); matches.tick(); tournaments.tick(); purgeExpiredSessions(db); authLimiter.sweep(); apiLimiter.sweep(); cmdLimiter.sweep(); } catch (e) { console.error('[tick]', e); } }, opts.tickMs ?? 1000); timer.unref(); };
  const stop = () => { if (timer) clearInterval(timer); };
  return { server, world, matches, quests, clans, tournaments, start, stop };
}
