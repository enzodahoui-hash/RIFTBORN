import type { AbilityDef, AbilitySource, BossMutator, CardCalc, Condition, Effect, Fighter, ModeConfig, ModifierLog, OriginStatus, Ruleset, Side, Status, SynergyDef } from './types.ts';
import { other } from './types.ts';
import { clampDrain, synergyStaticActive } from './rules.ts';

/**
 * ROUND RESOLUTION — pure and deterministic (given the `roll` function).
 * Used by the authoritative engine AND by the NPC's look-ahead (same math, no secret info).
 * Order (brief §16, detailed in docs/game-design/systems/combate-matematica.md):
 *  6 snapshot → 7 conditions (+ chance rolls) → 8 blocks/protections → 9 power → 10 base attack
 *  → 11 attack mods → 12 winner + tie-breaks → 13 damage mods → 14 damage → 15 KO
 *  → 16 post effects (simultaneous) → 17 KO by effects → 18 durations.
 */

export interface SideInput {
  fighter: Fighter; invested: number;
  /** Fury bought this round (cost already removed from energyLeft). */
  fury?: boolean;
  energyLeft: number;              // after consuming the investment
  life: number;
  hand: Fighter[]; deck: Fighter[]; usedChars: string[];
  prevResult?: 'win' | 'lose';
  origins: OriginStatus[]; synergies: { id: string; active: boolean }[];
  statuses: Status[];
}
export interface RoundInput {
  round: number; mode: ModeConfig; ruleset: Ruleset; initiative: Side;
  sides: Record<Side, SideInput>;
  perMatchUses: Record<string, number>;
  /** V5 PvE boss mechanics (public), per side */
  mutators?: Partial<Record<Side, BossMutator>>;
  /** chance resolver; engine → authoritative RNG; AI preview → fixed outcome */
  roll: (p: number, context: string) => boolean;
}
export interface RoundOutcome {
  calc: Record<Side, CardCalc>;
  winner: Side; tieBreak: 'none' | 'basePower' | 'initiative';
  damage: number;
  lifeAfter: Record<Side, number>; energyAfter: Record<Side, number>;
  statusesAfter: Record<Side, Status[]>;
  modifiers: ModifierLog[];
  uses: Record<string, number>;
  koAfterDamage: boolean; koAfterEffects: boolean;
  /** true ⇒ match ends: KO (one side 0) or simultaneous KO (both 0) */
  bothKo: boolean;
}

interface Src { side: Side; source: AbilitySource; def: AbilityDef; cancelled?: string; active: boolean }

const SIDES: Side[] = ['p1', 'p2'];

export function evalCondition(c: Condition, side: Side, inp: RoundInput): boolean {
  const me = inp.sides[side], op = inp.sides[other(side)];
  switch (c.k) {
    case 'firstRound': return inp.round === 1;
    case 'lastRound': return inp.round === inp.mode.rounds;
    case 'prevRound': return me.prevResult === c.result;
    case 'lifeCmp': return c.op === 'lt' ? me.life < op.life : me.life > op.life;
    case 'oppLifeLte': return op.life <= c.n;
    case 'investedGte': return me.invested >= c.n;
    case 'investedLte': return me.invested <= c.n;
    case 'energyLeftGte': return me.energyLeft >= c.n;
    case 'allyInHand': return me.hand.some(f => f.characterId === c.characterId);
    case 'allyUsed': return me.usedChars.includes(c.characterId);
    case 'opponentIs': return op.fighter.characterId === c.characterId;
    case 'originActive': return me.origins.some(o => o.origin === c.origin && o.active);
    case 'evenRound': return inp.round % 2 === 0;
    case 'lifeLte': return me.life <= c.n;
    case 'not': return !evalCondition(c.c, side, inp);
  }
}

function synergyApplies(s: SynergyDef, side: Side, inp: RoundInput): boolean {
  const me = inp.sides[side];
  if (!s.appliesTo.includes(me.fighter.characterId)) return false;
  if (s.scope === 'deck' || s.scope === 'hand') return me.synergies.some(x => x.id === s.id && x.active) || synergyStaticActive(s, me.deck, me.hand);
  if (s.scope === 'used') return s.characters.filter(id => id !== me.fighter.characterId).every(id => me.usedChars.includes(id));
  return true; // 'round': conditions decide
}

function collectSources(inp: RoundInput): Src[] {
  const out: Src[] = [];
  for (const side of SIDES) {
    const me = inp.sides[side];
    for (const def of me.fighter.abilities) out.push({ side, source: 'ability', def, active: false });
    const ori = me.origins.find(o => o.origin === me.fighter.origin && o.active);
    if (ori?.bonus) out.push({ side, source: 'bonus', def: ori.bonus.ability, active: false });
    for (const s of inp.ruleset.synergies) if (synergyApplies(s, side, inp)) out.push({ side, source: 'synergy', def: s.ability, active: false });
    for (const a of inp.mode.arenaEffects) out.push({ side, source: 'arena', def: a.ability, active: false });
    const boss = inp.mutators?.[side];
    if (boss) out.push({ side, source: 'boss', def: boss.ability, active: false });
  }
  // deterministic order independent of object insertion: priority, then side, then id
  return out.sort((a, b) => a.def.priority - b.def.priority || a.side.localeCompare(b.side) || a.def.id.localeCompare(b.def.id));
}

const useKey = (side: Side, id: string) => `${side}:${id}`;

export function resolveRound(inp: RoundInput): RoundOutcome {
  const mods: ModifierLog[] = [];
  const uses: Record<string, number> = {};
  const log = (m: ModifierLog) => mods.push(m);
  const srcs = collectSources(inp);
  const name = (s: Src) => s.def.name;

  /* 7 — conditions + chance (reveal trigger only now; post triggers later) */
  const activate = (s: Src): boolean => {
    const k = useKey(s.side, s.def.id);
    if (s.def.perMatch !== undefined && (inp.perMatchUses[k] ?? 0) + (uses[k] ?? 0) >= s.def.perMatch) return false;
    if (!s.def.conditions.every(c => evalCondition(c, s.side, inp))) return false;
    if (s.def.chance !== undefined) {
      const ok = inp.roll(s.def.chance, `r${inp.round}:${s.side}:${s.def.id}`);
      log({ stat: 'status', side: s.side, amount: ok ? 1 : 0, source: s.source, sourceId: s.def.id, sourceName: name(s), note: `${Math.round(s.def.chance * 100)}% de chance: ${ok ? 'ativou' : 'não ativou'}` });
      if (!ok) return false;
    }
    return true;
  };
  for (const s of srcs) if (s.def.trigger === 'reveal') s.active = activate(s);

  /* 8 — blocks & protections (explicit rules, simultaneous) */
  const hasEffect = (s: Src, e: Effect['e']) => s.def.effects.some(x => x.e === e);
  const protects = (side: Side, what: string, list = srcs) => list.some(s => s.side === side && s.active && !s.cancelled && s.def.effects.some(x => x.e === 'protect' && x.what === what));
  // 8a protect-ability is evaluated first and makes that side immune to ability blocks
  const immuneAbility: Record<Side, boolean> = { p1: protects('p1', 'ability'), p2: protects('p2', 'ability') };
  // 8b ability blocks, evaluated on the ORIGINAL active set (mutual blocks cancel each other)
  const blockers = srcs.filter(s => s.active && hasEffect(s, 'blockAbility'));
  for (const b of blockers) {
    const target = other(b.side);
    log({ stat: 'block', side: target, amount: 0, source: b.source, sourceId: b.def.id, sourceName: name(b), note: immuneAbility[target] ? 'bloqueio de habilidade anulado por proteção' : 'habilidades adversárias bloqueadas' });
    if (immuneAbility[target]) continue;
    for (const s of srcs) if (s.side === target && (s.source === 'ability' || s.source === 'synergy') && s.def.blockable !== false && !s.cancelled) s.cancelled = `bloqueado por ${b.def.name}`;
  }
  // 8c bonus blocks from SURVIVING sources
  for (const b of srcs.filter(s => s.active && !s.cancelled && hasEffect(s, 'blockBonus'))) {
    const target = other(b.side);
    const prot = protects(target, 'bonus');
    log({ stat: 'block', side: target, amount: 0, source: b.source, sourceId: b.def.id, sourceName: name(b), note: prot ? 'bloqueio de bônus anulado por proteção' : 'bônus de origem bloqueado nesta rodada' });
    if (prot) continue;
    for (const s of srcs) if (s.side === target && s.source === 'bonus' && s.def.blockable !== false && !s.cancelled) s.cancelled = `bloqueado por ${b.def.name}`;
  }
  for (const s of srcs) if (s.cancelled && s.def.trigger === 'reveal' && s.active) log({ stat: 'block', side: s.side, amount: 0, source: s.source, sourceId: s.def.id, sourceName: name(s), cancelled: s.cancelled });
  const live = (trigger: string) => srcs.filter(s => s.def.trigger === trigger && s.active && !s.cancelled);
  const reveal = live('reveal');
  for (const s of reveal) { const k = useKey(s.side, s.def.id); uses[k] = (uses[k] ?? 0) + 1; }
  const prot = (side: Side, what: string) => protects(side, what, reveal);

  /** Collect numeric effects of kind `e` that affect `side`'s card. */
  const affecting = <K extends 'power' | 'attack' | 'attackPct' | 'damage'>(e: K, side: Side) => {
    const out: { amount: number; min?: number; max?: number; s: Src }[] = [];
    for (const s of reveal) for (const x of s.def.effects) {
      if (x.e !== e) continue;
      const tgt = (x as { target: 'self' | 'opp' }).target === 'self' ? s.side : other(s.side);
      if (tgt !== side) continue;
      const amount = e === 'attackPct' ? (x as { pct: number }).pct : (x as { amount: number }).amount;
      const fromOpp = s.side !== side;
      const protKey = e === 'attackPct' ? 'attack' : e;
      if (fromOpp && amount < 0 && prot(side, protKey)) { log({ stat: e === 'attackPct' ? 'attackPct' : e, side, amount, source: s.source, sourceId: s.def.id, sourceName: s.def.name, cancelled: `protegido (${protKey})` }); continue; }
      out.push({ amount, min: (x as { min?: number }).min, max: (x as { max?: number }).max, s });
      log({ stat: e === 'attackPct' ? 'attackPct' : e, side, amount, source: s.source, sourceId: s.def.id, sourceName: s.def.name });
    }
    return out;
  };
  const bounded = (base: number, list: { amount: number; min?: number; max?: number }[]) => {
    let v = base + list.reduce((t, x) => t + x.amount, 0);
    const mins = list.filter(x => x.min !== undefined && x.amount < 0).map(x => x.min!);
    if (mins.length) { const floor = Math.max(...mins); if (v < floor) v = Math.max(v, Math.min(floor, base)); }
    const maxs = list.filter(x => x.max !== undefined && x.amount > 0).map(x => x.max!);
    if (maxs.length) { const ceil = Math.min(...maxs); if (v > ceil) v = Math.min(v, Math.max(ceil, base)); }
    return v;
  };

  /* 9–11 — power, base attack, attack mods */
  const calc = {} as Record<Side, CardCalc>;
  for (const side of SIDES) {
    const me = inp.sides[side]; const f = me.fighter;
    const power = Math.max(0, bounded(f.basePower, affecting('power', side)));
    const baseAttack = power * (me.invested + 1);
    const flat = affecting('attack', side);
    const pct = affecting('attackPct', side).reduce((t, x) => t + x.amount, 0) + f.ivMods.attackPct;
    if (f.ivMods.attackFlat || f.ivMods.attackPct) log({ stat: 'attack', side, amount: f.ivMods.attackFlat, source: 'ability', sourceId: 'iv', sourceName: `IV (${f.ivMods.source === 'test' ? 'valor de teste' : f.ivMods.source === 'iv' ? 'IV e nível da unidade' : 'neutro'})`, note: f.ivMods.attackPct ? `${f.ivMods.attackPct}%` : undefined });
    const withFlat = bounded(baseAttack, flat) + f.ivMods.attackFlat;
    // rounding rule: percentages applied once, result FLOORED (documented)
    const attack = Math.max(0, Math.floor(withFlat * (1 + pct / 100)));
    calc[side] = { side, slot: f.slot, characterId: f.characterId, energy: me.invested, ...(me.fury ? { fury: true } : {}), basePower: f.basePower, power, baseAttack, attack, damage: 0,
      abilitiesBlocked: srcs.some(s => s.side === side && s.source === 'ability' && !!s.cancelled),
      bonusBlocked: srcs.some(s => s.side === side && s.source === 'bonus' && !!s.cancelled) };
  }

  /* 12 — winner and tie-breaks (no hidden chance: higher attack ALWAYS wins) */
  let winner: Side; let tieBreak: RoundOutcome['tieBreak'] = 'none';
  if (calc.p1.attack !== calc.p2.attack) winner = calc.p1.attack > calc.p2.attack ? 'p1' : 'p2';
  else if (calc.p1.basePower !== calc.p2.basePower) { winner = calc.p1.basePower > calc.p2.basePower ? 'p1' : 'p2'; tieBreak = 'basePower'; }
  else { winner = inp.initiative; tieBreak = 'initiative'; }
  const loser = other(winner);

  /* 13 — damage mods (winner's damage dealt, then loser's damage taken) */
  for (const side of SIDES) {
    const f = inp.sides[side].fighter;
    calc[side].damage = Math.max(0, bounded(f.baseDamage, affecting('damage', side)) + f.ivMods.damage);
    if (inp.sides[side].fury && inp.mode.fury) {
      calc[side].damage += inp.mode.fury.damage;
      log({ stat: 'damage', side, amount: inp.mode.fury.damage, source: 'arena', sourceId: 'fury', sourceName: 'Fúria', note: `custou ${inp.mode.fury.cost} de energia` });
    }
  }
  const taken: { amount: number; min?: number }[] = [];
  // protect 'damage' on the WINNER also ignores the loser's damage-taken reductions (r0.3.0: Juramento)
  const winnerDmgProt = prot(winner, 'damage');
  for (const s of reveal) if (s.side === loser) for (const x of s.def.effects) if (x.e === 'damageTaken') {
    if (x.amount < 0 && winnerDmgProt) { log({ stat: 'damageTaken', side: loser, amount: x.amount, source: s.source, sourceId: s.def.id, sourceName: s.def.name, cancelled: 'protegido (damage)' }); continue; }
    taken.push({ amount: x.amount, min: x.min }); log({ stat: 'damageTaken', side: loser, amount: x.amount, source: s.source, sourceId: s.def.id, sourceName: s.def.name });
  }
  const damage = Math.max(0, bounded(calc[winner].damage, taken));

  /* 14–15 — damage and immediate KO */
  const life: Record<Side, number> = { p1: inp.sides.p1.life, p2: inp.sides.p2.life };
  const energy: Record<Side, number> = { p1: inp.sides.p1.energyLeft, p2: inp.sides.p2.energyLeft };
  life[loser] = Math.max(0, life[loser] - damage);
  const statusesAfter: Record<Side, Status[]> = { p1: inp.sides.p1.statuses.map(s => ({ ...s })), p2: inp.sides.p2.statuses.map(s => ({ ...s })) };
  if (life[loser] === 0) {
    return { calc, winner, tieBreak, damage, lifeAfter: life, energyAfter: energy, statusesAfter, modifiers: mods, uses, koAfterDamage: true, koAfterEffects: false, bothKo: false };
  }

  /* 16 — post effects, applied SIMULTANEOUSLY from the post-damage state */
  const post = [...srcs.filter(s => !s.cancelled && ((s.def.trigger === 'win' && s.side === winner) || (s.def.trigger === 'lose' && s.side === loser) || s.def.trigger === 'after'))];
  for (const s of post) { s.active = activate(s); if (s.active) { const k = useKey(s.side, s.def.id); uses[k] = (uses[k] ?? 0) + 1; } }
  const heal: Record<Side, number> = { p1: 0, p2: 0 }, gain: Record<Side, number> = { p1: 0, p2: 0 }, drain: Record<Side, number> = { p1: 0, p2: 0 };
  const newStatuses: Record<Side, Status[]> = { p1: [], p2: [] };
  for (const s of post.filter(x => x.active)) for (const x of s.def.effects) {
    const opp = other(s.side);
    if (x.e === 'heal') heal[s.side] += x.amount;
    else if (x.e === 'gainEnergy') gain[s.side] += x.amount;
    else if (x.e === 'drainEnergy') drain[opp] += x.amount;
    else if (x.e === 'poison') {
      // stack:false — at most ONE active application of this ability on the target (no indefinite accumulation)
      if (x.stack === false && [...statusesAfter[opp], ...newStatuses[opp]].some(st => st.kind === 'poison' && st.abilityId === s.def.id && (st.remaining === null || st.remaining > 0))) {
        log({ stat: 'status', side: opp, amount: 0, source: s.source, sourceId: s.def.id, sourceName: s.def.name, note: 'veneno já ativo: não acumula' }); continue;
      }
      newStatuses[opp].push({ id: `${s.def.id}@${inp.round}`, kind: 'poison', amount: x.amount, min: x.min, remaining: x.rounds ?? null, fromRound: inp.round, source: s.def.name, abilityId: s.def.id });
    }
    else if (x.e === 'regen') newStatuses[s.side].push({ id: `${s.def.id}@${inp.round}`, kind: 'regen', amount: x.amount, remaining: x.rounds ?? null, fromRound: inp.round, source: s.def.name, abilityId: s.def.id });
    else continue;
    const tgt = x.e === 'drainEnergy' || x.e === 'poison' ? opp : s.side;
    log({ stat: x.e === 'heal' ? 'life' : x.e === 'poison' || x.e === 'regen' ? 'status' : 'energy', side: tgt, amount: x.e === 'drainEnergy' ? -x.amount : x.amount, source: s.source, sourceId: s.def.id, sourceName: s.def.name, note: x.e });
  }
  // existing statuses tick (only those applied in an EARLIER round)
  const tickLoss: Record<Side, number> = { p1: 0, p2: 0 };
  for (const side of SIDES) for (const st of statusesAfter[side]) {
    if (st.fromRound >= inp.round) continue;
    if (st.kind === 'poison') { const l = Math.min(st.amount, Math.max(0, life[side] - (st.min ?? 0))); tickLoss[side] += l; log({ stat: 'life', side, amount: -l, source: 'ability', sourceId: st.id, sourceName: st.source, note: `veneno (mín. ${st.min ?? 0})` }); }
    else { heal[side] += st.amount; log({ stat: 'life', side, amount: st.amount, source: 'ability', sourceId: st.id, sourceName: st.source, note: 'regeneração' }); }
    if (st.remaining !== null) st.remaining -= 1;
  }
  for (const side of SIDES) {
    life[side] = Math.max(0, Math.min(inp.mode.maxLife, life[side] - tickLoss[side] + heal[side]));
    const withGain = Math.min(inp.mode.maxEnergy, energy[side] + gain[side] + inp.mode.energyRegenPerRound);
    const d = clampDrain(drain[side], withGain, inp.round, inp.mode.rounds);
    if (d < drain[side]) log({ stat: 'energy', side, amount: d - drain[side], source: 'ability', sourceId: 'reserve', sourceName: 'Reserva mínima', note: 'drenagem limitada para preservar as rodadas restantes' });
    energy[side] = withGain - d;
  }

  /* 17–18 — KO by effects, durations */
  const koP1 = life.p1 === 0, koP2 = life.p2 === 0;
  for (const side of SIDES) statusesAfter[side] = [...statusesAfter[side].filter(s => s.remaining === null || s.remaining > 0), ...newStatuses[side]];
  return { calc, winner, tieBreak, damage, lifeAfter: life, energyAfter: energy, statusesAfter, modifiers: mods, uses, koAfterDamage: false, koAfterEffects: koP1 || koP2, bothKo: koP1 && koP2 };
}
