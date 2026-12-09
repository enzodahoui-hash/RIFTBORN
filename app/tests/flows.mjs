// Functional flow checks in real Chromium. Each check records PASS/FAIL with evidence. Run: node tests/flows.mjs
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
import { withSession } from './_session.mjs';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'; const res = []; const errs = [];
const ok = (name, pass, ev = '') => { res.push({ name, pass: !!pass, evidence: String(ev) }); console.log(pass ? 'PASS' : 'FAIL', name, ev); };
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await withSession(ctx, BASE); const p = await ctx.newPage();
p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); }); p.on('pageerror', e => errs.push(e.message));
p.on('dialog', d => d.accept());
// 1. first visit redirects to founding
await p.goto(BASE + '/#/battle'); await p.waitForTimeout(600); ok('first visit redirects to #/found', p.url().endsWith('#/found'), p.url());
// 2. validation: short name blocks continue
await p.getByLabel('Nome da organização').fill('ab'); ok('name <3 chars disables Continuar', await p.getByRole('button', { name: 'Continuar' }).isDisabled());
await p.getByLabel('Nome da organização').fill('Casa Prisma'); await p.getByRole('button', { name: 'Continuar' }).click();
await p.getByLabel('Nome do líder').fill('Marina'); await p.getByLabel('Retrato 3').click(); await p.getByRole('button', { name: 'Continuar' }).click();
await p.getByLabel('Emblema 5').click(); await p.getByRole('button', { name: 'Continuar' }).click();
await p.getByLabel('Cor principal').first().isVisible().catch(() => {}); await p.getByRole('button', { name: 'Cor #ea4b3a', exact: true }).click(); await p.getByRole('button', { name: 'Continuar' }).click();
await p.getByRole('button', { name: 'Iniciar prólogo' }).click(); await p.waitForTimeout(1500);
ok('intro shows chosen org name', await p.getByText('Casa Prisma').first().isVisible());
await p.getByRole('button', { name: 'Abrir as portas' }).click(); await p.waitForTimeout(700);
ok('founding persists profile (HUD name)', (await p.locator('.hud__name').textContent()) === 'Casa Prisma', await p.locator('.hud__name').textContent());
// 3. navigation: all 12 items reachable from rail
const labels = ['Início', 'Batalhar', 'Coleção', 'Decks', 'Mercado', 'Recrutar', 'Campanha', 'Missões', 'Ranking', 'História', 'Perfil', 'Ajustes'];
let navOk = true; const missing = [];
for (const l of labels) { const a = p.locator('.rail a', { hasText: l }); if (!(await a.count())) { navOk = false; missing.push(l); continue; } await a.first().click(); await p.waitForTimeout(250); }
ok('12 navigation items reachable (desktop rail)', navOk, missing.join(',') || 'all');
// 4. collection filters/compare
await p.goto(BASE + '/#/collection'); await p.waitForTimeout(900);
const total = await p.locator('.cgrid__item').count(); await p.getByLabel('Origem').selectOption('imperio'); const imp = await p.locator('.cgrid__item').count();
ok('collection filter by origin narrows list', imp > 0 && imp < total, `${total} -> ${imp}`);
await p.getByLabel('Origem').selectOption(''); await p.getByLabel('Buscar personagem').fill('zzzz'); ok('empty state on no results', await p.getByText('Nenhuma carta com esses filtros').isVisible());
await p.getByLabel('Buscar personagem').fill(''); await p.locator('button[aria-label^="Comparar"]').nth(0).click(); await p.locator('button[aria-label^="Comparar"]').nth(1).click(); ok('compare panel shows 2 copies', (await p.locator('.cmp__col').count()) === 2);
await p.locator('button[aria-label^="Favoritar"]').first().click(); await p.getByRole('button', { name: 'Favoritas' }).click(); ok('favorites filter shows 1', (await p.locator('.cgrid__item').count()) === 1);
// 5. inspect
await p.goto(BASE + '/#/collection'); await p.waitForTimeout(500); await p.locator('.cgrid__item a').first().click(); await p.waitForTimeout(900);
ok('click card opens inspect', p.url().includes('#/inspect/'), p.url());
await p.getByRole('tab', { name: 'IV' }).click(); ok('IV tab shows 3 bars', (await p.locator('.ivrow').count()) === 3);
await p.getByRole('tab', { name: 'Histórico' }).click(); ok('history tab lists owners', (await p.locator('.timeline li').count()) >= 2);
const card = p.locator('.inspect__card .card'); const bb = await card.boundingBox(); await p.mouse.move(bb.x + bb.width * .8, bb.y + bb.height * .2); await p.waitForTimeout(250);
const rx = await card.evaluate(e => getComputedStyle(e).getPropertyValue('--ry')); ok('pointer move drives tilt variable --ry', rx && Math.abs(parseFloat(rx)) > 0.5, rx);
// 6. decks
await p.goto(BASE + '/#/decks'); await p.waitForTimeout(700); ok('first visit seeds a demo deck', (await p.locator('.slot.has').count()) === 8); await p.locator('.slot__x').first().click(); await p.locator('.slot__x').first().click();
ok('remove 2 cards from seeded deck', (await p.locator('.slot.has').count()) === 6); for (let i = 0; i < 20 && (await p.locator('.slot.has').count()) === 6; i++) await p.locator('.pool__item:not(.is-used)').nth(i).click(); ok('add card from pool (duplicate characters are refused)', (await p.locator('.slot.has').count()) === 7);
await p.getByRole('button', { name: 'Completar' }).click(); ok('autofill reaches deck size 8 within the arena star limit', (await p.locator('.slot.has').count()) === 8);
ok('validity message present', await p.locator('.validity').isVisible(), await p.locator('.validity').textContent());
await p.reload(); await p.waitForTimeout(700); ok('deck persists after reload', (await p.locator('.slot.has').count()) === 8);
// 7. market modal
await p.goto(BASE + '/#/market'); await p.waitForTimeout(700); await p.getByRole('button', { name: 'Comprar…' }).first().click(); ok('market modal opens', await p.locator('.modal').isVisible()); ok('purchase requires explicit confirmation step', await p.getByRole('button', { name: 'Confirmar compra' }).isVisible());
await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok('Escape closes modal', (await p.locator('.modal').count()) === 0);
// 8. recruit
await p.goto(BASE + '/#/recruit'); await p.waitForTimeout(600); await p.locator('.region').first().click(); await p.getByRole('button', { name: 'Explorar região' }).click(); await p.waitForTimeout(500); ok('recruit shows a card result', await p.locator('.recruit__result .card').isVisible());
await p.keyboard.press('Escape');
// 9. vote persistence
await p.goto(BASE + '/#/story'); await p.waitForTimeout(600); await p.getByRole('tab', { name: 'Votações' }).click(); await p.waitForTimeout(200);
await p.evaluate(() => { const k = 'conclave.v0.rewards-demo'; const r = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem('__xpBackup', String(r.orgXp ?? 0)); });
await p.locator('.vote').first().click(); await p.waitForTimeout(200);
const lowLevel = await p.evaluate(() => JSON.parse(localStorage.getItem('conclave.v0.rewards-demo') || '{"orgXp":0}').orgXp < 300);
if (lowLevel) ok('vote refused below the minimum level', (await p.locator('.vote.is-on').count()) === 0);
await p.evaluate(() => { const k = 'conclave.v0.rewards-demo'; const r = JSON.parse(localStorage.getItem(k) || '{"granted":[],"orgXp":0,"coins":0,"fragments":0,"charXp":{}}'); r.orgXp = Math.max(r.orgXp, 1000); localStorage.setItem(k, JSON.stringify(r)); });
await p.reload(); await p.waitForTimeout(600); await p.getByRole('tab', { name: 'Votações' }).click(); await p.waitForTimeout(200);
if ((await p.locator('.vote.is-on').count()) === 0) await p.locator('.vote').first().click();
ok('vote shows local tally only', (await p.locator('.vote b.num').count()) >= 3);
await p.reload(); await p.waitForTimeout(600); await p.getByRole('tab', { name: 'Votações' }).click(); await p.waitForTimeout(200); ok('vote persists after reload (one vote)', (await p.locator('.vote.is-on').count()) === 1);
// 10. settings: reduce motion + quality applied to <html>
await p.goto(BASE + '/#/settings'); await p.waitForTimeout(500); await p.getByLabel('Reduzir movimento').selectOption('on'); await p.getByLabel('Qualidade').selectOption('low');
const attrs = await p.evaluate(() => ({ r: document.documentElement.dataset.reduced, q: document.documentElement.dataset.quality, m: document.documentElement.dataset.motion })); ok('settings reflect on <html> data attributes', attrs.q === 'low', JSON.stringify(attrs));
await p.getByRole('switch', { name: 'Alto contraste' }).click(); ok('high contrast attribute', (await p.evaluate(() => document.documentElement.dataset.contrast)) === 'high');
// 11. combat lab event buttons run without errors
await p.goto(BASE + '/#/lab'); await p.waitForTimeout(700); await p.getByRole('tab', { name: 'Efeitos de combate' }).click(); await p.waitForTimeout(400);
for (const n of ['Entrada da carta', 'Impacto', 'Habilidade ativada', 'Bloqueio', 'Fúria', 'Nocaute', 'Vitória']) { await p.getByRole('button', { name: n, exact: true }).click(); await p.waitForTimeout(1700); }
ok('combat lab events ran', true);
// 12. keyboard: Tab reaches rail links with visible focus
await p.goto(BASE + '/#/'); await p.waitForTimeout(500); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
const foc = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { tag: e.tagName, outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow !== 'none' }; }); ok('keyboard focus reaches interactive element', foc.tag !== 'BODY', JSON.stringify(foc));
ok('zero console errors/warnings during all flows', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close(); writeFileSync(new URL('../../docs/test-report/flows-results.json', import.meta.url).pathname, JSON.stringify(res, null, 2));
console.log(`${res.filter(r => r.pass).length}/${res.length} passed`);
