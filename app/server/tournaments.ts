/**
 * V5 §6 tournaments on the server. Single writer of `tournaments`. The server always keeps one open tournament per size
 * (8 and 16); it starts when full. Each pairing is a best-of-3 series of real PvP games created by the match runtime.
 * Prizes (provisional) are paid through the economy faucet with derived keys, at most one prize per account per ISO week,
 * and only to players who played at least one real game.
 */
import { randomInt, randomUUID } from 'node:crypto';
import { type Db, tx, auditLog } from './db.ts';
import { ctx, type World } from './econ.ts';
import { getDoc, putDoc } from './players.ts';
import { MatchError, type Matches } from './match.ts';
import { grantQuestReward } from '../src/economy/inventory.ts';
import { weekKey } from '../src/meta/quests.ts';
import * as T from '../src/meta/tournament.ts';

export class TournError extends Error { code: string; constructor(code: string, msg?: string) { super(msg ?? code); this.code = code; } }
const MSG: Record<string, string> = {
  NOT_OPEN: 'As inscrições deste torneio estão fechadas.', FULL: 'Torneio cheio.', ALREADY_IN: 'Você já está inscrito.', NOT_IN: 'Você não está inscrito.',
  NOT_RUNNING: 'O torneio não está em andamento.', NO_SERIES: 'Você não tem confronto aberto agora.', SERIES_DONE: 'Confronto encerrado.', BAD_SIZE: 'Tamanho inválido.',
  IN_TOURNAMENT: 'Você já participa de outro torneio.', NOT_FOUND: 'Torneio não encontrado.', CONFLICT: 'Tente de novo.',
};
const fail = (code: string): never => { throw new TournError(code, MSG[code] ?? code); };

export class Tournaments {
  private db: Db; private world: World; private matches: Matches; private clock: () => number;
  constructor(db: Db, world: World, matches: Matches, clock: () => number) { this.db = db; this.world = world; this.matches = matches; this.clock = clock; }

  load(id: string): { doc: T.TournDoc; version: number } | null {
    const r = this.db.prepare('SELECT doc, version FROM tournaments WHERE id = ?').get(id) as { doc: string; version: number } | undefined;
    return r ? { doc: JSON.parse(r.doc) as T.TournDoc, version: r.version } : null;
  }
  /** Write inside a transaction owned by the caller (optimistic version). */
  private put(doc: T.TournDoc, version: number | null) {
    const now = this.clock();
    if (version === null) { this.db.prepare('INSERT INTO tournaments (id, size, status, doc, version, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)').run(doc.id, doc.size, doc.status, JSON.stringify(doc), now, now); return; }
    const r = this.db.prepare('UPDATE tournaments SET doc = ?, status = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?').run(JSON.stringify(doc), doc.status, now, doc.id, version);
    if (r.changes !== 1) fail('CONFLICT');
  }
  private ids(status: string) { return (this.db.prepare('SELECT id FROM tournaments WHERE status = ? ORDER BY created_at').all(status) as { id: string }[]).map((r) => r.id); }

  /** Keep one open tournament per size. */
  ensureOpen() {
    const open = this.ids('open').map((id) => this.load(id)!.doc);
    for (const size of T.TOURN.sizes) if (!open.some((t) => t.size === size)) tx(this.db, () => this.put(T.emptyTourn(`t_${randomUUID()}`, size, this.clock()), null));
  }
  private activeOf(acc: string) {
    for (const st of ['open', 'running']) for (const id of this.ids(st)) {
      const d = this.load(id)!.doc;
      if (d.players.some((p) => p.id === acc) && (d.status === 'open' || T.seriesOf(d, acc))) return d;
    }
    return null;
  }

  list(acc: string) {
    this.ensureOpen();
    const rows = (this.db.prepare("SELECT doc FROM tournaments WHERE status IN ('open', 'running') OR updated_at > ? ORDER BY created_at DESC LIMIT 30").all(this.clock() - 7 * 86_400_000) as { doc: string }[]).map((r) => JSON.parse(r.doc) as T.TournDoc);
    return rows.map((t) => ({ id: t.id, size: t.size, status: t.status, players: t.players.length, joined: t.players.some((p) => p.id === acc), createdAt: t.createdAt, finishedAt: t.finishedAt ?? null, champion: t.placements?.find((p) => p.place === 1) ? t.players.find((p) => p.id === t.placements!.find((x) => x.place === 1)!.acc)?.name ?? null : null }));
  }
  view(acc: string, id: string) { const t = this.load(id) ?? fail('NOT_FOUND'); return T.publicView(t.doc, acc); }

  join(acc: string, id: string, deck: unknown) {
    const cur = this.load(id) ?? fail('NOT_FOUND');
    if (this.activeOf(acc)) fail('IN_TOURNAMENT');
    const deckIds = this.matches.validateDeck(acc, deck, T.TOURN.mode);
    const name = (this.db.prepare('SELECT display_name FROM accounts WHERE id = ?').get(acc) as { display_name: string }).display_name;
    const mmr = getDoc(this.db, acc, 'rating').mmr;
    tx(this.db, () => {
      const t = this.load(id)!; const e = T.join(t.doc, { id: acc, name, deck: deckIds, mmr }); if (e) fail(e);
      if (t.doc.players.length === t.doc.size) {
        // seeds: MMR descending, ties broken by the server CSPRNG (never by the client)
        const order = t.doc.players.map((p) => ({ id: p.id, mmr: p.mmr, r: randomInt(0, 1 << 30) })).sort((a, b) => b.mmr - a.mmr || a.r - b.r).map((p) => p.id);
        T.start(t.doc, order, this.clock());
        auditLog(this.db, 'server', 'tournament.start', { id, size: t.doc.size });
      }
      this.put(t.doc, t.version);
    });
    void cur;
    auditLog(this.db, acc, 'tournament.join', { id });
    this.ensureOpen();
    return this.view(acc, id);
  }
  leave(acc: string, id: string) {
    tx(this.db, () => { const t = this.load(id) ?? fail('NOT_FOUND'); const e = T.leave(t.doc, acc); if (e) fail(e); this.put(t.doc, t.version); });
    return this.view(acc, id);
  }
  /** Check in for the next game of my series; the game starts when both players checked in. */
  checkIn(acc: string, id: string) {
    tx(this.db, () => { const t = this.load(id) ?? fail('NOT_FOUND'); const r = T.checkIn(t.doc, acc); if ('err' in r) fail(r.err); this.put(t.doc, t.version); });
    this.startReadyGames(id);
    return this.view(acc, id);
  }
  /** Start the game of every series where both players checked in and none is playing elsewhere. */
  private startReadyGames(id: string) {
    const t = this.load(id); if (!t || t.doc.status !== 'running') return;
    for (const s of Object.values(t.doc.series)) {
      if (s.done || s.current || !s.ready.includes(s.a) || !s.ready.includes(s.b)) continue;
      if (this.matches.activeFor(s.a) || this.matches.activeFor(s.b)) continue;   // retried on the next tick
      const pa = t.doc.players.find((p) => p.id === s.a)!, pb = t.doc.players.find((p) => p.id === s.b)!;
      try {
        // alternate who is p1 each game
        const [x, y] = s.games.length % 2 === 0 ? [pa, pb] : [pb, pa];
        s.current = this.matches.startTournamentGame(t.doc.id, x, y, T.TOURN.mode);
      } catch (e) {
        if (!(e instanceof MatchError) || e.code !== 'BAD_DECK') throw e;
        // a deck that is no longer valid (units sold): the owner loses the series
        for (const p of [pa, pb]) { try { this.matches.validateDeck(p.id, p.deck, T.TOURN.mode); } catch { T.forfeitSeries(t.doc, p.id, this.clock()); auditLog(this.db, p.id, 'tournament.deck_forfeit', { id }); break; } }
      }
    }
    tx(this.db, () => this.put(t.doc, t.version));
    if ((t.doc.status as string) === 'done') setImmediate(() => this.payPrizes(id));
  }

  /** Hook from match settlement (runs INSIDE the settlement transaction: no tx, no economy call here). */
  onGame(id: string, matchId: string, winner: string | null) {
    const t = this.load(id); if (!t) return;
    if (!T.recordGame(t.doc, matchId, winner, this.clock())) return;
    this.put(t.doc, t.version);
    if (t.doc.status === 'done') setImmediate(() => this.payPrizes(id));
  }

  /** Idempotent: each prize has a derived ledger key; weekly limit and "played a game" checked here. */
  payPrizes(id: string) {
    const t = this.load(id); if (!t || t.doc.status !== 'done') return;
    const doc = t.doc;
    if (!doc.prizes) {
      const wk = weekKey(doc.finishedAt ?? this.clock());
      doc.prizes = (doc.placements ?? []).map((p) => {
        const credits = T.TOURN.prizes[p.place];
        if (T.playedGames(doc, p.acc) === 0) return { acc: p.acc, place: p.place, credits: 0, paid: false, reason: 'Sem partidas jogadas (só W.O.): sem prêmio.' };
        const weeks = (getDoc(this.db, p.acc, 'tourn') as { prizeWeeks: string[] }).prizeWeeks;
        if (weeks.includes(wk)) return { acc: p.acc, place: p.place, credits: 0, paid: false, reason: 'Já recebeu um prêmio de torneio nesta semana.' };
        return { acc: p.acc, place: p.place, credits, paid: false };
      });
    }
    for (const pr of doc.prizes) {
      if (pr.paid || pr.credits <= 0) continue;
      const wk = weekKey(doc.finishedAt ?? this.clock());
      const key = `tourn:${doc.id}:${pr.place}:${pr.acc}`;
      // re-check the weekly limit right before paying (single-threaded: check + mutate cannot interleave)
      if ((getDoc(this.db, pr.acc, 'tourn') as { prizeWeeks: string[] }).prizeWeeks.includes(wk)) { pr.credits = 0; pr.reason = 'Já recebeu um prêmio de torneio nesta semana.'; continue; }
      this.world.mutate((s) => grantQuestReward(s, ctx, pr.acc, key, { credits: pr.credits }, `torneio (${pr.place}º lugar)`), () => {
        const tp = getDoc(this.db, pr.acc, 'tourn') as { prizeWeeks: string[] };
        if (!tp.prizeWeeks.includes(wk)) tp.prizeWeeks = [...tp.prizeWeeks, wk].slice(-20);
        putDoc(this.db, pr.acc, 'tourn', tp);
        pr.paid = true;
        const again = this.load(id)!; this.put(doc, again.version);
        auditLog(this.db, pr.acc, 'tournament.prize', { id, place: pr.place, credits: pr.credits });
      });
    }
    const again = this.load(id)!;
    if (JSON.stringify(again.doc.prizes) !== JSON.stringify(doc.prizes)) tx(this.db, () => this.put(doc, again.version));
  }

  /** Timer: W.O. for games not started in time, start games whose players are free again, pay pending prizes. */
  tick() {
    for (const id of this.ids('running')) {
      const t = this.load(id)!;
      const decided = T.walkovers(t.doc, this.clock());
      if (decided.length) { tx(this.db, () => this.put(t.doc, t.version)); for (const s of decided) auditLog(this.db, 'server', 'tournament.walkover', { id, series: s.key, winner: s.done?.winner, wo: s.done?.wo }); }
      this.startReadyGames(id);
    }
    for (const id of this.ids('done')) { const t = this.load(id)!; if (!t.doc.prizes || t.doc.prizes.some((p) => !p.paid && p.credits > 0)) this.payPrizes(id); }
  }
}
