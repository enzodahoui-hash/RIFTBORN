// V5 §4 "testar possibilidade de vitória com deck acessível": starter deck vs each final boss (NPC 'dificil' + mechanic),
// compared with the same NPC without the mechanic. Deterministic per seed. Run: node scripts/boss-sim.ts [n=1000 seed=20261209]
// Writes docs/test-report/sim/bosses/boss-sim.json and README.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { RULESET } from '../src/combat/content.ts';
import { MODES } from '../src/combat/modes.ts';
import { npcEntry, playHeadless, randomDeck } from '../src/combat/local.ts';
import { wilson } from '../src/combat/sim.ts';
import { hash32 } from '../src/combat/rng.ts';
import { BOSS_MUTATORS } from '../src/combat/bosses.ts';
import { ECON_CONFIG } from '../src/economy/tables.ts';
import type { Difficulty } from '../src/combat/ai.ts';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const N = Number(args.n ?? 1000), SEED = Number(args.seed ?? 20261209);
const PLAYER: Difficulty = (args.player as Difficulty) ?? 'normal';
const mode = MODES['pve-treino'];
const OUT = new URL('../../docs/test-report/sim/bosses/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

// accessible deck = the starter characters every account receives (neutral IVs: worst case for the player)
const starter = ECON_CONFIG.starterCharacters.map((id) => ({ unitId: `me-${id}`, characterId: id }));
type Row = { region: string; boss: string; withMech: { k: number; n: number; p: number; ci: [number, number] }; without: { k: number; n: number; p: number; ci: [number, number] } };
const rows: Row[] = [];
const t0 = performance.now();
for (const [region, mut] of Object.entries(BOSS_MUTATORS)) {
  const res = { with: 0, without: 0 };
  for (let i = 0; i < N; i++) {
    const s = hash32(SEED, i * 8 + 1);
    const deck = randomDeck(RULESET, mode, s, starter);
    if (!deck) throw new Error('starter deck is not legal in pve-treino');
    const me = { id: 'me', name: 'Jogador', kind: 'npc' as const, deck, collection: starter };
    const boss = npcEntry(RULESET, mode, hash32(SEED, i * 8 + 2), mut.boss)!;
    const npc = { p1: { difficulty: PLAYER, personality: 'equilibrada' as const, seed: s ^ 0x55 }, p2: { difficulty: 'dificil' as const, personality: 'equilibrada' as const, seed: s ^ 0xaa } };
    const seed = hash32(SEED, i * 8 + 3);
    for (const withMech of [true, false]) {
      const m = playHeadless({ matchId: `b-${region}-${i}`, seed, mode, ruleset: RULESET, p1: me, p2: boss, npc, mutators: withMech ? { p2: mut } : undefined });
      if (m.result?.outcome === 'win' && m.result.winner === 'p1') res[withMech ? 'with' : 'without']++;
    }
  }
  const r = (k: number) => ({ k, n: N, p: k / N, ci: wilson(k, N) });
  rows.push({ region, boss: mut.boss, withMech: r(res.with), without: r(res.without) });
  console.log(region.padEnd(18), mut.boss.padEnd(22), `${(res.with / N * 100).toFixed(1)}% com mecânica`, `${(res.without / N * 100).toFixed(1)}% sem`);
}
const secs = ((performance.now() - t0) / 1000).toFixed(1);
const pc = (x: number) => `${(x * 100).toFixed(1)}%`;
writeFileSync(OUT + 'boss-sim.json', JSON.stringify({ n: N, seed: SEED, player: PLAYER, boss: 'dificil', ruleset: RULESET.id, mode: mode.id, rows }, null, 2));
writeFileSync(OUT + 'README.md', `# Simulação: deck inicial contra os chefes finais (V5-7)

Comando: \`node scripts/boss-sim.ts n=${N} seed=${SEED} player=${PLAYER}\` (em \`app/\`), ${secs} s.
Regras ${RULESET.id}, modo ${mode.id}. Jogador = IA "${PLAYER}" com deck sorteado dos 10 personagens iniciais (IV neutro). Chefe = IA "dificil" com deck sorteado do elenco oficial.
Cada semente joga a MESMA partida com e sem a mecânica (mesmos decks e sorteios), para isolar o efeito.

| Região | Chefe | Vitória do jogador com a mecânica (IC 95%) | Sem a mecânica (IC 95%) |
|---|---|---|---|
${rows.map((r) => `| ${r.region} | ${r.boss} | ${pc(r.withMech.p)} (${pc(r.withMech.ci[0])}–${pc(r.withMech.ci[1])}) | ${pc(r.without.p)} (${pc(r.without.ci[0])}–${pc(r.without.ci[1])}) |`).join('\n')}

**Limites:** a IA representa o jogador (não há dados de jogadores reais); o deck inicial é o pior caso (sem relicários abertos, sem IV); a IA do chefe não lê escolhas secretas.
`);
console.log('ok', secs, 's');
