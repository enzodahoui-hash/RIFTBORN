/**
 * 11 — Season pass (free + premium track) and cosmetic shop. Pure. EXPERIMENTAL.
 * HARD RULES (CLAUDE.md / authorisation): cosmetic-only; NO real payments in this build (META_CONFIG.monetization all false);
 * competitive relics are never sold for money or premium currency; nothing random is sold for money; no fake urgency.
 * The premium track can be VIEWED but not unlocked here (premiumPassPurchasable=false).
 */
import { META_CONFIG } from './config.ts';

export type RewardKind = 'cosmetic' | 'credits' | 'title' | 'emblem' | 'frame' | 'cardback';
export interface PassReward { kind: RewardKind; id: string; label: string; amount?: number }
export interface PassTier { tier: number; free: PassReward | null; premium: PassReward | null }

/** Data-driven tiers. Placeholder cosmetic ids — the art does not exist yet, so the UI labels them "arte pendente". */
export function passTiers(seasonNumber: number): PassTier[] {
  return Array.from({ length: META_CONFIG.pass.tiers }, (_, i) => {
    const t = i + 1;
    const free: PassReward | null = t % 2 === 1 ? { kind: 'credits', id: `cr-${t}`, label: `${50 + 10 * Math.floor(t / 5)} créditos`, amount: 50 + 10 * Math.floor(t / 5) }
      : t % 10 === 0 ? { kind: 'title', id: `s${seasonNumber}-title-${t}`, label: `Título da temporada (${t})` } : null;
    const premium: PassReward = t % 10 === 0 ? { kind: 'frame', id: `s${seasonNumber}-frame-${t}`, label: `Moldura cosmética ${t / 10}` }
      : t % 5 === 0 ? { kind: 'cardback', id: `s${seasonNumber}-back-${t}`, label: `Verso de carta ${t / 5}` }
      : { kind: 'emblem', id: `s${seasonNumber}-emb-${t}`, label: `Emblema ${t}` };
    return { tier: t, free, premium };
  });
}
export const tierFromXp = (xp: number) => Math.min(META_CONFIG.pass.tiers, Math.floor(Math.max(0, xp) / META_CONFIG.pass.xpPerTier));

export interface PassState { season: number; xp: number; premium: boolean; claimed: string[] }
export const emptyPass = (season: number): PassState => ({ season, xp: 0, premium: false, claimed: [] });
export const claimKey = (season: number, tier: number, track: 'free' | 'premium') => `pass:s${season}:${track}:${tier}`;

export type ClaimError = 'LOCKED' | 'NO_PREMIUM' | 'ALREADY' | 'EMPTY' | 'BAD_TIER';
/** Idempotent claim: the key is the idempotency key the economy host must use, so a double click grants once. */
export function claimTier(s: PassState, tier: number, track: 'free' | 'premium'): { ok: true; state: PassState; key: string; reward: PassReward } | { ok: false; error: ClaimError } {
  const def = passTiers(s.season)[tier - 1];
  if (!def) return { ok: false, error: 'BAD_TIER' };
  if (tier > tierFromXp(s.xp)) return { ok: false, error: 'LOCKED' };
  if (track === 'premium' && !s.premium) return { ok: false, error: 'NO_PREMIUM' };
  const reward = def[track]; if (!reward) return { ok: false, error: 'EMPTY' };
  const key = claimKey(s.season, tier, track);
  if (s.claimed.includes(key)) return { ok: false, error: 'ALREADY' };
  return { ok: true, state: { ...s, claimed: [...s.claimed, key] }, key, reward };
}
/** There is no purchase path in this build. Kept explicit so the UI cannot pretend otherwise. */
export function unlockPremium(_s: PassState): { ok: false; error: 'PAYMENTS_DISABLED' } { return { ok: false, error: 'PAYMENTS_DISABLED' }; }

/* ------------------------------------------------------------------ cosmetic shop (catalogue only) */
export interface ShopItem { id: string; kind: Exclude<RewardKind, 'credits'>; label: string; price: { currency: 'premium' | 'credits'; amount: number }; random: boolean; competitive: boolean }
export interface ShopIssue { id: string; problem: 'RANDOM_PAID' | 'COMPETITIVE' | 'NON_COSMETIC' }
/** Validates the shop catalogue against the monetisation rules. A non-empty result must block publishing. */
export function validateShop(items: ShopItem[]): ShopIssue[] {
  const out: ShopIssue[] = [];
  for (const it of items) {
    if (it.random && it.price.currency === 'premium') out.push({ id: it.id, problem: 'RANDOM_PAID' });
    if (it.competitive) out.push({ id: it.id, problem: 'COMPETITIVE' });
    if (!['cosmetic', 'title', 'emblem', 'frame', 'cardback'].includes(it.kind)) out.push({ id: it.id, problem: 'NON_COSMETIC' });
  }
  return out;
}
export const DEMO_SHOP: ShopItem[] = [
  { id: 'frame-eclipse-ink', kind: 'frame', label: 'Moldura "Tinta do Eclipse"', price: { currency: 'premium', amount: 400 }, random: false, competitive: false },
  { id: 'back-crimson-moon', kind: 'cardback', label: 'Verso "Lua Carmesim"', price: { currency: 'premium', amount: 250 }, random: false, competitive: false },
  { id: 'emblem-rift', kind: 'emblem', label: 'Emblema "Fenda"', price: { currency: 'credits', amount: 1200 }, random: false, competitive: false },
  { id: 'title-born-of-chaos', kind: 'title', label: 'Título "Nascido do Caos"', price: { currency: 'credits', amount: 2000 }, random: false, competitive: false },
];
export type BuyError = 'PAYMENTS_DISABLED';
export function buyShopItem(_id: string): { ok: false; error: BuyError } {
  return { ok: false, error: 'PAYMENTS_DISABLED' }; // no store purchases in this build (no ledger path, no real money)
}
