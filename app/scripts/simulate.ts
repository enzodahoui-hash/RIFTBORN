// Headless balance simulation. Run: npm run sim [-- n=1500 seed=2026]
// Writes docs/test-report/sim/sim-results.json and docs/test-report/sim/README.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { RULESET } from '../src/combat/content.ts';
import { MODES } from '../src/combat/modes.ts';
import { simulate, pct, type SimReport } from '../src/combat/sim.ts';
import type { Difficulty, Personality } from '../src/combat/ai.ts';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
const N = Number(args.n ?? 1500), SEED = Number(args.seed ?? 2027), NL = Number(args.ladder ?? 400);
const OUT = new URL(`../../docs/test-report/sim/${RULESET.id}/`, import.meta.url).pathname; // one folder per ruleset (history kept)
mkdirSync(OUT, { recursive: true });
const t0 = performance.now();
const P = (difficulty: Difficulty, personality: Personality = 'equilibrada') => ({ difficulty, personality });

const formats: Record<string, SimReport> = {};
for (const id of ['subterranea', 'imperial', 'nexus', 'imortais']) {
  formats[id] = simulate({ n: N, seed: SEED, mode: MODES[id], ruleset: RULESET, p1: P('dificil'), p2: P('dificil') });
  console.log(id, formats[id].feasible ? `ok ${formats[id].config.n}` : formats[id].note);
}
const diffs: Difficulty[] = ['facil', 'normal', 'dificil', 'especialista'];
const ladder: { a: string; b: string; r: SimReport }[] = [];
for (let i = 0; i < diffs.length; i++) for (let j = i + 1; j < diffs.length; j++) {
  // play both seatings to cancel any side effect
  const r1 = simulate({ n: NL / 2, seed: SEED + i * 10 + j, mode: MODES.imperial, ruleset: RULESET, p1: P(diffs[j]), p2: P(diffs[i]) });
  const r2 = simulate({ n: NL / 2, seed: SEED + 100 + i * 10 + j, mode: MODES.imperial, ruleset: RULESET, p1: P(diffs[i]), p2: P(diffs[j]) });
  const merged = { ...r1, p1Win: { ...r1.p1Win, k: r1.p1Win.k + r2.p2Win.k, n: r1.p1Win.n + r2.p2Win.n }, p2Win: { ...r1.p2Win, k: r1.p2Win.k + r2.p1Win.k, n: r1.p2Win.n + r2.p1Win.n }, draws: { ...r1.draws, k: r1.draws.k + r2.draws.k, n: r1.draws.n + r2.draws.n } };
  for (const k of ['p1Win', 'p2Win', 'draws'] as const) { const x = merged[k]; x.p = x.k / x.n; const z = 1.96, p = x.p, n = x.n, d = 1 + z * z / n, c = p + z * z / (2 * n), rr = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); x.ci = [(c - rr) / d, (c + rr) / d]; }
  ladder.push({ a: diffs[j], b: diffs[i], r: merged });
  console.log('ladder', diffs[j], 'vs', diffs[i], pct(merged.p1Win));
}
const pers: Personality[] = ['agressiva', 'defensiva', 'economica', 'imprevisivel', 'energia', 'habilidades'];
const personalities = pers.map(p => ({ p, r: simulate({ n: NL, seed: SEED + 500, mode: MODES.imperial, ruleset: RULESET, p1: P('dificil', p), p2: P('dificil') }) }));
const secs = ((performance.now() - t0) / 1000).toFixed(1);
writeFileSync(OUT + 'sim-results.json', JSON.stringify({ generatedBy: 'scripts/simulate.ts', ruleset: RULESET.id, seed: SEED, n: N, formats, ladder, personalities, seconds: secs }, null, 1));

/* ---------------- markdown report */
const f = (x: number) => (x * 100).toFixed(1) + '%';
const L: string[] = [];
L.push(`# Simulação de balanceamento — ${RULESET.id}`, '', `Gerado por \`npm run sim\` (seed ${SEED}, ${N} partidas por formato, IA Difícil × Difícil, decks legais aleatórios). Tempo: ${secs}s. Intervalos: Wilson 95%.`,
  '', '> Simulação com NPCs, sem jogadores reais. Indica tendências do conteúdo **experimental**; não é veredito de balanceamento. Taxas de vitória isoladas não bastam para julgar uma carta (custo, contexto, origem e frequência pesam).', '');
L.push('## Formatos (20/25/30/40 estrelas)', '', '| Formato | Viável | n | Nocaute | Empate | Decidido por vida | por energia | Rodadas | Energia gasta/jog. | Sobra/jog. | Desempate por iniciativa (rodadas) | Duração estimada |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [id, r] of Object.entries(formats)) L.push(r.feasible ? `| ${MODES[id].name} (${MODES[id].starLimit}★) | sim | ${r.config.n} | ${pct(r.ko)} | ${pct(r.draws)} | ${f(r.byLife.p)} | ${f(r.byEnergy.p)} | ${r.avgRounds} | ${r.avgEnergySpent} | ${r.avgLeftoverEnergy} | ${pct(r.initiativeDecided)} | ~${r.estSeconds}s |` : `| ${MODES[id].name} (${MODES[id].starLimit}★) | **não** | 0 | — | — | — | — | — | — | — | — | ${r.note} |`);
const imp = formats.imperial;
L.push('', '## Personagens — Arena Imperial (25★)', '', '| Personagem | ★ | Raridade | Em mão | Jogado | Vitória de rodada | Vitória de partida c/ carta na mão | Energia média |', '|---|---|---|---|---|---|---|---|');
for (const [id, c] of Object.entries(imp.character).sort((a, b) => b[1].roundWin.p - a[1].roundWin.p)) L.push(`| ${RULESET.characters[id].name} | ${c.stars} | ${c.rarity} | ${c.inHand} | ${c.played} | ${pct(c.roundWin)} | ${pct(c.matchWinWhenInHand)} | ${c.avgEnergy} |`);
L.push('', '## Origens — Arena Imperial', '', '| Origem | Bônus ativo (mãos com a origem) | Vitória com bônus ativo |', '|---|---|---|');
for (const [o, x] of Object.entries(imp.origin)) L.push(`| ${o} | ${pct(x.activeRate)} | ${pct(x.matchWinWhenActive)} |`);
L.push('', '## Raridade e custo (vitória de rodada por carta jogada)', '', '| Raridade | Vitória de rodada |', '|---|---|');
for (const [k, x] of Object.entries(imp.rarity)) L.push(`| ${k} | ${pct(x)} |`);
L.push('', '| Estrelas da carta | Vitória de rodada |', '|---|---|');
for (const [k, x] of Object.entries(imp.perStarRoundWin)) L.push(`| ${k}★ | ${pct(x)} |`);
L.push('', '| Estrelas do deck | Vitória de partida |', '|---|---|');
for (const [k, x] of Object.entries(imp.stars).sort()) L.push(`| ${k} | ${pct(x)} |`);
L.push('', `Energia média investida por rodada (R1..R4): ${imp.energyByRound.join(' · ')}`);
L.push('', `## Escada de dificuldade da IA (Arena Imperial, ${NL} partidas por par, assentos alternados)`, '', '| Mais forte esperado | Contra | Vitória do primeiro | Empate |', '|---|---|---|---|');
for (const x of ladder) L.push(`| ${x.a} | ${x.b} | ${pct(x.r.p1Win)} | ${pct(x.r.draws)} |`);
L.push('', `## Personalidades (Difícil com personalidade × Difícil equilibrada, ${NL} partidas)`, '', '| Personalidade | Vitória | Energia gasta/jog. |', '|---|---|---|');
for (const x of personalities) L.push(`| ${x.p} | ${pct(x.r.p1Win)} | ${x.r.avgEnergySpent} |`);
writeFileSync(OUT + 'README.md', L.join('\n') + '\n');
console.log('done in', secs, 's →', OUT);
