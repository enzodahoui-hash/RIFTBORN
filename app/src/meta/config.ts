/**
 * META CONFIG (GDD modules 08–12) — versioned, EXPERIMENTAL (`meta-0.1.0-exp`).
 * Every number here is a hypothesis for local demonstration and simulation, NOT a production value.
 * Pure data: no DOM, no storage, no clock. Change → bump `version` and note it in docs/game-design/systems/meta.md.
 */
export const META_CONFIG = {
  version: 'meta-0.1.0-exp',
  /* 08 — seasons / events / votes / narrative */
  seasons: { lengthDays: 90, epoch: '2027-01-04', names: ['Temporada do Eclipse', 'Temporada das Ruas', 'Temporada de Ferro', 'Temporada do Véu'] },
  votes: { minOrgLevel: 3 },                       // one vote per eligible player (§08.4)
  /* 09 — progression */
  progression: {
    // XP to go from level L to L+1: fast at first, then slows (§09.12). Unlimited levels (§09.11).
    curve: { base: 120, exponent: 0.75 },
    prestigeEvery: 10,
    rewards: { creditsPerLevel: 40, creditsStepEvery: 5, creditsStep: 10, relicEvery: { comum: 5, raro: 10, lendario: 25 } },
    unlocks: [                                      // features/regions only — never direct power (§09.13)
      { level: 1, id: 'arena', label: 'Arena de Duelo' },
      { level: 2, id: 'missoes', label: 'Missões' },
      { level: 3, id: 'votacoes', label: 'Votações da comunidade' },
      { level: 4, id: 'mercado', label: 'Mercado' },
      { level: 5, id: 'ranqueada', label: 'Partidas ranqueadas' },
      { level: 6, id: 'clas', label: 'Clãs' },
      { level: 8, id: 'torneios', label: 'Torneios' },
      { level: 10, id: 'arquivo', label: 'Arquivo narrativo' },
    ],
  },
  missions: { dailyPerDay: 3, bankMaxDays: 7 },    // accumulable daily missions, no penalty for absence (§09.16/19)
  /* 10 — ranked */
  ranked: {
    divisionsUpTo: 'superior',                     // Escória..Superior have divisions IV..I
    pointsPerDivision: 100,
    mestreAt: 2000, lendaAt: 2600,                 // continuous points above
    desafianteTop: 100,                            // Top 100 among Lenda
    mmr: { start: 1000, k: 32 },
    points: { win: 20, loss: 15, mmrSwing: 8, floor: 0 },
    seasonReset: { keep: 0.5 },                    // partial seasonal reset (§10.29)
    mainArena: 'imperial',                         // 25★ main ladder (§10.23)
  },
  /* 11 — monetization (cosmetic only; payments DISABLED in this stage) */
  monetization: { paymentsEnabled: false, subscriptionEnabled: false, premiumPassPurchasable: false },
  pass: { tiers: 30, xpPerTier: 400 },
  /* 12 — clans */
  clans: { maxMembers: 50, nameMin: 3, nameMax: 24, tagMin: 2, tagMax: 5, chatMax: 280, xpPerLevel: 1000,
    flags: { territories: false, wars: false, alliances: false, diplomacy: false } },
} as const;
export type MetaConfig = typeof META_CONFIG;
