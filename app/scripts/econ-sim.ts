/**
 * Economy Lab runner: `node scripts/econ-sim.ts [playersPerProfile] [seed]`
 * Writes docs/test-report/economy/econ-sim.json and econ-sim.md. Deterministic per seed.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { runEconomySim, PROFILES, SIM_ASSUMPTIONS, type Snapshot } from '../src/economy/sim.ts';
import { ECON_CONFIG, type EconConfig } from '../src/economy/tables.ts';
import { DEMO_CATALOG, makeCatalog, scenario45 } from '../src/economy/catalog.ts';
import { COMP_RARITIES } from '../src/economy/types.ts';

const players = Number(process.argv[2] ?? 150), seed = Number(process.argv[3] ?? 2027);
const out = new URL('../../docs/test-report/economy/', import.meta.url);
mkdirSync(out, { recursive: true });
const S45 = makeCatalog(scenario45(), 'cat-hip45');

/** Alternative B: lower legendary/mythic weights in the top tiers (proposal if supply proves excessive). */
const pct = (a: number[]) => Object.fromEntries(COMP_RARITIES.map((r, i) => [r, a[i]])) as Record<typeof COMP_RARITIES[number], number>;
const ALT_B: EconConfig = { ...ECON_CONFIG, version: 'econ-0.5.0-exp-altB', rarityWeights: {
  comum: pct([56, 27, 12, 4, 0.95, 0.05]), raro: pct([36, 35, 20, 7, 1.85, 0.15]), epico: pct([18, 27, 34, 16, 4.5, 0.5]),
  lendario: pct([8, 14, 28, 33, 15.5, 1.5]), eclipse: pct([2, 8, 20, 32, 32, 6]) } };

const t0 = Date.now();
const runs: Record<string, Snapshot[]> = {};
for (const fee of [0.02, 0.05, 0.1]) runs[`hip45|fee${fee}`] = runEconomySim({ seed, players, days: 365, fee, catalog: S45 });
runs['demo13|fee0.05'] = runEconomySim({ seed, players, days: 365, fee: 0.05, catalog: DEMO_CATALOG });
runs['hip45|fee0.05|altB'] = runEconomySim({ seed, players, days: 365, fee: 0.05, catalog: S45, cfg: ALT_B });
for (const e of [0, 8]) runs[`hip45|fee0.05|elasticity${e}`] = runEconomySim({ seed, players, days: 365, fee: 0.05, catalog: S45, feeElasticity: e });
for (const e of [0, 8]) runs[`hip45|fee0.10|elasticity${e}`] = runEconomySim({ seed, players, days: 365, fee: 0.1, catalog: S45, feeElasticity: e });
const secs = (Date.now() - t0) / 1000;

writeFileSync(new URL('econ-sim.json', out), JSON.stringify({ seed, playersPerProfile: players, config: ECON_CONFIG.version, assumptions: SIM_ASSUMPTIONS, profiles: PROFILES, runs }, null, 1));

const f = (x: number, d = 1) => x.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
const ci = (m: { mean: number; ci: [number, number] }, d = 1) => `${f(m.mean, d)} [${f(m.ci[0], d)}–${f(m.ci[1], d)}]`;
let md = `# Laboratório de Economia — resultados da simulação\n\n> Gerado por \`node scripts/econ-sim.ts ${players} ${seed}\` em ${secs.toFixed(1)} s. Semente **${seed}**, **${players} jogadores por perfil** (${players * PROFILES.length} no total), horizonte 365 dias com cortes em 7/30/90/365.\n> Config: \`${ECON_CONFIG.version}\` (EXPERIMENTAL). Intervalos: IC 95% (média ± 1,96·dp/√n entre jogadores; Wilson para proporções).\n> **Todo comportamento de jogador é hipótese** (ver tabela de premissas). Catálogo \`hip45\` = elenco HIPOTÉTICO de 45 (10 da Ordem do Eclipse), não o catálogo real.\n\n`;
md += `## Premissas de comportamento (hipóteses)\n\n\`\`\`json\n${JSON.stringify(SIM_ASSUMPTIONS, null, 1)}\n\`\`\`\n\n| Perfil | P(ativo/dia) | Partidas/dia | Compra | Reserva | Cópias mantidas | Excedente |\n|---|---:|---:|---|---:|---:|---|\n`;
for (const p of PROFILES) md += `| ${p.label} | ${p.activeProb} | ${p.matches} | ${p.buyTier ?? '—'} | ${p.creditReserve} | ${p.keepCopies === Infinity ? '∞' : p.keepCopies} | ${p.discardTo} |\n`;

const base = runs['hip45|fee0.05'];
md += `\n## Personagens por dia ativo (meta do usuário: ~5–10, todos os métodos) — hip45, taxa 5%\n\n| Perfil | 7 d | 30 d | 90 d | 365 d |\n|---|---|---|---|---|\n`;
for (const p of PROFILES) md += `| ${p.label} | ${base.map((s) => ci(s.byProfile[p.id].charsPerActiveDay)).join(' | ')} |\n`;

md += `\n## Oferta por jogador em 365 dias (média [IC95]) — hip45, taxa 5%\n\n| Perfil | Personagens | Míticos | Lendários | Perfeitos | Zed | Relicários abertos | Eclipse | Duplicatas | Descartados |\n|---|---|---|---|---|---|---|---|---|---|\n`;
const last = base[base.length - 1];
for (const p of PROFILES) { const m = last.byProfile[p.id].metrics; md += `| ${p.label} | ${ci(m.charsIssued, 0)} | ${ci(m.mythics)} | ${ci(m.legendaries)} | ${ci(m.perfects, 2)} | ${ci(m.zed, 2)} | ${ci(m.relicsOpened, 0)} | ${ci(m.eclipseRelics, 2)} | ${ci(m.duplicates, 0)} | ${ci(m.charsDiscarded, 0)} |\n`; }
md += `\nTaxa de perfeitos sobre todas as unidades: **${(last.perfectRate.p * 100).toFixed(4)}%** (k=${last.perfectRate.k}, n=${last.perfectRate.n}, IC95 ${(last.perfectRate.ci[0] * 100).toFixed(4)}–${(last.perfectRate.ci[1] * 100).toFixed(4)}%; teórico 1/4096 = 0,0244%).\n`;
md += `Taxa de míticos sobre todas as unidades: **${(last.mythicRate.p * 100).toFixed(3)}%** (IC95 ${(last.mythicRate.ci[0] * 100).toFixed(3)}–${(last.mythicRate.ci[1] * 100).toFixed(3)}%).\n`;

md += `\n## Cosméticos por jogador em 365 dias — hip45, taxa 5%\n\n| Perfil | Fragmentos de skin | Skins de relicário | Ativações | Transformações 3→1 | Skins permanentes (total) | Essência | Fragmentos de personagem |\n|---|---|---|---|---|---|---|---|\n`;
for (const p of PROFILES) { const m = last.byProfile[p.id].metrics; md += `| ${p.label} | ${ci(m.skinFrags)} | ${ci(m.permSkinsFromRelics, 2)} | ${ci(m.activations)} | ${ci(m.transforms)} | ${ci(m.permSkinsTotal)} | ${ci(m.essence, 0)} | ${ci(m.charFragments, 0)} |\n`; }

md += `\n## Créditos — criação, remoção, concentração\n\n| Cenário | Dia | Criados | Removidos (relicários) | Removidos (taxas) | Líquido por dia ativo | Gini (saldo) | Vendas no mercado |\n|---|---:|---:|---:|---:|---:|---:|---:|\n`;
for (const [k, snaps] of Object.entries(runs)) for (const s of snaps) if (s.day === 30 || s.day === 365) md += `| ${k} | ${s.day} | ${f(s.totals.creditsCreated, 0)} | ${f(s.totals.creditsRemovedRelics, 0)} | ${f(s.totals.creditsRemovedFees, 0)} | ${f(s.netCreditsPerActiveDay)} | ${f(s.gini, 3)} | ${s.totals.marketSales} |\n`;

md += `\n## Oferta de lendários/míticos: tabela §7 vs. alternativa B (hip45, 365 d)\n\n| Tabela | Míticos/jogador (Ativo) | Lendários/jogador (Ativo) | Míticos/jogador (Competitivo) | % míticos no total |\n|---|---|---|---|---|\n`;
for (const k of ['hip45|fee0.05', 'hip45|fee0.05|altB']) { const s = runs[k][runs[k].length - 1]; md += `| ${k.includes('altB') ? 'Alternativa B' : '§7 experimental'} | ${ci(s.byProfile.ativo.metrics.mythics)} | ${ci(s.byProfile.ativo.metrics.legendaries)} | ${ci(s.byProfile.competitivo.metrics.mythics)} | ${(s.mythicRate.p * 100).toFixed(3)}% |\n`; }
md += `\n> Mítico no hip45 = 4 personagens. Com a tabela §7, cada personagem mítico recebe em média (míticos/jogador ÷ 4) cópias por jogador por ano. Veredito sobre "excesso" exige uma meta de escassez aprovada pelo usuário — **INCONCLUSIVO** sem essa meta.\n`;
md += `\n## Limitações\n\n- Preços de mercado são fixos por raridade (hipótese); não há formação de preço, então "inflação" aqui = crescimento do estoque de créditos, não de preços.\n- Elasticidade da taxa é hipótese (ε=${SIM_ASSUMPTIONS.feeElasticity}; sensibilidade ε=0 e ε=8 incluída).\n- Sem simulação de comportamento adversarial (bots/fraude) — coberto por testes de regra, não por esta simulação.\n- Catálogo hip45 é sintético. Re-executar quando o catálogo real de 45 for entregue.\n`;
writeFileSync(new URL('econ-sim.md', out), md);
console.log(`ok ${secs.toFixed(1)}s →`, out.pathname);
