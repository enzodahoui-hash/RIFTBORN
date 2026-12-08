/** In-memory token bucket per key (IP or account). Single-process Alpha (ADR 0010); a shared store is needed to scale out. */
export interface Bucket { tokens: number; at: number }
export class RateLimiter {
  private b = new Map<string, Bucket>();
  private capacity: number; private refillPerSec: number; private now: () => number;
  constructor(capacity: number, refillPerSec: number, now: () => number = Date.now) { this.capacity = capacity; this.refillPerSec = refillPerSec; this.now = now; }
  take(key: string, cost = 1): boolean {
    const t = this.now(); const cur = this.b.get(key) ?? { tokens: this.capacity, at: t };
    const tokens = Math.min(this.capacity, cur.tokens + ((t - cur.at) / 1000) * this.refillPerSec);
    if (tokens < cost) { this.b.set(key, { tokens, at: t }); return false; }
    this.b.set(key, { tokens: tokens - cost, at: t }); return true;
  }
  sweep() { const t = this.now(); for (const [k, v] of this.b) if (t - v.at > 600_000) this.b.delete(k); }
}
