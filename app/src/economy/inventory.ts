/**
 * AUTHORITATIVE INVENTORY COMMANDS: relics, units, IVs, cosmetics, Oficina (activation / 3-fragment transform /
 * disenchant), equip, bound editions, discard. All commands go through `op()` (idempotent + atomic + audited).
 */
import type { AcqSource, Asset, CompRarity, CosmeticItem, CosmeticKind, CosmeticRelicTier, EconState, PlayerId, Provenance, RelicItem, RelicTier, Reward, Unit } from './types.ts';
import { EconError } from './types.ts';
import type { Catalog } from './catalog.ts';
import { rewardForLevel } from '../meta/progression.ts';
import { passTiers } from '../meta/pass.ts';
import { burn, draw, mint, newId, op, P, requirePlayer, balance, transfer, BURN } from './ledger.ts';
import { regionAvailability, rarityIndex, type EconConfig } from './tables.ts';
import { isPerfect, isZero, ivPct, rollCosmeticRelic, rollIVs, rollRecruitRelic, rollTransform, type Draw, type RewardSpec } from './generate.ts';

export interface Ctx { cfg: EconConfig; cat: Catalog }
const fp = (...a: unknown[]) => JSON.stringify(a);
const D = (s: EconState): Draw => (range, context) => draw(s, range, context);

export function registerPlayer(s: EconState, id: PlayerId, name: string, kind: 'human' | 'bot' = 'human', linkGroup?: string) {
  if (!s.players[id]) s.players[id] = { id, name, kind, linkGroup };
}
const charDef = (ctx: Ctx, id: string) => { const c = ctx.cat.characters.find((x) => x.id === id); if (!c) throw new EconError('NOT_FOUND', id); return c; };
export const skinDef = (ctx: Ctx, id: string) => { const d = ctx.cat.skins.find((x) => x.id === id); if (!d) throw new EconError('NOT_FOUND', id); return d; };
const hist = (s: EconState, kind: string, text: string, extra: Partial<{ from: string; to: string; ref: string }> = {}) => ({ at: s.now, kind, text, ...extra });

/* ------------------------------------------------------------------ units */
export function createUnit(s: EconState, ctx: Ctx, owner: PlayerId, spec: Extract<RewardSpec, { t: 'unit' }>, source: AcqSource, ref: { relicId?: string; tableVersion?: string }): Unit {
  const c = charDef(ctx, spec.characterId);
  if (c.status !== 'lancado') throw new EconError('NOT_RELEASED', c.id);
  const serial = (s.serials[c.id] = (s.serials[c.id] ?? 0) + 1);
  const u: Unit = {
    id: newId(s, 'u'), characterId: c.id, rarity: c.rarity, owner, iv: spec.iv, serial, patternSeed: spec.patternSeed, finishId: spec.finishId,
    level: 1, training: 0, mastery: 0, createdAt: s.now, source, tableVersion: ref.tableVersion, relicId: ref.relicId, locks: [],
    history: [hist(s, 'emissao', `Emitida (#${serial}) via ${source}`, { to: owner, ref: ref.relicId })], owners: [{ player: owner, from: s.now }],
  };
  s.units[u.id] = u;
  return u;
}
function createCosmetic(s: EconState, owner: PlayerId, kind: CosmeticKind, defId: string, provenance: Provenance, source: AcqSource, ref?: string): CosmeticItem {
  const it: CosmeticItem = { id: newId(s, 'c'), kind, defId, owner, provenance, locks: [], createdAt: s.now, source, history: [hist(s, 'emissao', `Obtido via ${source}`, { to: owner, ref })] };
  s.cosmetics[it.id] = it;
  return it;
}
const essenceAsset = (prov: Provenance): Asset => (prov === 'premium' ? 'essence-premium' : 'essence');

/** Turns generated specs into owned value. Units, fragments and resources go to separate, non-interchangeable stores. */
/** Did the player ever hold a unit of this character (owned now, sold, traded or discarded)? Presentation flag only. */
const everHeld = (s: EconState, player: PlayerId, characterId: string) => Object.values(s.units).some((u) => u.characterId === characterId && u.owners.some((o) => o.player === player));

function materialize(s: EconState, ctx: Ctx, player: PlayerId, specs: RewardSpec[], opKey: string, source: AcqSource, prov: Provenance, ref: { relicId?: string; tableVersion?: string }): Reward[] {
  const out: Reward[] = [];
  for (const sp of specs) {
    switch (sp.t) {
      case 'unit': {
        const isNew = !everHeld(s, player, sp.characterId);
        const u = createUnit(s, ctx, player, sp, source, ref);
        out.push({ t: 'unit', unitId: u.id, characterId: u.characterId, rarity: sp.rarity, perfect: isPerfect(u.iv), zero: isZero(u.iv), ivPct: ivPct(u.iv), isNew });
        break;
      }
      case 'charFragments': mint(s, opKey, player, `charFrag:${sp.characterId}`, sp.amount, 'fragmentos de personagem'); out.push(sp); break;
      case 'credits':
        // Credits from a premium-provenance source would be indirect conversion: refuse by construction.
        if (prov === 'premium') throw new EconError('PREMIUM_TAINT', 'origem premium não pode gerar créditos');
        mint(s, opKey, player, 'credits', sp.amount, 'créditos de relicário'); out.push(sp); break;
      case 'relicFragments': mint(s, opKey, player, `relicFrag:${sp.key}`, sp.amount, 'fragmento de relicário'); out.push(sp); break;
      case 'essence': mint(s, opKey, player, essenceAsset(prov), sp.amount, 'essência cosmética'); out.push(sp); break;
      case 'skinFragment': { const it = createCosmetic(s, player, 'skinFragment', sp.skinId, prov, source, ref.relicId); out.push({ t: 'skinFragment', itemId: it.id, defId: sp.skinId }); break; }
      case 'skin': { const it = createCosmetic(s, player, 'skin', sp.skinId, prov, source, ref.relicId); out.push({ t: 'skin', itemId: it.id, defId: sp.skinId }); break; }
      case 'cosmetic': { const it = createCosmetic(s, player, sp.kind, sp.defId, prov, source, ref.relicId); out.push({ t: 'cosmetic', itemId: it.id, kind: sp.kind, defId: sp.defId }); break; }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ relics */
/** Server-side grant (PvE, PvP, missions, events, achievements, campaign, bosses, progression). No keys exist. */
export function grantRelic(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, kind: 'recrutamento' | 'cosmetico', tier: RelicTier | CosmeticRelicTier, source: AcqSource, region?: string): RelicItem {
  return op(s, opKey, fp('grantRelic', player, kind, tier, source, region), 'relic.grant', player, (d) => {
    requirePlayer(d, player);
    if (source === 'loja-premium') throw new EconError('NOT_PURCHASABLE', 'relicários não são vendidos por moeda premium/dinheiro');
    if (kind === 'cosmetico' && !Object.hasOwn(ctx.cfg.cosmeticRelics, tier)) throw new EconError('BAD_INPUT', 'tier cosmético');
    if (kind === 'recrutamento' && !Object.hasOwn(ctx.cfg.relics, tier)) throw new EconError('BAD_INPUT', 'tier');
    if (region) { if (kind !== 'recrutamento') throw new EconError('BAD_INPUT', 'região só em recrutamento'); const a = regionAvailability(ctx.cat, region); if (!a.ok) throw new EconError('NO_ELIGIBLE', a.reason); }
    const r: RelicItem = { id: newId(d, 'r'), kind, tier, region, owner: player, source, provenance: 'free', createdAt: d.now };
    d.relics[r.id] = r;
    return r;
  });
}

/**
 * Organization level reward (GDD §09). Faucet with source `progressao`. The AMOUNTS are recomputed here from the pure
 * progression table (never taken from the caller) and the idempotency key is derived from (player, level), so a level
 * pays out at most once and cannot be inflated. In production the LEVEL itself must come from the server's own XP
 * record; in this demo it comes from the local rewards store (not secure — see riftborn-bloco-d.md, finding D-S2).
 */
export function grantLevelReward(s: EconState, ctx: Ctx, player: PlayerId, level: number) {
  const key = `prog:level:${level}:${player}`;
  return op(s, key, fp('levelReward', player, level), 'progression.level', player, (d) => {
    requirePlayer(d, player);
    if (!Number.isInteger(level) || level < 2 || level > 100_000) throw new EconError('BAD_INPUT', 'nível');
    const { credits, relics } = rewardForLevel(level);
    if (relics.some((t) => !Object.hasOwn(ctx.cfg.relics, t))) throw new EconError('BAD_INPUT', 'tier');
    if (credits) mint(d, key, player, 'credits', credits, `nível ${level} da organização`);
    const items = relics.map((tier) => { const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier, owner: player, source: 'progressao', provenance: 'free', createdAt: d.now }; d.relics[r.id] = r; return r.id; });
    return { level, credits, relicIds: items };
  });
}

/** Season-pass FREE-track credits (GDD §11). Amount read from the pass table; derived key per (player, season, tier). Premium never pays credits. */
export function grantPassCredits(s: EconState, player: PlayerId, season: number, tier: number) {
  const key = `pass:s${season}:free:${tier}:${player}`;
  return op(s, key, fp('passCredits', player, season, tier), 'pass.free', player, (d) => {
    requirePlayer(d, player);
    if (![season, tier].every(Number.isInteger) || season < 1 || season > 1000) throw new EconError('BAD_INPUT', 'temporada');
    const rw = passTiers(season)[tier - 1]?.free;
    if (!rw || rw.kind !== 'credits' || !rw.amount) throw new EconError('BAD_INPUT', 'nível do passe sem créditos');
    mint(d, key, player, 'credits', rw.amount, `passe T${season} nível ${tier}`);
    return { season, tier, amount: rw.amount };
  });
}

/**
 * V5 §4–5 faucet for missions, login calendar, season pass and campaign. Called ONLY by the server with a reward read
 * from the versioned tables in src/meta/quests.ts / campaign.ts (never from the client) and a key DERIVED from
 * (kind, period, mission, player), so each reward pays at most once. Hard bounds guard against a table typo.
 */
export interface QuestGrant { credits?: number; essence?: number; eclipseFrags?: number; relic?: RelicTier }
const QUEST_SOURCES = { quest: 'missao', login: 'missao', pass: 'progressao', ach: 'conquista', camp: 'campanha', clan: 'missao', tourn: 'evento' } as const;
export function grantQuestReward(s: EconState, ctx: Ctx, player: PlayerId, key: string, reward: QuestGrant, memo: string) {
  const kind = key.split(':')[0] as keyof typeof QUEST_SOURCES;
  if (!Object.hasOwn(QUEST_SOURCES, kind) || !key.endsWith(`:${player}`)) throw new EconError('BAD_INPUT', 'chave de recompensa');
  return op(s, key, fp('questReward', player, key, reward), 'quest.reward', player, (d) => {
    requirePlayer(d, player);
    const within = (v: number | undefined, max: number) => v === undefined || (Number.isSafeInteger(v) && v > 0 && v <= max);
    if (!within(reward.credits, 2000) || !within(reward.essence, 200) || !within(reward.eclipseFrags, 50)) throw new EconError('BAD_INPUT', 'valor de recompensa');
    if (reward.relic && !Object.hasOwn(ctx.cfg.relics, reward.relic)) throw new EconError('BAD_INPUT', 'tier');
    if (reward.credits) mint(d, key, player, 'credits', reward.credits, memo);
    if (reward.essence) mint(d, key, player, 'essence', reward.essence, memo);
    if (reward.eclipseFrags) mint(d, key, player, 'relicFrag:eclipse', reward.eclipseFrags, memo);
    let relicId: string | undefined;
    if (reward.relic) { const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier: reward.relic, owner: player, source: QUEST_SOURCES[kind], provenance: 'free', createdAt: d.now }; d.relics[r.id] = r; relicId = r.id; }
    return { key, ...reward, relicId };
  });
}

/** Purchase with FREE credits only. Eclipse and cosmetic relics are never sold. */
export function buyRelic(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, tier: RelicTier, region?: string): RelicItem {
  return op(s, opKey, fp('buyRelic', player, tier, region), 'relic.buy', player, (d) => {
    requirePlayer(d, player);
    const price = ctx.cfg.relics[tier]?.priceCredits;
    if (price == null) throw new EconError('NOT_PURCHASABLE', 'este relicário não é vendido');
    if (region) { const a = regionAvailability(ctx.cat, region); if (!a.ok) throw new EconError('NO_ELIGIBLE', a.reason); }
    burn(d, opKey, player, 'credits', price, `compra ${tier}`);
    const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier, region, owner: player, source: 'compra-creditos', provenance: 'free', createdAt: d.now };
    d.relics[r.id] = r;
    return r;
  });
}

export function craftEclipseRelic(s: EconState, ctx: Ctx, opKey: string, player: PlayerId): RelicItem {
  return op(s, opKey, fp('craftEclipse', player), 'relic.craftEclipse', player, (d) => {
    burn(d, opKey, player, 'relicFrag:eclipse', ctx.cfg.relicFragmentsToEclipse, 'fragmentos → Relicário Eclipse');
    const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier: 'eclipse', owner: player, source: 'fragmentos', provenance: 'free', createdAt: d.now };
    d.relics[r.id] = r;
    return r;
  });
}

/** Tiny chance of an Eclipse relic after an eligible battle (server-side). Chance is a hypothesis. */
export function eligibleBattleDrop(s: EconState, ctx: Ctx, opKey: string, player: PlayerId): RelicItem | null {
  return op(s, opKey, fp('battleDrop', player), 'relic.battleDrop', player, (d) => {
    const p = Math.round(ctx.cfg.eclipseBattleChance * 1e6);
    if (draw(d, 1_000_000, 'eclipse:battle') >= p) return null;
    const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier: 'eclipse', owner: player, source: 'pvp', provenance: 'free', createdAt: d.now };
    d.relics[r.id] = r;
    return r;
  });
}

export interface OpenResult { relicId: string; tier: string; kind: string; tableVersion: string; rewards: Reward[]; replayed: boolean; rng: { from: number; to: number } }
/**
 * Opens a relic. No key needed. The result is computed and persisted BEFORE any animation is shown.
 * Reconnection: calling again (any opKey) on an opened relic returns the stored result — never re-consumes or re-grants.
 */
export function openRelic(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, relicId: string): OpenResult {
  const r0 = s.relics[relicId];
  if (r0?.opened && r0.owner === player) return { relicId, tier: r0.tier, kind: r0.kind, tableVersion: r0.opened.tableVersion, rewards: r0.opened.rewards, replayed: true, rng: { from: -1, to: -1 } };
  return op(s, opKey, fp('openRelic', player, relicId), 'relic.open', player, (d) => {
    const r = d.relics[relicId];
    if (!r) throw new EconError('NOT_FOUND', 'relicário');
    if (r.owner !== player) throw new EconError('NOT_OWNER');
    // Guard INSIDE the transaction (audit A1): the replay shortcut above reads outside the op.
    if (r.opened) throw new EconError('ALREADY_OPENED', 'relicário já aberto');
    const from = d.rngCounter;
    const specs = r.kind === 'recrutamento'
      ? (() => { const pl = d.players[player]; const pity = { count: pl?.pityRare ?? 0 }; const out = rollRecruitRelic(D(d), ctx.cfg, ctx.cat, r.tier as RelicTier, r.region, pity); if (pl) pl.pityRare = pity.count; return out; })()
      : rollCosmeticRelic(D(d), ctx.cfg, ctx.cat, r.tier as CosmeticRelicTier);
    const rewards = materialize(d, ctx, player, specs, opKey, 'relicario', r.provenance, { relicId: r.id, tableVersion: ctx.cfg.version });
    r.opened = { at: d.now, opKey, tableVersion: ctx.cfg.version, rewards };
    return { relicId, tier: r.tier, kind: r.kind, tableVersion: ctx.cfg.version, rewards, replayed: false, rng: { from, to: d.rngCounter } };
  });
}

/** Targeted acquisition with character fragments (§10). IVs rolled normally: no perfect guarantee. */
export function craftUnitFromFragments(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, characterId: string): Reward {
  return op(s, opKey, fp('craftUnit', player, characterId), 'unit.craft', player, (d) => {
    const c = charDef(ctx, characterId);
    if (c.status !== 'lancado') throw new EconError('NOT_RELEASED');
    // V3 addendum: mythics are never obtained by targeted crafting (only extremely rare relic luck or a hard campaign)
    if (c.rarity === 'mitico' && !ctx.cfg.mythicCraftable) throw new EconError('MYTHIC_RESTRICTED', 'míticos não são fabricados');
    burn(d, opKey, player, `charFrag:${c.id}`, ctx.cfg.fragmentsToUnit[c.rarity], 'fragmentos → personagem');
    const iv = rollIVs(D(d), 'craft');
    const isNew = !everHeld(d, player, c.id);
    const u = createUnit(d, ctx, player, { t: 'unit', characterId: c.id, rarity: c.rarity, iv, finishId: 'original', patternSeed: draw(d, 0x7fffffff, 'craft:pattern') }, 'fragmentos', { tableVersion: ctx.cfg.version });
    return { t: 'unit', unitId: u.id, characterId: c.id, rarity: c.rarity, perfect: isPerfect(iv), zero: isZero(iv), ivPct: ivPct(iv), isNew } as Reward;
  });
}

/**
 * V4: server-settled match reward (credits + unit XP for the drawn characters). Called ONLY by the authoritative match
 * runtime with the result it computed itself; amounts come from config, never from the caller. Key per (match, player)
 * ⇒ at most once (reconnect, retry, replay). Losses never cost anything. Mastery is cosmetic and never changes combat.
 */
export type MatchKind = 'npc' | 'casual' | 'ranqueada';
export function grantMatchReward(s: EconState, ctx: Ctx, player: PlayerId, matchId: string, kind: MatchKind, result: 'win' | 'draw' | 'loss', unitIds: string[], payCredits = true, roundsPlayed = 0, dailyWinBonus = false) {
  const key = `match:${matchId}:${player}`;
  return op(s, key, fp('matchReward', player, matchId, kind, result, [...unitIds].sort(), payCredits, roundsPlayed, dailyWinBonus), 'match.reward', player, (d) => {
    requirePlayer(d, player);
    const table = ctx.cfg.matchRewards[kind];
    if (!table || !(result in table)) throw new EconError('BAD_INPUT', 'resultado');
    if (unitIds.length > 4 || new Set(unitIds).size !== unitIds.length) throw new EconError('BAD_INPUT', 'unidades');
    const bonus = dailyWinBonus && result === 'win' ? ctx.cfg.firstWinDailyBonus : 0;
    const credits = (payCredits ? table[result] : 0) + bonus;
    if (credits > 0) mint(d, key, player, 'credits', credits, `partida ${kind} (${result})${bonus ? ' + 1ª vitória do dia' : ''}`);
    const UP = ctx.cfg.unitProgress;
    if (!Number.isInteger(roundsPlayed) || roundsPlayed < 0 || roundsPlayed > 4) throw new EconError('BAD_INPUT', 'rodadas');
    // V5 §2: 30/20/12 + 2 per round actually played (max 8); legit PvP ×1,25 rounded.
    const base = (result === 'win' ? UP.xpWin : result === 'draw' ? UP.xpDraw : UP.xpLoss) + Math.min(UP.maxRoundBonus, UP.perRound * roundsPlayed);
    const gain = Math.round(kind === 'npc' ? base : base * UP.pvpMult);
    const units = unitIds.map((id) => {
      const u = d.units[id];
      if (!u || u.owner !== player || u.destroyed) throw new EconError('NOT_OWNER', id);
      const before = u.level;
      u.xp = (u.xp ?? 0) + gain;
      let lv = 1; UP.levelXp.forEach((t, i) => { if (u.xp! >= t) lv = i + 1; });
      u.level = Math.min(UP.maxLevel, lv);
      const top = UP.levelXp[UP.maxLevel - 1];
      u.mastery = u.xp >= top ? Math.floor((u.xp - top) / UP.masteryXp) + 1 : 0;   // V5: mastery ≥1 once level 5
      if (u.level !== before) u.history.push({ at: d.now, kind: 'nivel', text: `Nível ${before} → ${u.level}`, ref: matchId });
      return { unitId: id, xp: u.xp, level: u.level, mastery: u.mastery, leveledUp: u.level > before };
    });
    return { matchId, kind, result, credits, bonus, xp: gain, units };
  });
}

/** V5: tutorial completion reward — one relic, once per account (derived key). */
export function grantTutorialRelic(s: EconState, ctx: Ctx, player: PlayerId): RelicItem {
  return op(s, `tutorial:${player}`, fp('tutorial', player), 'relic.tutorial', player, (d) => {
    requirePlayer(d, player);
    const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier: ctx.cfg.tutorialRelic, owner: player, source: 'inicial', provenance: 'free', createdAt: d.now };
    d.relics[r.id] = r; return r;
  });
}

/** Baú inicial: distinct launched characters, rarity per slot from cfg.starterChest.odds (‰), authoritative RNG. */
function drawStarterChest(d: EconState, ctx: Ctx): string[] {
  const { size, odds, maxRare } = ctx.cfg.starterChest;
  const pool = (r: CompRarity) => ctx.cat.characters.filter((c) => c.status === 'lancado' && c.rarity === r);
  const picked: string[] = []; let rares = 0;
  for (let i = 0; i < size; i++) {
    const x = draw(d, odds.comum + odds.incomum + odds.raro, `starter:rarity:${i}`);
    let r: CompRarity = x < odds.comum ? 'comum' : x < odds.comum + odds.incomum ? 'incomum' : 'raro';
    if (r === 'raro' && rares >= maxRare) r = 'incomum';
    if (r === 'raro') rares++;
    const options = pool(r).filter((c) => !picked.includes(c.id));
    picked.push(options[draw(d, options.length, `starter:char:${i}`)].id);
  }
  return picked;
}
/** V4 §22: starter characters, once per player (fixed opKey ⇒ idempotent; IVs rolled by the authoritative RNG). */
export function grantStarterPack(s: EconState, ctx: Ctx, player: PlayerId): Reward[] {
  return op(s, `starter:${player}`, fp('starter', player), 'unit.starter', player, (d) => {
    requirePlayer(d, player);
    if (ctx.cfg.starterCredits > 0) mint(d, `starter:${player}`, player, 'credits', ctx.cfg.starterCredits, 'carteira inicial');
    ctx.cfg.starterRelics.forEach((tier) => { const r: RelicItem = { id: newId(d, 'r'), kind: 'recrutamento', tier, owner: player, source: 'inicial', provenance: 'free', createdAt: d.now }; d.relics[r.id] = r; });
    return drawStarterChest(d, ctx).map((id) => {
      const c = charDef(ctx, id);
      if (c.rarity !== 'comum' && c.rarity !== 'incomum' && c.rarity !== 'raro') throw new EconError('BAD_INPUT', 'baú inicial só tem comum/incomum/raro');
      const iv = rollIVs(D(d), 'starter');
      const u = createUnit(d, ctx, player, { t: 'unit', characterId: c.id, rarity: c.rarity, iv, finishId: 'original', patternSeed: draw(d, 0x7fffffff, 'starter:pattern') }, 'inicial', { tableVersion: ctx.cfg.version });
      return { t: 'unit', unitId: u.id, characterId: c.id, rarity: c.rarity, perfect: isPerfect(iv), zero: isZero(iv), ivPct: ivPct(iv), isNew: true } as Reward;
    });
  });
}

/* ------------------------------------------------------------------ cosmetics / Oficina */
function ownedCosmetic(d: EconState, player: PlayerId, id: string, kind?: CosmeticKind): CosmeticItem {
  const it = d.cosmetics[id];
  if (!it || it.destroyed) throw new EconError('NOT_FOUND', 'cosmético');
  if (it.owner !== player) throw new EconError('NOT_OWNER');
  if (kind && it.kind !== kind) throw new EconError('BAD_INPUT', `esperado ${kind}`);
  if (it.locks.length) throw new EconError('LOCKED', it.locks.join(','));
  if (it.equippedOn) throw new EconError('EQUIPPED');
  return it;
}
const destroyCosmetic = (d: EconState, it: CosmeticItem, why: string) => { it.destroyed = true; it.history.push(hist(d, 'consumo', why)); };

/** Spend essence, free first, then premium (which taints the result). Returns provenance of what was spent. */
function spendEssence(d: EconState, opKey: string, player: PlayerId, amount: number, memo: string): Provenance {
  const free = balance(d, player, 'essence');
  const useFree = Math.min(free, amount), rest = amount - useFree;
  if (rest > balance(d, player, 'essence-premium')) throw new EconError('INSUFFICIENT_FUNDS', 'essência insuficiente');
  burn(d, opKey, player, 'essence', useFree, memo);
  if (rest) burn(d, opKey, player, 'essence-premium', rest, memo);
  return rest ? 'premium' : 'free';
}

/** A: fragment + essence → the SAME permanent skin. */
export function activateSkin(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, fragmentId: string): CosmeticItem {
  return op(s, opKey, fp('activate', player, fragmentId), 'workshop.activate', player, (d) => {
    const f = ownedCosmetic(d, player, fragmentId, 'skinFragment');
    const def = skinDef(ctx, f.defId);
    const cost = ctx.cfg.workshop.activationEssence[def.tier];
    if (cost == null) throw new EconError('BAD_INPUT', 'sem custo de ativação para este tier');
    const ep = spendEssence(d, opKey, player, cost, `ativação ${def.id}`);
    destroyCosmetic(d, f, 'Ativado na Oficina');
    const prov: Provenance = f.provenance === 'premium' || ep === 'premium' ? 'premium' : 'free';
    return createCosmetic(d, player, 'skin', def.id, prov, 'oficina', f.id);
  });
}

/** B: any 3 skin fragments (any characters/rarities) → 1 random permanent skin. No essence, never a fragment. */
export function transformFragments(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, ids: string[]): CosmeticItem {
  return op(s, opKey, fp('transform', player, [...ids].sort()), 'workshop.transform', player, (d) => {
    if (ids.length !== ctx.cfg.workshop.transform.inputs || new Set(ids).size !== ids.length) throw new EconError('BAD_INPUT', 'exatamente 3 fragmentos distintos');
    const frags = ids.map((id) => ownedCosmetic(d, player, id, 'skinFragment'));
    const owned = new Set(Object.values(d.cosmetics).filter((c) => c.owner === player && !c.destroyed && c.kind === 'skin').map((c) => c.defId));
    const skin = rollTransform(D(d), ctx.cfg, ctx.cat, owned);
    for (const f of frags) destroyCosmetic(d, f, 'Consumido na transformação de 3 fragmentos');
    const prov: Provenance = frags.some((f) => f.provenance === 'premium') ? 'premium' : 'free';
    return createCosmetic(d, player, 'skin', skin.id, prov, 'oficina', ids.join('+'));
  });
}

/** C (proposal): fragment → essence. Values < activation cost so no loop can create value. */
export function disenchantFragment(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, fragmentId: string): number {
  return op(s, opKey, fp('disenchant', player, fragmentId), 'workshop.disenchant', player, (d) => {
    const f = ownedCosmetic(d, player, fragmentId, 'skinFragment');
    const v = ctx.cfg.workshop.disenchantEssence[skinDef(ctx, f.defId).tier] ?? 0;
    destroyCosmetic(d, f, 'Desencantado em essência');
    mint(d, opKey, player, essenceAsset(f.provenance), v, 'desencantar fragmento');
    return v;
  });
}

/** Normal skins: equip on any owned unit of the same character. One skin item ⇒ at most one unit (no duplication). */
export function equipSkin(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, unitId: string, skinItemId: string | null) {
  return op(s, opKey, fp('equip', player, unitId, skinItemId), 'skin.equip', player, (d) => {
    const u = d.units[unitId];
    if (!u || u.destroyed) throw new EconError('NOT_FOUND', 'unidade');
    if (u.owner !== player) throw new EconError('NOT_OWNER');
    if (u.locks.some((l) => l !== 'protected')) throw new EconError('LOCKED');
    if (u.equippedSkin) { const prev = d.cosmetics[u.equippedSkin]; if (prev) prev.equippedOn = undefined; u.equippedSkin = undefined; }
    if (skinItemId) {
      if (u.bound) throw new EconError('BOUND_ITEM', 'unidade com edição vinculada exibe sempre a edição');
      const it = d.cosmetics[skinItemId];
      if (!it || it.destroyed || it.kind !== 'skin') throw new EconError('NOT_FOUND', 'skin');
      if (it.owner !== player) throw new EconError('NOT_OWNER');
      if (it.locks.length) throw new EconError('LOCKED');
      if (skinDef(ctx, it.defId).characterId !== u.characterId) throw new EconError('BAD_INPUT', 'skin incompatível');
      if (it.equippedOn) { const other = d.units[it.equippedOn]; if (other) other.equippedSkin = undefined; }
      it.equippedOn = u.id; u.equippedSkin = it.id;
    }
    return { unitId, skinItemId };
  });
}

/** Bound special edition: permanent, serial-numbered, capped. Never reissued above the announced cap. */
export function grantBoundEdition(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, unitId: string, skinId: string) {
  return op(s, opKey, fp('bound', player, unitId, skinId), 'edition.grant', player, (d) => {
    const u = d.units[unitId];
    if (!u || u.destroyed) throw new EconError('NOT_FOUND');
    if (u.owner !== player) throw new EconError('NOT_OWNER');
    if (u.bound) throw new EconError('BOUND_ITEM', 'já possui edição vinculada');
    const def = skinDef(ctx, skinId);
    if (def.binding !== 'vinculada' || def.characterId !== u.characterId || def.availability !== 'disponivel') throw new EconError('BAD_INPUT');
    const ed = ctx.cat.editions.find((e) => e.id === def.editionId);
    if (!ed) throw new EconError('NOT_FOUND', 'edição');
    const n = d.editions[ed.id] ?? 0;
    if (ed.kind === 'numerada' && n >= (ed.cap ?? 0)) throw new EconError('EDITION_SOLD_OUT', `${ed.name}: ${n}/${ed.cap}`);
    d.editions[ed.id] = n + 1;
    if (u.equippedSkin) { const prev = d.cosmetics[u.equippedSkin]; if (prev) prev.equippedOn = undefined; u.equippedSkin = undefined; }
    u.bound = { skinDefId: def.id, editionId: ed.id, serial: n + 1 };
    u.history.push(hist(d, 'edicao', `${def.name} vinculada · ${ed.kind === 'numerada' ? `nº ${n + 1}/${ed.cap}` : ed.name}`));
    return u.bound;
  });
}

/** Premium cosmetic purchase SIMULATION (no payments): only direct cosmetics; result is non-tradable (taint). */
export function labPremiumCosmetic(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, skinId: string) {
  return op(s, opKey, fp('premiumCosmetic', player, skinId), 'lab.premiumCosmetic', player, (d) => {
    if (d.env === 'prod') throw new EconError('NOT_ALLOWED_IN_ENV');
    const def = skinDef(ctx, skinId);
    if (def.binding !== 'normal') throw new EconError('BAD_INPUT');
    return createCosmetic(d, player, 'skin', def.id, 'premium', 'loja-premium');
  });
}

/* ------------------------------------------------------------------ protection / discard */
export function setProtected(s: EconState, opKey: string, player: PlayerId, unitId: string, on: boolean) {
  return op(s, opKey, fp('protect', player, unitId, on), 'unit.protect', player, (d) => {
    const u = d.units[unitId];
    if (!u || u.destroyed) throw new EconError('NOT_FOUND');
    if (u.owner !== player) throw new EconError('NOT_OWNER');
    u.locks = u.locks.filter((l) => l !== 'protected');
    if (on) u.locks.push('protected');
    return on;
  });
}

export function discardNeedsAck(ctx: Ctx, u: Unit): string[] {
  const why: string[] = [];
  const c = charDef(ctx, u.characterId);
  if (rarityIndex(c.rarity) >= rarityIndex(ctx.cfg.discard.protectRarityFrom)) why.push(`raridade ${c.rarity}`);
  if (isPerfect(u.iv)) why.push('IV perfeito');
  if (u.bound) why.push('edição vinculada');
  if (u.finishId !== 'original') why.push(`acabamento ${u.finishId}`);
  return why;
}
export function discardValue(ctx: Ctx, u: Unit, to: 'credits' | 'fragments'): number {
  const c = charDef(ctx, u.characterId);
  const base = to === 'credits' ? ctx.cfg.discard.credits[c.rarity] : ctx.cfg.discard.fragments[c.rarity];
  return Math.floor(base * (isPerfect(u.iv) ? ctx.cfg.discard.perfectMultiplier : 1));
}

/** Discard a unit for credits OR its character fragments. Destroyed units stay recorded for scarcity. */
export function discardUnit(s: EconState, ctx: Ctx, opKey: string, player: PlayerId, unitId: string, to: 'credits' | 'fragments', ack?: string) {
  return op(s, opKey, fp('discard', player, unitId, to, ack ?? ''), 'unit.discard', player, (d) => {
    const u = d.units[unitId];
    if (!u || u.destroyed) throw new EconError('NOT_FOUND');
    if (u.owner !== player) throw new EconError('NOT_OWNER');
    if (u.locks.includes('protected')) throw new EconError('PROTECTED', 'remova a proteção antes');
    if (u.locks.length) throw new EconError('LOCKED', u.locks.join(','));
    if ((u.rarity ?? charDef(ctx, u.characterId).rarity) === 'mitico') throw new EconError('MYTHIC_RESTRICTED', 'míticos não são descartáveis na Alpha');
    const why = discardNeedsAck(ctx, u);
    if (why.length && ack !== u.id) throw new EconError('NEEDS_ACK', why.join(', '));
    const v = discardValue(ctx, u, to);
    if (u.equippedSkin) { const it = d.cosmetics[u.equippedSkin]; if (it) it.equippedOn = undefined; u.equippedSkin = undefined; }
    u.destroyed = true; u.owners[u.owners.length - 1].to = d.now;
    u.history.push(hist(d, 'descarte', `Descartada por ${v} ${to === 'credits' ? 'créditos' : 'fragmentos'}`, { from: player }));
    mint(d, opKey, player, to === 'credits' ? 'credits' : `charFrag:${u.characterId}`, v, 'descarte');
    return { value: v, to };
  });
}

/* ------------------------------------------------------------------ lab-only grants */
export function labGrant(s: EconState, opKey: string, player: PlayerId, asset: Asset, amount: number) {
  return op(s, opKey, fp('labGrant', player, asset, amount), 'lab.grant', 'lab', (d) => {
    if (d.env === 'prod') throw new EconError('NOT_ALLOWED_IN_ENV', 'laboratório não gera itens em produção');
    requirePlayer(d, player);
    if (asset === 'premium') throw new EconError('BAD_INPUT', 'premium só via loja simulada');
    mint(d, opKey, player, asset, amount, 'LAB/DEMO grant');
    return amount;
  });
}
export { transfer, P, BURN };
