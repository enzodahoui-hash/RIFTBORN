import type { MatchState, RngEntry } from './types.ts';

/**
 * Authoritative, auditable RNG.
 * Counter-based (stateless hash of seed + counter), so a match can be persisted, resumed and replayed
 * exactly from (seed, counter). Every draw is logged with an id, kind and context.
 * Production: the SERVER picks the seed with a CSPRNG and never sends it to clients before the match ends.
 * Tests/lab: seeds are fixed for reproducibility.
 * Only three uses are allowed in competitive play: hand draw, round initiative and explicit ability chances.
 */
export function hash32(seed: number, n: number): number {
  let z = (seed ^ Math.imul(n + 1, 0x9e3779b9)) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  z = (z ^ (z >>> 16)) >>> 0;
  // second round (splitmix-like) for better avalanche
  z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) >>> 0;
  z = Math.imul(z ^ (z >>> 12), 0x297a2d39) >>> 0;
  return (z ^ (z >>> 15)) >>> 0;
}

/** Unbiased integer in [0, range) by rejection sampling (no modulo bias). Mutates counter + log. */
export function drawInt(m: Pick<MatchState, 'seed' | 'rngCounter' | 'rngLog'>, range: number, kind: RngEntry['kind'], context: string): number {
  if (!Number.isInteger(range) || range <= 0) throw new Error('bad range');
  const limit = Math.floor(0x100000000 / range) * range;
  for (;;) {
    const n = m.rngCounter++;
    const x = hash32(m.seed, n);
    if (x < limit) { const value = x % range; m.rngLog.push({ n, kind, context, value, range }); return value; }
  }
}

/** Bernoulli with probability p (0..1) at 1/10000 resolution. */
export function drawChance(m: Pick<MatchState, 'seed' | 'rngCounter' | 'rngLog'>, p: number, context: string): boolean {
  const v = drawInt(m, 10000, 'chance', context);
  return v < Math.round(p * 10000);
}

/** Seed for a new match: CSPRNG where available (browser/Node ≥ 19). */
export function freshSeed(): number {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } }).crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0];
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

/** Small standalone PRNG for simulations/AI noise that must not consume match draws. */
export function stream(seed: number) {
  let n = 0;
  return { next: () => hash32(seed, n++) / 0x100000000, int: (r: number) => Math.floor((hash32(seed, n++) / 0x100000000) * r) };
}
