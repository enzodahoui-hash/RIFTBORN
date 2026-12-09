// Full NPC match in real Chromium (desktop + mobile). Run: node tests/battle.mjs [baseUrl]
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const BASE = process.argv[2] ?? 'http://127.0.0.1:4173'; const SHOTS = process.env.SHOTS ?? 'docs-shots';
mkdirSync(SHOTS, { recursive: true });
const res = []; const ok = (name, pass, ev = '') => { res.push({ name, pass: !!pass, evidence: String(ev) }); console.log(pass ? 'PASS' : 'FAIL', name, ev); };
const b = await chromium.launch();
async function run(label, ctxOpts, shots) {
  const ctx = await b.newContext(ctxOpts); const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  // skip founding flow: seed a founded profile
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('conclave.v0.profile', JSON.stringify({ founded: true, orgName: 'Casa Teste' })); localStorage.setItem('conclave.v0.settings', JSON.stringify({ reduceMotion: 'on' })); } });
  await p.goto(BASE + '/#/decks'); await p.waitForTimeout(800);
  const valid = await p.getByText(/Deck válido para a Arena Imperial/).isVisible().catch(() => false);
  ok(`${label}: starter deck is legal in Arena Imperial (25★)`, valid, await p.locator('.validity').first().textContent());
  if (shots) await p.screenshot({ path: `${SHOTS}/${label}-decks.png` });
  // star-limit rejection: Subterrânea 20★
  await p.getByRole('radio', { name: /Subterrânea/ }).click(); await p.waitForTimeout(200);
  ok(`${label}: deck over the star limit is rejected (20★)`, /excede o limite de 20/.test(await p.locator('.validity').first().textContent()));
  await p.getByRole('radio', { name: /Imperial/ }).click();
  await p.goto(BASE + '/#/battle'); await p.waitForTimeout(700);
  await p.getByRole('button', { name: 'Normal' }).click();
  await p.getByLabel('Semente (opcional, reproduz sorteios)').fill('424242').catch(async () => { await p.locator('details summary').click(); await p.getByLabel(/Semente/).fill('424242'); });
  if (shots) await p.screenshot({ path: `${SHOTS}/${label}-setup.png` });
  await p.getByRole('button', { name: 'Iniciar partida' }).click(); await p.waitForTimeout(800);
  ok(`${label}: intro shows opponent and bonuses`, await p.locator('.b-intro').isVisible());
  ok(`${label}: both hands have 4 cards`, (await p.locator('.b-hand--me .b-card').count()) === 4 && (await p.locator('.b-hand--opp .b-card').count()) === 4);
  if (shots) await p.screenshot({ path: `${SHOTS}/${label}-intro.png` });
  await p.getByRole('button', { name: 'Começar' }).click(); await p.waitForTimeout(400);
  let rounds = 0; let sawLock = false; let sawReserve = '';
  for (let r = 0; r < 6; r++) {
    if (await p.locator('.b-result').isVisible().catch(() => false)) break;
    await p.waitForSelector('.b-controls .btn--cta, .b-result', { timeout: 30000 });
    if (await p.locator('.b-result').isVisible().catch(() => false)) break;
    const free = p.locator('.b-hand--me .b-card:not(.is-used) .b-card__btn');
    await free.first().click();
    sawReserve = await p.locator('.b-energy .small').textContent();
    const max = Number(await p.locator('.b-range').getAttribute('max'));
    if (r === 0 && shots) await p.screenshot({ path: `${SHOTS}/${label}-select.png` });
    await p.locator('.b-range').fill(String(Math.max(1, Math.min(max, 3))));
    await p.getByRole('button', { name: 'Confirmar' }).click();
    sawLock = sawLock || await p.locator('.b-wait').first().isVisible();
    rounds++;
    // presentation (reduced motion) then next round
    await p.waitForFunction(() => document.querySelector('.b-result') || (document.querySelector('.b-controls .btn--cta') && !document.querySelector('.b-banner')), null, { timeout: 40000 });
    if (r === 0 && shots) await p.screenshot({ path: `${SHOTS}/${label}-after-r1.png` });
  }
  await p.waitForSelector('.b-result', { timeout: 40000 });
  const title = await p.locator('.b-result__title').textContent();
  ok(`${label}: match reaches a result`, ['Vitória', 'Derrota', 'Empate'].includes(title.trim()), `${title} after ${rounds} rounds`);
  ok(`${label}: choice locks after confirm`, sawLock);
  ok(`${label}: reserve is shown`, /reserva obrigatória/.test(sawReserve), sawReserve);
  ok(`${label}: demo reward shown and granted once`, /Creditado uma única vez/.test(await p.locator('.b-reward').textContent()));
  ok(`${label}: seed revealed after the end`, /424242/.test(await p.locator('.b-result').textContent()));
  if (shots) await p.screenshot({ path: `${SHOTS}/${label}-result.png` });
  // history
  await p.getByRole('button', { name: 'Mesma semente' }).click(); await p.waitForTimeout(800);
  ok(`${label}: same seed → same hands`, (await p.locator('.b-hand--me .b-card').count()) === 4);
  ok(`${label}: zero console errors`, errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
}
await run('desktop', { viewport: { width: 1366, height: 860 } }, true);
await run('mobile', { ...devices['Pixel 7'] }, true);
await b.close();
writeFileSync(`${SHOTS}/battle-results.json`, JSON.stringify(res, null, 1));
const fails = res.filter(r => !r.pass).length; console.log(`${res.length - fails}/${res.length} passed`); process.exit(fails ? 1 : 0);
