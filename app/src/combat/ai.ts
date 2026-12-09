import type { Fighter, Ruleset, Side } from './types.ts';
import { other } from './types.ts';
import type { PlayerView } from './protocol.ts';
import { energyBounds } from './rules.ts';
import { resolveRound, type RoundInput, type SideInput, type RoundOutcome } from './resolve.ts';
import { stream } from './rng.ts';

/**
 * NPC decision-making. Input = the NPC's OWN PlayerView (redacted: no access to the opponent's secret
 * choice, the match seed or future draws) + public content (ruleset). No paid LLM calls: pure search.
 * Difficulty comes from decision QUALITY, never from information or stat advantages:
 *  - facil:       noisy softmax over a 1-step evaluation vs a uniform opponent (+ frequent random picks)
 *  - normal:      best response vs a uniform opponent, mild noise
 *  - dificil:     level-2: models the opponent as best-responding to a uniform NPC, then best-responds
 *  - especialista: approximates the simultaneous-move equilibrium (fictitious play) and samples from it
 *                 (unpredictable bluffing with energy, hard to exploit)
 */
export type Difficulty = 'facil' | 'normal' | 'dificil' | 'especialista';
export type Personality = 'agressiva' | 'defensiva' | 'economica' | 'imprevisivel' | 'energia' | 'habilidades' | 'equilibrada';
export interface NpcProfile { difficulty: Difficulty; personality: Personality; seed: number }

export const DIFFICULTIES: { id: Difficulty; name: string; text: string }[] = [
  { id: 'facil', name: 'Fácil', text: 'Decisões ruidosas, erra com frequência.' },
  { id: 'normal', name: 'Normal', text: 'Escolhe bem contra um adversário genérico.' },
  { id: 'dificil', name: 'Difícil', text: 'Antecipa a melhor resposta do jogador.' },
  { id: 'especialista', name: 'Especialista', text: 'Equilíbrio de estratégias mistas: blefa e é difícil de explorar.' },
];
export const PERSONALITIES: { id: Personality; name: string; text: string }[] = [
  { id: 'equilibrada', name: 'Equilibrada', text: 'Sem viés.' },
  { id: 'agressiva', name: 'Agressiva', text: 'Valoriza causar dano e nocautes.' },
  { id: 'defensiva', name: 'Defensiva', text: 'Valoriza preservar a própria vida.' },
  { id: 'economica', name: 'Econômica', text: 'Valoriza guardar energia para depois.' },
  { id: 'imprevisivel', name: 'Imprevisível', text: 'Mais aleatoriedade nas escolhas.' },
  { id: 'energia', name: 'Manipuladora de energia', text: 'Blefa com investimentos extremos e mistos.' },
  { id: 'habilidades', name: 'Especialista em habilidades', text: 'Prefere jogadas que ativam habilidades e bônus.' },
];

interface Weights { life: number; oppLife: number; energy: number; cards: number; abilities: number; temp: number; extremes: number }
/** Base heuristic weights (tuning parameters, calibrated by simulation — see docs/test-report/sim). */
// v3 (2026-12-08): energy 2.2→15, cards 0.7→2; Difícil = robust level-2 (l2Mix 0.8: pure level-2 lost to noisy "Fácil", 49.0%, n=300).
// v2 note: v1 made "Normal" dump energy in round 1 and lose to "Fácil"
// (44.5% [39.7–49.4], n=400). Calibration sweep: Normal×Fácil, seeds 77/78, n=300 per point.
export const AI_TUNING = { life: 10, oppLife: 10, energy: 15, cards: 2, threat: 6, l2Mix: 0.8, l2Temp: 1.2 };
function weights(p: Personality): Weights {
  const w: Weights = { life: AI_TUNING.life, oppLife: AI_TUNING.oppLife, energy: AI_TUNING.energy, cards: AI_TUNING.cards, abilities: 0, temp: 1, extremes: 0 };
  if (p === 'agressiva') { w.oppLife *= 1.4; w.energy *= 0.7; }
  if (p === 'defensiva') { w.life *= 1.4; }
  if (p === 'economica') { w.energy *= 1.5; }
  if (p === 'imprevisivel') { w.temp = 2.5; }
  if (p === 'energia') { w.extremes = 12; w.temp = 1.4; }
  if (p === 'habilidades') { w.abilities = 15; }
  return w;
}

export interface Choice { slot: number; energy: number; fury?: boolean }
export interface Scored extends Choice { value: number }

const strength = (f: Fighter) => f.basePower * 2 + f.baseDamage * 1.5 + f.abilities.length * 1.5;

function sideInputFromView(v: PlayerView, side: Side, slot: number, invested: number, fury = false): SideInput {
  const p = v.players[side];
  const fc = fury && v.mode.fury ? v.mode.fury.cost : 0;
  const last = v.rounds[v.rounds.length - 1];
  return { fighter: p.hand[slot], invested, fury: fc > 0, energyLeft: p.energy - invested - fc, life: p.life, hand: p.hand, deck: p.hand,
    usedChars: p.hand.filter(f => f.used).map(f => f.characterId), prevResult: last ? (last.winner === side ? 'win' : 'lose') : undefined,
    origins: p.origins, synergies: p.synergies, statuses: p.statuses };
}

/** Evaluate one (mine, theirs) pair from `me`'s perspective. Averages initiative only when it decides the round. */
export function evaluatePair(v: PlayerView, ruleset: Ruleset, mine: Choice, theirs: Choice, w: Weights): number {
  const me = v.me, op = other(me);
  const base = (initiative: Side, chanceOk: boolean): RoundOutcome => resolveRound({
    round: v.round, mode: v.mode, ruleset, initiative, perMatchUses: v.perMatchUses ?? {}, mutators: v.mutators,
    sides: { [me]: sideInputFromView(v, me, mine.slot, mine.energy, !!mine.fury), [op]: sideInputFromView(v, op, theirs.slot, theirs.energy, !!theirs.fury) } as RoundInput['sides'],
    roll: () => chanceOk,
  });
  const hasChance = [v.players[me].hand[mine.slot], v.players[op].hand[theirs.slot]].some(f => f.abilities.some(a => a.chance !== undefined));
  const scen: [number, RoundOutcome][] = [];
  const add = (weight: number, chanceOk: boolean) => {
    const o = base(me, chanceOk);
    if (o.tieBreak === 'initiative') { scen.push([weight / 2, o]); scen.push([weight / 2, base(op, chanceOk)]); } else scen.push([weight, o]);
  };
  if (hasChance) { add(0.5, true); add(0.5, false); } else add(1, true);
  let total = 0;
  for (const [wt, o] of scen) total += wt * score(v, o, mine, theirs, w);
  return total;
}

function score(v: PlayerView, o: RoundOutcome, mine: Choice, theirs: Choice, w: Weights): number {
  const me = v.me, op = other(me);
  const myL = o.lifeAfter[me], opL = o.lifeAfter[op];
  if (myL === 0 && opL === 0) return 0;
  if (opL === 0) return 1000 + myL;
  if (myL === 0) return -1000 - opL;
  const remaining = v.mode.rounds - v.round;
  const myE = o.energyAfter[me], opE = o.energyAfter[op];
  if (remaining === 0) {
    if (myL !== opL) return (myL > opL ? 500 : -500) + (myL - opL) * 10;
    if (myE !== opE) return myE > opE ? 200 : -200;
    return 0;
  }
  const myCards = v.players[me].hand.filter(f => !f.used && f.slot !== mine.slot);
  const opCards = v.players[op].hand.filter(f => !f.used && f.slot !== theirs.slot);
  const cards = myCards.reduce((t, f) => t + strength(f), 0) - opCards.reduce((t, f) => t + strength(f), 0);
  // energy is worth more with more rounds left (it buys future rounds)
  const eW = w.energy * Math.min(1, remaining / 2 + 0.25);
  // KO threat: my best remaining damage vs their life
  const threat = (myCards.some(f => f.baseDamage >= opL) ? AI_TUNING.threat : 0) - (opCards.some(f => f.baseDamage >= myL) ? AI_TUNING.threat : 0);
  const abil = w.abilities * (o.calc[me].abilitiesBlocked ? -1 : 0);
  return w.life * (myL - v.players[me].life) - w.oppLife * (opL - v.players[op].life) + eW * (myE - opE) + w.cards * cards + threat + abil;
}

function options(v: PlayerView, side: Side, compress: boolean): Choice[] {
  const p = v.players[side];
  const b = energyBounds(p.energy, v.round, v.mode.rounds);
  let energies = Array.from({ length: Math.max(0, b.max - b.min + 1) }, (_, i) => b.min + i);
  if (compress && energies.length > 7) energies = [...new Set([1, 2, 3, 4, 6, Math.round((b.max + 4) / 2), b.max].filter(e => e >= b.min && e <= b.max))];
  const out: Choice[] = [];
  for (const f of p.hand) if (!f.used) for (const e of energies) out.push({ slot: f.slot, energy: e });
  // Fury variants (UR-2): only on a compressed energy set, to keep the payoff matrix small
  const fc = v.mode.fury?.cost;
  if (fc) {
    const fe = [...new Set([1, 2, 3, 5, b.max - fc].filter(e => e >= b.min && e + fc <= b.max))];
    for (const f of p.hand) if (!f.used) for (const e of fe) out.push({ slot: f.slot, energy: e, fury: true });
  }
  return out;
}

function softmaxPick(xs: Scored[], temp: number, rnd: () => number): Scored {
  const m = Math.max(...xs.map(x => x.value));
  const ws = xs.map(x => Math.exp((x.value - m) / Math.max(0.01, temp)));
  let r = rnd() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xs.length; i++) { r -= ws[i]; if (r <= 0) return xs[i]; }
  return xs[xs.length - 1];
}

/** Main entry. Deterministic for a given (view, profile.seed). */
export function decide(v: PlayerView, ruleset: Ruleset, prof: NpcProfile): Choice {
  const rs = stream((prof.seed ^ Math.imul(v.round + 1, 0x9e3779b1) ^ (v.me === 'p1' ? 0x1234 : 0x4321)) >>> 0);
  const w = weights(prof.personality);
  const mine = options(v, v.me, false);
  const theirs = options(v, other(v.me), true);
  if (mine.length === 1) return mine[0];
  if (prof.difficulty === 'facil' && rs.next() < 0.35) return mine[rs.int(mine.length)];
  // payoff matrix (my perspective)
  const myOpts = prof.difficulty === 'facil' ? options(v, v.me, true) : mine;
  const M = myOpts.map(a => theirs.map(b => evaluatePair(v, ruleset, a, b, w)));
  const extremes = (c: Choice) => { const b = v.bounds; return w.extremes * (c.energy === b.min || c.energy === b.max ? 1 : 0); };
  const vsDist = (dist: number[]) => myOpts.map((a, i) => ({ ...a, value: M[i].reduce((t, x, j) => t + x * dist[j], 0) + extremes(a) }));
  const uniform = theirs.map(() => 1 / theirs.length);
  if (prof.difficulty === 'facil') return softmaxPick(vsDist(uniform), 25 * w.temp, rs.next);
  if (prof.difficulty === 'normal') return softmaxPick(vsDist(uniform), 4 * w.temp, rs.next);
  if (prof.difficulty === 'dificil') {
    // opponent's value of each of their options against a uniform NPC (zero-sum approximation)
    const oppVal = theirs.map((_, j) => -M.reduce((t, row) => t + row[j], 0) / M.length);
    const mx = Math.max(...oppVal);
    const ow = oppVal.map(x => Math.exp((x - mx) / 6));
    const sum = ow.reduce((a, b) => a + b, 0);
    // robust level-2: opponent = mix of "plays sensibly vs me" and "plays anything" (a pure level-2 model lost to noisy players)
    const mix = AI_TUNING.l2Mix;
    return softmaxPick(vsDist(ow.map((x, j) => (1 - mix) * (x / sum) + mix * uniform[j])), AI_TUNING.l2Temp * w.temp, rs.next);
  }
  // especialista: fictitious play on the matrix → mixed strategy, then sample
  const iters = 240;
  const myCount = new Array(myOpts.length).fill(0), opCount = new Array(theirs.length).fill(0);
  const myAcc = new Array(myOpts.length).fill(0), opAcc = new Array(theirs.length).fill(0);
  let a = 0, b = 0;
  for (let t = 0; t < iters; t++) {
    myCount[a]++; opCount[b]++;
    for (let i = 0; i < myOpts.length; i++) myAcc[i] += M[i][b];
    for (let j = 0; j < theirs.length; j++) opAcc[j] -= M[a][j];
    a = myAcc.indexOf(Math.max(...myAcc.map((x, i) => x + extremes(myOpts[i]) * (t + 1))));
    b = opAcc.indexOf(Math.max(...opAcc));
  }
  const tot = myCount.reduce((x, y) => x + y, 0);
  let r = rs.next() * tot;
  for (let i = 0; i < myOpts.length; i++) { r -= myCount[i]; if (r <= 0) return { slot: myOpts[i].slot, energy: myOpts[i].energy, ...(myOpts[i].fury ? { fury: true } : {}) }; }
  return myOpts[0];
}

/** Explains the NPC's ranking (for the Battle Lab). */
export function rankChoices(v: PlayerView, ruleset: Ruleset, personality: Personality = 'equilibrada'): Scored[] {
  const w = weights(personality);
  const theirs = options(v, other(v.me), true); const uniform = 1 / theirs.length;
  return options(v, v.me, false).map(a => ({ ...a, value: theirs.reduce((t, b) => t + evaluatePair(v, ruleset, a, b, w) * uniform, 0) })).sort((x, y) => y.value - x.value);
}
