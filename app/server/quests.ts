/**
 * V5 §5 server side: missions, login calendar and season-pass free track. Single writer of the `quests` player doc.
 * Progress comes ONLY from server-settled matches (Matches.settle → recordMatch, inside the settlement transaction)
 * and from server facts (owned units, valid decks, completed trades). Claims name a mission/level; the reward is read
 * from src/meta/quests.ts and paid through the economy faucet with a derived key ⇒ at most once per account.
 */
import { type Db, auditLog } from './db.ts';
import { ctx, type World } from './econ.ts';
import { getDoc, putDoc } from './players.ts';
import { grantQuestReward, grantLevelReward } from '../src/economy/inventory.ts';
import { levelFromXp } from '../src/meta/progression.ts';
import { seasonAt } from '../src/meta/seasons.ts';
import * as Q from '../src/meta/quests.ts';

export class QuestError extends Error { code: string; constructor(code: string, msg?: string) { super(msg ?? code); this.code = code; } }
const MSG: Record<string, string> = { NOT_FOUND: 'Missão inexistente.', NOT_DONE: 'Objetivo ainda não concluído.', ALREADY_CLAIMED: 'Recompensa já resgatada.', EXPIRED: 'Prazo de resgate encerrado (7 dias).' };

export class Quests {
  /** Counts valid decks of an account (wired by the HTTP layer, which owns deck validation). */
  onClaim?: (acc: string) => void;
  validDecks: (acc: string) => number = () => 0;
  private db: Db; private world: World; private clock: () => number;
  constructor(db: Db, world: World, clock: () => number) { this.db = db; this.world = world; this.clock = clock; }

  private season() { return Math.max(1, seasonAt(this.clock()).number); }
  bases(acc: string): string[] {
    const set = new Set<string>();
    for (const u of Object.values(this.world.state.units)) if (u.owner === acc && !u.destroyed && !u.characterId.startsWith('legado')) set.add(u.characterId);
    return [...set].sort();
  }
  facts(acc: string): Q.Facts {
    const s = this.world.state;
    const trades = s.sales.filter((x) => (x.seller === acc || x.buyer === acc) && !x.suspicious).length
      + Object.values(s.trades).filter((t) => t.status === 'done' && (t.a === acc || t.b === acc)).length;
    return { bases: this.bases(acc), winsTotal: getDoc(this.db, acc, 'progress').wins, decks: this.validDecks(acc), trades };
  }
  load(acc: string): Q.QuestDoc {
    const r = this.db.prepare("SELECT doc FROM player_docs WHERE account_id = ? AND kind = 'quests'").get(acc) as { doc: string } | undefined;
    const doc = r ? (JSON.parse(r.doc) as Q.QuestDoc) : Q.emptyQuestDoc(this.clock(), this.season());
    return Q.rollPeriods(doc, this.clock(), this.season(), this.bases(acc));
  }
  /** Caller must be inside a transaction when this is part of a larger unit of work. */
  save(acc: string, doc: Q.QuestDoc) { putDoc(this.db, acc, 'quests', doc); }

  view(acc: string) { const doc = this.load(acc); return Q.questView(doc, this.facts(acc), this.clock()); }

  /** Called by the match runtime inside its settlement transaction, for legitimate (non-aborted, non-forfeit) results only. */
  recordMatch(acc: string, ev: Q.MatchEvent) { const doc = this.load(acc); Q.recordMatch(doc, this.clock(), ev); this.save(acc, doc); }
  /** Campaign chapter completion (first time) — counts toward the permanent "sete campanhas". */
  recordCampaignRegion(acc: string) { const doc = this.load(acc); doc.totals.campaigns += 1; this.save(acc, doc); }

  /** One claim → one faucet call + doc update, atomically (world.mutate persists both in one transaction). */
  claim(acc: string, kind: unknown, input: { id?: unknown; day?: unknown; level?: unknown }) {
    const doc = this.load(acc);
    let key: string; let reward: Q.QReward; let memo: string; let mark: () => void;
    if (kind === 'mission') {
      const id = typeof input.id === 'string' ? input.id : '';
      const day = typeof input.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.day) ? input.day : undefined;
      const c = Q.checkClaim(doc, id, this.facts(acc), day);
      if ('error' in c) throw new QuestError(c.error, MSG[c.error]);
      reward = c.mission.reward; memo = `missão ${c.mission.label}`;
      key = c.mission.period === 'permanent' ? `ach:${c.mission.id}:${acc}` : `quest:${c.periodKey}:${c.mission.id}:${acc}`;
      mark = () => { if (c.box) c.box.claimed.push(c.mission.id); else doc.claimedPermanent.push(c.mission.id); };
    } else if (kind === 'login') {
      const c = Q.checkLoginClaim(doc, this.clock());
      if ('error' in c) throw new QuestError(c.error, 'Recompensa de hoje já resgatada.');
      reward = c.reward; memo = `calendário de login (dia ${c.step + 1})`;
      key = `login:${doc.login.claims}:${acc}`;
      mark = () => { doc.login.claims += 1; doc.login.lastDay = c.day; };
    } else if (kind === 'pass') {
      const level = Number.isSafeInteger(input.level) ? (input.level as number) : -1;
      const c = Q.checkPassClaim(doc, level);
      if ('error' in c) throw new QuestError(c.error, MSG[c.error]);
      reward = c.reward; memo = `passe T${doc.pass.season} nível ${level} (trilha gratuita)`;
      key = `pass:s${doc.pass.season}:${level}:${acc}`;
      mark = () => { doc.pass.claimed.push(level); };
    } else throw new QuestError('BAD_INPUT', 'Tipo de resgate inválido.');

    let prog: ReturnType<typeof getDoc<'progress'>> | undefined; const levelUps: number[] = [];
    const granted = this.world.mutate((s) => {
      const g = grantQuestReward(s, ctx, acc, key, { credits: reward.credits, essence: reward.essence, eclipseFrags: reward.eclipseFrags, relic: reward.relic }, memo);
      if (reward.orgXp) {
        prog = getDoc(this.db, acc, 'progress'); prog.orgXp += reward.orgXp;
        const lvl = levelFromXp(prog.orgXp).level;
        for (let l = prog.levelsGranted + 1; l <= lvl; l++) { grantLevelReward(s, ctx, acc, l); levelUps.push(l); }
        prog.levelsGranted = Math.max(prog.levelsGranted, lvl);
      }
      return g;
    }, () => {
      mark();
      if (reward.passXp) doc.pass.xp += reward.passXp;
      this.save(acc, doc);
      if (prog) putDoc(this.db, acc, 'progress', prog);
      auditLog(this.db, acc, 'quest.claim', { key, reward });
      if (kind === 'mission') this.onClaim?.(acc);
    });
    return { ...granted, orgXp: reward.orgXp ?? 0, passXp: reward.passXp ?? 0, levelUps };
  }
}
