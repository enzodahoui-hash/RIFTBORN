/**
 * ECONOMY LAB — headless Monte Carlo of player populations over 7/30/90/365 days.
 * Uses the SAME generation code as the game (generate.ts) and the same versioned config.
 * Everything about player BEHAVIOUR (activity, faucets, purchase/discard policy, market prices, fee elasticity) is an
 * explicit HYPOTHESIS listed in `SIM_ASSUMPTIONS` — results are evidence about the tables under those assumptions only.
 */
import type { CompRarity, RelicTier, CosmeticRelicTier } from './types.ts';
import { COMP_RARITIES } from './types.ts';
import type { Catalog } from './catalog.ts';
import { ECON_CONFIG, type EconConfig } from './tables.ts';
import { rollCosmeticRelic, rollRecruitRelic, isPerfect, type Draw } from './generate.ts';
import { hash32 } from '../combat/rng.ts';
import { wilson } from '../combat/sim.ts';

export type ProfileId = 'casual' | 'ativo' | 'veterano' | 'colecionador' | 'negociante' | 'competitivo';
export interface Profile {
  id: ProfileId; label: string; activeProb: number; matches: number; winRate: number;
  buyTier: RelicTier | null; creditReserve: number; keepCopies: number; discardTo: 'credits' | 'fragments' | 'none' | 'market';
  marketBuyProb: number;               // chance per active day of trying to buy one unit on the market
}
export const PROFILES: Profile[] = [
  { id: 'casual', label: 'Casual', activeProb: 0.4, matches: 3, winRate: 0.45, buyTier: 'comum', creditReserve: 0, keepCopies: 3, discardTo: 'credits', marketBuyProb: 0.05 },
  { id: 'ativo', label: 'Ativo', activeProb: 0.85, matches: 8, winRate: 0.5, buyTier: 'raro', creditReserve: 200, keepCopies: 2, discardTo: 'credits', marketBuyProb: 0.15 },
  { id: 'veterano', label: 'Veterano', activeProb: 0.9, matches: 12, winRate: 0.55, buyTier: 'epico', creditReserve: 1000, keepCopies: 2, discardTo: 'fragments', marketBuyProb: 0.2 },
  { id: 'colecionador', label: 'Colecionador', activeProb: 0.8, matches: 6, winRate: 0.48, buyTier: 'epico', creditReserve: 0, keepCopies: Infinity, discardTo: 'none', marketBuyProb: 0.35 },
  { id: 'negociante', label: 'Negociante', activeProb: 0.9, matches: 5, winRate: 0.5, buyTier: 'raro', creditReserve: 3000, keepCopies: 1, discardTo: 'market', marketBuyProb: 0.1 },
  { id: 'competitivo', label: 'Competitivo', activeProb: 0.95, matches: 20, winRate: 0.55, buyTier: 'raro', creditReserve: 500, keepCopies: 2, discardTo: 'credits', marketBuyProb: 0.25 },
];

export const SIM_ASSUMPTIONS = {
  creditsPerWin: 40, creditsPerLoss: 15, dailyMissionCredits: 150,
  dailyMissionRelic: 'comum' as RelicTier, winsPerRelic: 3,                 // "baú de vitórias": every 3 wins → Comum relic
  weeklyRelic: 'raro' as RelicTier,                                          // every 7 active days
  bossEpicPerDay: 0.08, achievementLegendaryPerDay: 0.02,
  cosmeticComumPerDay: 0.5, cosmeticRaroPerDay: 0.1, cosmeticEpicoPerDay: 0.02,
  marketPrice: { comum: 60, incomum: 120, raro: 300, epico: 900, lendario: 3000, mitico: 12000 } as Record<CompRarity, number>,
  perfectPriceMultiplier: 20,
  feeElasticity: 3,                                                          // P(sale happens) = (1 − fee)^ε
};

export interface SimCfg { seed: number; players: number; days: number; fee: number; catalog: Catalog; cfg?: EconConfig; checkpoints?: number[]; feeElasticity?: number }
interface PState {
  profile: Profile; credits: number; essence: number; skinFrags: number; skins: number; relicFrags: number; charFrags: Record<string, number>;
  owned: Record<string, number>; activeDays: number; wins: number; weekly: number; wealthHistory: number[];
  m: Record<string, number>;
}
const M_KEYS = ['creditsCreated', 'creditsRemovedRelics', 'creditsRemovedFees', 'charsIssued', 'charsDiscarded', 'relicsObtained', 'relicsOpened', 'eclipseRelics', 'mythics', 'legendaries', 'perfects', 'zed',
  'skinFrags', 'permSkinsFromRelics', 'activations', 'transforms', 'permSkinsTotal', 'essence', 'charFragments', 'duplicates', 'marketSales', 'marketVolume', 'charsFromCraft'] as const;
type MKey = typeof M_KEYS[number];

export interface Snapshot {
  day: number;
  byProfile: Record<ProfileId, { n: number; activeDays: number; metrics: Record<MKey, { mean: number; ci: [number, number] }>; charsPerActiveDay: { mean: number; ci: [number, number] }; creditsHeld: { mean: number; median: number } }>;
  totals: Record<MKey, number> & { players: number; playerDays: number; activePlayerDays: number };
  perfectRate: { k: number; n: number; p: number; ci: [number, number] };
  mythicRate: { k: number; n: number; p: number; ci: [number, number] };
  gini: number; netCreditsPerActiveDay: number; zedPerPlayer: number;
}

const meanCi = (xs: number[]): { mean: number; ci: [number, number] } => {
  const n = xs.length; if (!n) return { mean: 0, ci: [0, 0] };
  const m = xs.reduce((a, b) => a + b, 0) / n; const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1);
  const h = 1.96 * Math.sqrt(v / n); return { mean: m, ci: [m - h, m + h] };
};
export function gini(xs: number[]): number {
  const a = [...xs].map((x) => Math.max(0, x)).sort((p, q) => p - q); const n = a.length; const s = a.reduce((p, q) => p + q, 0);
  if (!n || !s) return 0; let c = 0; a.forEach((x, i) => { c += (2 * (i + 1) - n - 1) * x; }); return c / (n * s);
}

export function runEconomySim(sc: SimCfg): Snapshot[] {
  const cfg = sc.cfg ?? ECON_CONFIG; const cat = sc.catalog; const A = SIM_ASSUMPTIONS;
  const elasticity = sc.feeElasticity ?? A.feeElasticity;
  let n = 0; const rnd = () => hash32(sc.seed, n++) / 0x100000000;
  const draw: Draw = (range) => { const lim = Math.floor(0x100000000 / range) * range; for (;;) { const x = hash32(sc.seed, n++); if (x < lim) return x % range; } };
  const rarityOf = Object.fromEntries(cat.characters.map((c) => [c.id, c.rarity])) as Record<string, CompRarity>;
  const players: PState[] = [];
  for (const p of PROFILES) for (let i = 0; i < sc.players; i++) players.push({ profile: p, credits: 0, essence: 0, skinFrags: 0, skins: 0, relicFrags: 0, charFrags: {}, owned: {}, activeDays: 0, wins: 0, weekly: 0, wealthHistory: [], m: Object.fromEntries(M_KEYS.map((k) => [k, 0])) });
  const listings: { seller: PState; rarity: CompRarity; perfect: boolean; price: number; charId: string }[] = [];
  const snaps: Snapshot[] = []; const checkpoints = new Set(sc.checkpoints ?? [7, 30, 90, 365]);

  const addCredits = (p: PState, x: number) => { p.credits += x; p.m.creditsCreated += x; };
  const receiveUnit = (p: PState, charId: string, perfect: boolean) => {
    const r = rarityOf[charId]; p.m.charsIssued++;
    if (r === 'mitico') p.m.mythics++; if (r === 'lendario') p.m.legendaries++; if (perfect) p.m.perfects++; if (charId === 'zed') p.m.zed++;
    const have = p.owned[charId] ?? 0; if (have > 0) p.m.duplicates++;
    if (have < p.profile.keepCopies || perfect) { p.owned[charId] = have + 1; return; }
    // surplus copy
    switch (p.profile.discardTo) {
      case 'credits': p.m.charsDiscarded++; addCredits(p, cfg.discard.credits[r]); break;
      case 'fragments': p.m.charsDiscarded++; p.charFrags[charId] = (p.charFrags[charId] ?? 0) + cfg.discard.fragments[r]; p.m.charFragments += cfg.discard.fragments[r]; break;
      case 'market': listings.push({ seller: p, rarity: r, perfect, price: A.marketPrice[r], charId }); break;
      default: p.owned[charId] = have + 1;
    }
  };
  const openRecruit = (p: PState, tier: RelicTier) => {
    p.m.relicsOpened++; if (tier === 'eclipse') p.m.eclipseRelics++;
    for (const x of rollRecruitRelic(draw, cfg, cat, tier)) {
      if (x.t === 'unit') receiveUnit(p, x.characterId, isPerfect(x.iv));
      else if (x.t === 'credits') addCredits(p, x.amount);
      else if (x.t === 'charFragments') { p.charFrags[x.characterId] = (p.charFrags[x.characterId] ?? 0) + x.amount; p.m.charFragments += x.amount; }
      else if (x.t === 'relicFragments') p.relicFrags += x.amount;
    }
  };
  const openCosmetic = (p: PState, tier: CosmeticRelicTier) => {
    p.m.relicsOpened++;
    for (const x of rollCosmeticRelic(draw, cfg, cat, tier)) {
      if (x.t === 'skinFragment') { p.skinFrags++; p.m.skinFrags++; }
      else if (x.t === 'skin') { p.skins++; p.m.permSkinsFromRelics++; p.m.permSkinsTotal++; }
      else if (x.t === 'essence') { p.essence += x.amount; p.m.essence += x.amount; }
      else if (x.t === 'charFragments') { p.charFrags[x.characterId] = (p.charFrags[x.characterId] ?? 0) + x.amount; p.m.charFragments += x.amount; }
      else if (x.t === 'unit') receiveUnit(p, x.characterId, isPerfect(x.iv));
    }
  };
  const grant = (p: PState, tier: RelicTier) => { p.m.relicsObtained++; openRecruit(p, tier); };
  const avgActivation = cfg.workshop.activationEssence.E2!; // conservative: cheapest tier

  for (let day = 1; day <= sc.days; day++) {
    for (const p of players) {
      const pr = p.profile;
      if (rnd() >= pr.activeProb) { continue; }
      p.activeDays++;
      // matches
      let wins = 0; for (let i = 0; i < pr.matches; i++) { if (rnd() < pr.winRate) { wins++; addCredits(p, A.creditsPerWin); } else addCredits(p, A.creditsPerLoss); if (rnd() < cfg.eclipseBattleChance) { p.m.relicsObtained++; openRecruit(p, 'eclipse'); } }
      p.wins += wins;
      while (p.wins >= A.winsPerRelic) { p.wins -= A.winsPerRelic; grant(p, 'comum'); }
      addCredits(p, A.dailyMissionCredits); grant(p, A.dailyMissionRelic);
      if (++p.weekly >= 7) { p.weekly = 0; grant(p, A.weeklyRelic); }
      if (rnd() < A.bossEpicPerDay) grant(p, 'epico');
      if (rnd() < A.achievementLegendaryPerDay) grant(p, 'lendario');
      if (rnd() < A.cosmeticComumPerDay) { p.m.relicsObtained++; openCosmetic(p, 'comum'); }
      if (rnd() < A.cosmeticRaroPerDay) { p.m.relicsObtained++; openCosmetic(p, 'raro'); }
      if (rnd() < A.cosmeticEpicoPerDay) { p.m.relicsObtained++; openCosmetic(p, 'epico'); }
      // eclipse fragments
      while (p.relicFrags >= cfg.relicFragmentsToEclipse) { p.relicFrags -= cfg.relicFragmentsToEclipse; p.m.relicsObtained++; openRecruit(p, 'eclipse'); }
      // targeted crafting with character fragments
      for (const [cid, f] of Object.entries(p.charFrags)) { const cost = cfg.fragmentsToUnit[rarityOf[cid]]; if (f >= cost && (p.owned[cid] ?? 0) < pr.keepCopies) { p.charFrags[cid] -= cost; p.m.charsFromCraft++; receiveUnit(p, cid, draw(4096, 'craftiv') === 0); } }
      // workshop: activation when affordable, else transform 3 fragments (collector prefers transform)
      while (p.skinFrags >= 1 && p.essence >= avgActivation && pr.id !== 'colecionador') { p.skinFrags--; p.essence -= avgActivation; p.skins++; p.m.activations++; p.m.permSkinsTotal++; }
      while (p.skinFrags >= 3) { p.skinFrags -= 3; p.skins++; p.m.transforms++; p.m.permSkinsTotal++; }
      // buy relics with free credits
      if (pr.buyTier) { const price = cfg.relics[pr.buyTier].priceCredits!; let guard = 0; while (p.credits - price >= pr.creditReserve && guard++ < 20) { p.credits -= price; p.m.creditsRemovedRelics += price; grant(p, pr.buyTier); } }
      // market purchase attempt
      if (listings.length && rnd() < pr.marketBuyProb) {
        const i = Math.floor(rnd() * listings.length); const l = listings[i];
        const price = l.perfect ? l.price * A.perfectPriceMultiplier : l.price;
        if (l.seller !== p && p.credits >= price && rnd() < (1 - sc.fee) ** elasticity) {
          const fee = Math.max(1, Math.floor(price * sc.fee));
          p.credits -= price; l.seller.credits += price - fee; l.seller.m.creditsRemovedFees += fee;
          l.seller.m.marketSales++; l.seller.m.marketVolume += price; listings.splice(i, 1);
          p.owned[l.charId] = (p.owned[l.charId] ?? 0) + 1;
        }
      }
    }
    // stale listings: trader discards for credits after the listing pool grows too big (bounded memory)
    while (listings.length > players.length * 3) { const l = listings.shift()!; l.seller.m.charsDiscarded++; addCredits(l.seller, cfg.discard.credits[l.rarity]); }
    if (checkpoints.has(day)) snaps.push(snapshot(day, players));
  }
  return snaps;

  function snapshot(day: number, ps: PState[]): Snapshot {
    const byProfile = {} as Snapshot['byProfile'];
    for (const pr of PROFILES) {
      const g = ps.filter((p) => p.profile.id === pr.id);
      const metrics = Object.fromEntries(M_KEYS.map((k) => [k, meanCi(g.map((p) => p.m[k]))])) as Record<MKey, { mean: number; ci: [number, number] }>;
      const cpd = meanCi(g.filter((p) => p.activeDays > 0).map((p) => p.m.charsIssued / p.activeDays));
      const cr = g.map((p) => p.credits).sort((a, b) => a - b);
      byProfile[pr.id] = { n: g.length, activeDays: g.reduce((a, p) => a + p.activeDays, 0) / g.length, metrics, charsPerActiveDay: cpd, creditsHeld: { mean: cr.reduce((a, b) => a + b, 0) / cr.length, median: cr[cr.length >> 1] } };
    }
    const totals = Object.fromEntries(M_KEYS.map((k) => [k, ps.reduce((a, p) => a + p.m[k], 0)])) as Snapshot['totals'];
    totals.players = ps.length; totals.playerDays = ps.length * day; totals.activePlayerDays = ps.reduce((a, p) => a + p.activeDays, 0);
    const k = totals.perfects, N = totals.charsIssued;
    return {
      day, byProfile, totals,
      perfectRate: { k, n: N, p: N ? k / N : 0, ci: wilson(k, N) },
      mythicRate: { k: totals.mythics, n: N, p: N ? totals.mythics / N : 0, ci: wilson(totals.mythics, N) },
      gini: gini(ps.map((p) => p.credits)),
      netCreditsPerActiveDay: (totals.creditsCreated - totals.creditsRemovedRelics - totals.creditsRemovedFees) / Math.max(1, totals.activePlayerDays),
      zedPerPlayer: totals.zed / ps.length,
    };
  }
}
export { COMP_RARITIES };
