/**
 * Ranked ladder simulation: `node scripts/ladder-sim.ts [players] [replicates] [seed]`
 * Writes docs/test-report/meta/ladder-sim.json and .md. Deterministic per seed. SYNTHETIC skill model (see src/meta/ladderSim.ts).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { runLadder } from '../src/meta/ladderSim.ts';
import { TIER_IDS, TIER_NAMES } from '../src/meta/ranked.ts';
import { META_CONFIG } from '../src/meta/config.ts';

const players = Number(process.argv[2] ?? 1000), reps = Number(process.argv[3] ?? 20), seed = Number(process.argv[4] ?? 2027);
const out = new URL('../../docs/test-report/meta/', import.meta.url);
mkdirSync(out, { recursive: true });
const ci = (xs: number[]) => { const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n; const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); const h = 2.093 * sd / Math.sqrt(n); return { mean: m, lo: m - h, hi: m + h }; }; // t(0.975, df=19)
const scenarios = [
  { id: 'temporada-1 (60 partidas)', matchesPerSeason: 60, seasons: 1 },
  { id: 'temporada-1 (200 partidas)', matchesPerSeason: 200, seasons: 1 },
  { id: '2 temporadas (200 + reset)', matchesPerSeason: 200, seasons: 2 },
];
const t0 = Date.now();
const res = scenarios.map((sc) => {
  const runs = Array.from({ length: reps }, (_, r) => runLadder({ seed: seed + r, players, skillSd: 200, ...sc }));
  return { id: sc.id, matchesPerSeason: sc.matchesPerSeason, seasons: sc.seasons,
    tierShare: Object.fromEntries(TIER_IDS.map((t) => [t, ci(runs.map((x) => x.tierShare[t]))])),
    spearman: ci(runs.map((x) => x.spearman)), zeroFloor: ci(runs.map((x) => x.zeroFloorShare)), meanPoints: ci(runs.map((x) => x.meanPoints)) };
});
const secs = (Date.now() - t0) / 1000;
writeFileSync(new URL('ladder-sim.json', out), JSON.stringify({ config: META_CONFIG.version, ranked: META_CONFIG.ranked, players, replicates: reps, seed, secs, res }, null, 2));
const pc = (x: { mean: number; lo: number; hi: number }) => `${(100 * x.mean).toFixed(1)}% [${(100 * Math.max(0, x.lo)).toFixed(1)}–${(100 * x.hi).toFixed(1)}]`;
let md = `# Simulação da escada ranqueada (${META_CONFIG.version})\n\n` +
  `Comando: \`node scripts/ladder-sim.ts ${players} ${reps} ${seed}\` · ${players} bots × ${reps} réplicas (sementes ${seed}..${seed + reps - 1}) · ${secs.toFixed(1)} s.\n\n` +
  `**Modelo SINTÉTICO**: habilidade oculta ~ N(1000, 200); P(vitória) = expectativa Elo entre habilidades reais. Não usa o motor de combate, não prevê jogadores reais — serve para verificar a FORMA da escada com os parâmetros de \`META_CONFIG.ranked\`. IC 95% = t de Student entre réplicas.\n\n`;
for (const r of res) {
  md += `## ${r.id}\n\n| Faixa | Parcela dos jogadores (IC 95%) |\n|---|---|\n`;
  for (const t of TIER_IDS) md += `| ${TIER_NAMES[t]} | ${pc(r.tierShare[t])} |\n`;
  md += `\nCorrelação de Spearman habilidade↔pontos: ${r.spearman.mean.toFixed(3)} [${r.spearman.lo.toFixed(3)}–${r.spearman.hi.toFixed(3)}] · no piso (0 pontos): ${pc(r.zeroFloor)} · pontos médios: ${r.meanPoints.mean.toFixed(0)}\n\n`;
}
writeFileSync(new URL('ladder-sim.md', out), md);
console.log(md);
