#!/usr/bin/env node
/**
 * V5 §1.5 — ALPHA END-TO-END (real browser, real local server, fresh in-memory database).
 * new account → tutorial (starter pack + NPC match) → reward → open relic → new unit → put it in a deck → battle →
 * unit XP → list the unit → a SECOND account buys it → ownership + deck updated → reload persists →
 * two sessions of the same account → PvP between both accounts with a mid-match reload (reconnection).
 *
 * Usage: node tests/alpha-e2e.mjs   (needs Playwright: PLAYWRIGHT_MODULE or a global install)
 */
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const pwPath = process.env.PLAYWRIGHT_MODULE ?? (() => { try { return resolve(execSync('npm root -g').toString().trim(), 'playwright'); } catch { return 'playwright'; } })();
const { chromium } = require(pwPath);
const API_PORT = 8799, WEB_PORT = 5199, BASE = `http://127.0.0.1:${WEB_PORT}`;
const SHOTS = process.env.E2E_SHOTS ?? resolve(root, 'test-results', 'alpha-e2e');
mkdirSync(SHOTS, { recursive: true });

const results = []; let failed = 0;
const step = async (name, fn) => {
  const t0 = Date.now();
  try { const info = await fn(); results.push({ name, ok: true, ms: Date.now() - t0, info }); console.log(`  ✔ ${name}${info ? ` — ${info}` : ''}`); }
  catch (e) { failed++; results.push({ name, ok: false, ms: Date.now() - t0, info: String(e?.message ?? e) }); console.log(`  ✘ ${name} — ${e?.stack ?? e}`); throw e; }
};
const assert = (c, m) => { if (!c) throw new Error(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const procs = [];
function start(cmd, args, env) {
  const p = spawn(cmd, args, { cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  p.stderr.on('data', (d) => { const s = String(d); if (!/ExperimentalWarning|trace-warnings/.test(s)) process.stderr.write(`[${args[0]}] ${s}`); });
  procs.push(p); return p;
}
async function waitUrl(url, ms = 30000) { const end = Date.now() + ms; while (Date.now() < end) { try { const r = await fetch(url); if (r.ok) return; } catch { /* not yet */ } await sleep(300); } throw new Error(`timeout ${url}`); }

/* --------------------------------------------------------------------------------- page helpers */
const api = (page, method, path, body) => page.evaluate(async ([m, p, b]) => {
  const t = JSON.parse(localStorage.getItem('conclave.v0.session') ?? '{}').token;
  const r = await fetch(p, { method: m, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` }, body: b ? JSON.stringify(b) : undefined });
  return r.json();
}, [method, path, body]);
const state = async (page) => (await api(page, 'GET', '/api/state'));
const myUnitIds = async (page) => { const s = await state(page); return Object.values(s.state.units).filter((u) => u.owner === s.me && !u.destroyed).map((u) => u.id); };

async function register(page, username, org) {
  await page.goto(BASE + '/');
  await page.getByRole('button', { name: 'Nova conta' }).click();
  await page.fill('input[name=username]', username); await page.fill('input[name=displayName]', org); await page.fill('input[name=password]', 'senha-e2e-123');
  await page.getByRole('button', { name: /Criar conta e começar/ }).click();
  await page.waitForFunction(() => location.hash === '#/welcome', null, { timeout: 15000 });
  await page.getByRole('heading', { name: /Baú inicial/ }).waitFor();
  await page.getByRole('button', { name: 'Abrir o baú', exact: true }).click();
  await page.getByRole('button', { name: 'Mostrar todas' }).click().catch(() => {});
  await page.getByRole('heading', { name: 'Próximos passos' }).waitFor();
}
async function login(page, username) {
  await page.goto(BASE + '/');
  await page.fill('input[name=username]', username); await page.fill('input[name=password]', 'senha-e2e-123');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.locator('.hud').waitFor({ timeout: 15000 });
}
/** Play through the Arena UI until the server settlement is shown. `onRound` lets a test interrupt (reconnection). */
async function playToEnd(page, { onRound, timeoutMs = 240000 } = {}) {
  const end = Date.now() + timeoutMs; let rounds = 0;
  while (Date.now() < end) {
    const settle = page.locator('[data-testid=settlement]');
    if (await settle.isVisible().catch(() => false)) {
      await page.waitForFunction(() => !document.querySelector('[data-testid=settlement]')?.textContent?.includes('Consultando'), null, { timeout: 15000 });
      return { rounds, text: await settle.innerText() };
    }
    const intro = page.getByRole('button', { name: 'Começar' });
    if (await intro.isVisible().catch(() => false)) { await intro.click().catch(() => {}); await sleep(300); continue; }
    const confirm = page.getByRole('button', { name: 'Confirmar', exact: true });
    const pick = page.locator('.b-hand--me .b-card__btn:not([disabled])').first();
    // UR-3: the bet panel (with "Confirmar") only opens after a card is picked
    if (!(await confirm.isVisible().catch(() => false)) && await pick.count() && await pick.isVisible().catch(() => false)) { await pick.click({ timeout: 3000 }).catch(() => {}); await sleep(250); }
    if (await confirm.isVisible().catch(() => false)) {
      const card = pick;
      if (await card.count()) {
        if (!(await confirm.click({ timeout: 5000 }).then(() => true, () => false))) { await sleep(300); continue; } rounds++;
        if (onRound) await onRound(rounds);
        await sleep(400); continue;
      }
    }
    const skip = page.getByRole('button', { name: 'Pular animação' });
    if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
    await sleep(350);
  }
  throw new Error('partida não terminou no tempo limite');
}
async function startNpc(page, difficulty = 'Fácil') {
  await page.goto(BASE + '/#/battle');
  await page.getByRole('button', { name: 'Contra NPC' }).click();
  await page.getByRole('button', { name: difficulty, exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar partida' }).click();
  await page.locator('.battle').waitFor({ timeout: 15000 });
}

/* --------------------------------------------------------------------------------- run */
const browser = await (async () => {
  start(process.execPath, ['server/main.ts'], { RIFTBORN_DB: ':memory:', PORT: String(API_PORT) });
  start(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(WEB_PORT), '--strictPort'], { RIFTBORN_API: `http://127.0.0.1:${API_PORT}` });
  await waitUrl(`http://127.0.0.1:${API_PORT}/api/health`); await waitUrl(BASE + '/');
  return chromium.launch();
})();
const errors = [];
const ctxA = await browser.newContext({ viewport: { width: 1366, height: 860 } });
const ctxB = await browser.newContext({ viewport: { width: 1366, height: 860 } });
const A = await ctxA.newPage(), B = await ctxB.newPage();
for (const [n, p] of [['A', A], ['B', B]]) { p.on('pageerror', (e) => console.log('PAGEERROR', n, String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', n, m.text().slice(0, 300)); }); }
for (const [n, p] of [['A', A], ['B', B]]) { p.on('pageerror', (e) => errors.push(`${n} pageerror: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/409|404|Failed to load resource/.test(m.text())) errors.push(`${n} console: ${m.text()}`); }); }

const ctx = {};
try {
  console.log('RIFTBORN Alpha E2E (V5 §1.5)');
  await step('0. save local antigo (pré-V5) é arquivado uma vez e nunca vira valor', async () => {
    await A.goto(BASE + '/');
    await A.evaluate(() => { localStorage.removeItem('conclave.v0.migrated.v5'); localStorage.setItem('conclave.v0.econ', JSON.stringify({ schema: 2, state: { balances: { 'p:me': { credits: 99999 } } } })); localStorage.setItem('conclave.v0.decks', JSON.stringify({ decks: [{ id: 'old', name: 'Deck demo', slots: ['u-kenshi-0'] }], activeId: 'old' })); });
    await A.reload(); await A.waitForTimeout(600);
    const st = await A.evaluate(() => ({ econ: localStorage.getItem('conclave.v0.econ'), decks: localStorage.getItem('conclave.v0.decks'), archive: !!localStorage.getItem('conclave.v0.archive.pre-v5') }));
    assert(st.econ === null && st.archive, `migração não aconteceu: ${JSON.stringify(st)}`);
    ctx.migrated = true; return 'econ/decks antigos arquivados neste aparelho';
  });
  await step('1. conta nova (A) recebe o pacote inicial do servidor', async () => {
    await register(A, 'e2e_alfa', 'Casa Alfa');
    const s = await state(A); const units = Object.values(s.state.units).filter((u) => u.owner === s.me);
    const credits = s.state.balances[`p:${s.me}`]?.credits ?? 0;
    assert(units.length === 8, `esperava 8 unidades, veio ${units.length}`); assert(credits === 600, `esperava 600 créditos (o save antigo de 99 999 não pode contar), veio ${credits}`);
    const d = await api(A, 'GET', '/api/decks'); assert(!JSON.stringify(d).includes('u-kenshi-0'), 'deck demo antigo chegou ao servidor');
    ctx.startUnits = units.map((u) => u.id); ctx.meA = s.me;
    await A.screenshot({ path: `${SHOTS}/01-welcome.png` });
    return `8 unidades (baú inicial), ${credits} créditos`;
  });
  await step('2. deck inicial salvo no servidor só com unidades próprias', async () => {
    await A.goto(BASE + '/#/decks'); await A.locator('.slots').waitFor(); await sleep(1200);
    const d = await api(A, 'GET', '/api/decks');
    assert(d.decks.length >= 1 && d.decks[0].unitIds.length === 8, `deck no servidor: ${JSON.stringify(d.decks.map((x) => x.unitIds.length))}`);
    assert(d.decks[0].unitIds.every((id) => ctx.startUnits.includes(id)), 'deck com unidade que não é da conta');
    assert(d.decks[0].report.ok, 'deck inicial inválido para o servidor');
    return `${d.decks[0].unitIds.length} unidades, válido`;
  });
  await step('3. tutorial: partida contra NPC até o fim, recompensa calculada pelo servidor', async () => {
    await startNpc(A, 'Fácil');
    await A.screenshot({ path: `${SHOTS}/03-battle.png` });
    const r = await playToEnd(A);
    await A.screenshot({ path: `${SHOTS}/03-result.png` });
    assert(/créditos/.test(r.text) && /XP/.test(r.text), `painel sem recompensa: ${r.text}`);
    assert(/tutorial/i.test(r.text), 'relicário do tutorial não apareceu na recompensa');
    const me = await api(A, 'GET', '/api/me');
    assert(me.progress.matches === 1 && me.progress.tutorialDone, `progresso: ${JSON.stringify(me.progress)}`);
    return `${r.rounds} rodadas jogadas · ${r.text.split('\n').slice(1).join(' ').slice(0, 120)}`;
  });
  await step('4. relicário aberto no servidor gera unidade nova', async () => {
    const before = await myUnitIds(A);
    await A.goto(BASE + '/#/relics'); await A.getByText('Inventário de relicários').waitFor();
    await A.locator('.relic-inv').getByRole('button', { name: 'Abrir' }).first().click();
    await sleep(1500);
    await A.screenshot({ path: `${SHOTS}/04-relic.png` });
    const after = await myUnitIds(A);
    const fresh = after.filter((id) => !before.includes(id));
    assert(fresh.length >= 1, `nenhuma unidade nova (antes ${before.length}, depois ${after.length})`);
    ctx.newUnit = fresh[0];
    return `${fresh.length} unidade(s) nova(s): ${fresh[0]}`;
  });
  await step('5. unidade nova colocada no deck pela tela de Decks', async () => {
    const s = await state(A); const nu = s.state.units[ctx.newUnit];
    await A.goto(BASE + '/#/decks'); await A.locator('.slots').waitFor(); await sleep(800);
    const d0 = (await api(A, 'GET', '/api/decks')).decks[0];
    // remove the same character if present (8 DISTINCT characters), else the first slot
    const same = d0.unitIds.find((id) => s.state.units[id]?.characterId === nu.characterId);
    const out = same ?? d0.unitIds[0];
    await A.locator(`[data-slot-unit="${out}"] .slot__x`).click();
    await A.locator(`button[data-unit="${ctx.newUnit}"]`).click();
    await sleep(1500);
    const d1 = (await api(A, 'GET', '/api/decks')).decks[0];
    assert(d1.unitIds.includes(ctx.newUnit), 'servidor não registrou a unidade nova no deck');
    ctx.deckHasNew = d1.report.ok;
    return `deck válido no servidor: ${d1.report.ok}`;
  });
  await step('6. batalha com o deck novo dá XP às unidades', async () => {
    const xp0 = Object.fromEntries(Object.values((await state(A)).state.units).map((u) => [u.id, u.xp ?? 0]));
    if (!ctx.deckHasNew) { await A.goto(BASE + '/#/decks'); await A.getByRole('button', { name: 'Completar' }).click(); await sleep(1200); }
    await startNpc(A, 'Normal');
    const r = await playToEnd(A);
    const xp1 = Object.fromEntries(Object.values((await state(A)).state.units).map((u) => [u.id, u.xp ?? 0]));
    const gained = Object.keys(xp1).filter((id) => xp1[id] > (xp0[id] ?? 0));
    assert(gained.length === 4, `esperava XP em 4 unidades (a mão), veio ${gained.length}`);
    return `${r.rounds} rodadas · XP em ${gained.length} unidades (+${xp1[gained[0]] - (xp0[gained[0]] ?? 0)})`;
  });
  await step('7. A anuncia a unidade nova no mercado (preço fixo)', async () => {
    await A.goto(BASE + `/#/market/vender/${ctx.newUnit}`);
    await A.getByRole('heading', { name: /#/ }).first().waitFor();
    const price = A.locator('label.field:has-text("Preço") input').first();
    await price.fill('120');
    await A.getByRole('button', { name: 'Publicar' }).click(); await sleep(1200);
    const s = await state(A);
    const l = Object.values(s.state.listings).find((x) => x.item.id === ctx.newUnit && x.status === 'open');
    assert(l && l.price === 120, 'anúncio não registrado no servidor'); ctx.listing = l.id;
    const d = (await api(A, 'GET', '/api/decks')).decks[0];
    assert(!d.report.ok || !d.unitIds.includes(ctx.newUnit) || s.state.units[ctx.newUnit].locks.includes('listing'), 'unidade anunciada ainda utilizável');
    return `anúncio ${l.id} a 120`;
  });
  await step('8. conta B (outra sessão) compra o anúncio', async () => {
    await register(B, 'e2e_beta', 'Casa Beta');
    // V5 market showcase: filter to characters with offers, open the character, buy the listed copy
    await B.goto(BASE + '/#/market'); await B.locator('.mk-tile').first().waitFor({ timeout: 15000 });
    await B.getByLabel('Só com ofertas').check(); await B.locator('.mk-tile:not(.is-empty)').first().click();
    await B.locator(`[data-listing="${ctx.listing}"]`).waitFor({ timeout: 15000 });
    await B.locator(`[data-listing="${ctx.listing}"]`).getByRole('button', { name: 'Comprar', exact: true }).click();
    await B.getByRole('button', { name: 'Confirmar compra' }).click(); await sleep(1200);
    await B.screenshot({ path: `${SHOTS}/08-bought.png` });
    const sb = await state(B);
    assert(sb.state.units[ctx.newUnit]?.owner === sb.me, 'B não é dona da unidade');
    assert((sb.state.balances[`p:${sb.me}`]?.credits ?? 0) === 480, `saldo de B: ${sb.state.balances[`p:${sb.me}`]?.credits}`);
    ctx.meB = sb.me;
    return 'B pagou 120 (600 → 480)';
  });
  await step('9. propriedade atualizada para A: unidade saiu do inventário e do deck; A recebeu 120 − 5%', async () => {
    const sa = await state(A);
    assert(!Object.values(sa.state.units).some((u) => u.id === ctx.newUnit && u.owner === sa.me), 'A ainda é dona');
    const d = (await api(A, 'GET', '/api/decks')).decks[0];
    assert(!d.unitIds.includes(ctx.newUnit), 'unidade vendida continua no deck de A');
    const sale = sa.state.sales.find((x) => x.item.id === ctx.newUnit);
    assert(sale && sale.fee === 6, `taxa esperada 6, veio ${sale?.fee}`);
    return `taxa ${sale.fee}, deck com ${d.unitIds.length} unidades`;
  });
  await step('10. recarregar a página mantém tudo (persistência no servidor)', async () => {
    await B.reload(); await B.locator('.hud').waitFor();
    await B.waitForLoadState('networkidle'); await B.goto(BASE + `/#/inspect/${ctx.newUnit}`); await B.locator('.inspect__card').waitFor({ timeout: 10000 });
    await B.goto(BASE + '/#/collection'); await B.locator('.cgrid').waitFor();
    const n = await B.locator('.cgrid__item').count();
    assert(n === 9, `B deveria ver 9 unidades na coleção, viu ${n}`);
    return `B vê ${n} unidades após recarregar`;
  });
  await step('11. duas sessões da mesma conta (A em duas abas/contextos) operam sobre o mesmo inventário', async () => {
    const ctxA2 = await browser.newContext({ viewport: { width: 1200, height: 800 } }); const A2 = await ctxA2.newPage();
    await login(A2, 'e2e_alfa');
    const [u1, u2] = [await myUnitIds(A), await myUnitIds(A2)];
    assert(u1.length === u2.length && u1.every((x) => u2.includes(x)), 'inventários diferentes entre sessões');
    const tok = await A2.evaluate(() => JSON.parse(localStorage.getItem('conclave.v0.session')).token);
    const tok1 = await A.evaluate(() => JSON.parse(localStorage.getItem('conclave.v0.session')).token);
    assert(tok !== tok1, 'sessões deveriam ter tokens distintos');
    await ctxA2.close();
    return `${u1.length} unidades nas duas sessões, tokens distintos`;
  });
  await step('12. PvP casual A × B com recarga no meio da partida (reconexão)', async () => {
    // A sold a deck unit in step 7: the deck is now 7/8 and invalid (correct). Refill it through the Decks screen.
    await A.goto(BASE + '/#/decks'); await A.locator('.slots').waitFor(); await A.getByRole('button', { name: 'Completar' }).click(); await sleep(1500);
    assert((await api(A, 'GET', '/api/decks')).decks[0].report.ok, 'deck de A continua inválido após Completar');
    const go = async (p) => { await p.goto(BASE + '/#/battle'); await p.getByRole('button', { name: 'PvP casual' }).click(); await p.getByRole('button', { name: 'Entrar na fila' }).click(); };
    await go(A); await sleep(800); await go(B);
    await Promise.all([A.locator('.battle').waitFor({ timeout: 30000 }), B.locator('.battle').waitFor({ timeout: 30000 })]);
    await A.screenshot({ path: `${SHOTS}/12-pvp.png` });
    let reloaded = false;
    const pa = playToEnd(A, { onRound: async (n) => {
      if (n === 2 && !reloaded) {
        reloaded = true;
        await A.reload(); await A.locator('.hud').waitFor(); await A.goto(BASE + '/#/battle');
        await A.getByRole('button', { name: 'Retomar partida' }).click({ timeout: 15000 });
        await A.locator('.battle').waitFor({ timeout: 15000 });
      }
    } });
    const pb = playToEnd(B);
    const [ra, rb] = await Promise.all([pa, pb]);
    await A.screenshot({ path: `${SHOTS}/12-pvp-result-A.png` }); await B.screenshot({ path: `${SHOTS}/12-pvp-result-B.png` });
    assert(reloaded, 'não houve recarga');
    const hist = await api(A, 'GET', '/api/matches');
    const pvp = hist.matches.find((m) => m.kind === 'casual');
    assert(pvp && pvp.status === 'over', `PvP não terminou: ${JSON.stringify(hist.matches.slice(0, 2))}`);
    return `A ${ra.text.split('\n')[1] ?? ''} | B ${rb.text.split('\n')[1] ?? ''}`;
  });
  await step('13. missões, calendário de login e passe resgatados pelo servidor', async () => {
    await A.goto(BASE + '/#/missions');
    await A.locator('[data-testid=login-calendar]').waitFor({ timeout: 15000 });
    const c0 = (await api(A, 'GET', '/api/state')).state.balances[`p:${(await api(A, 'GET', '/api/me')).account.id}`]?.credits ?? 0;
    await A.getByRole('button', { name: 'Resgatar dia 1' }).click();
    await A.getByRole('button', { name: 'Volte amanhã' }).waitFor({ timeout: 10000 });
    const row = A.locator('[data-mission="d.play3"]').first();
    await row.getByRole('button', { name: 'Resgatar' }).click();
    await row.getByRole('button', { name: 'Resgatado' }).waitFor({ timeout: 10000 });
    await A.screenshot({ path: `${SHOTS}/13-missoes.png` });
    const q = await api(A, 'GET', '/api/quests');
    assert(q.login.claims === 1, 'login não registrado');
    assert(q.days[0].missions.find((m) => m.id === 'd.play3').claimed, 'missão não marcada');
    const c1 = (await api(A, 'GET', '/api/state')).state.balances[`p:${(await api(A, 'GET', '/api/me')).account.id}`]?.credits ?? 0;
    assert(c1 === c0 + 150, `créditos ${c0} → ${c1} (esperado +50 login +100 missão)`);
    // duplicate claim through the API is refused
    const again = await A.evaluate(async () => { const t = JSON.parse(localStorage.getItem('conclave.v0.session')).token; const r = await fetch('/api/quests/claim', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` }, body: JSON.stringify({ kind: 'mission', id: 'd.play3' }) }); return (await r.json()).code; });
    assert(again === 'ALREADY_CLAIMED', `segundo resgate: ${again}`);
    await A.goto(BASE + '/#/pass'); await A.locator('[data-testid=pass-head]').waitFor();
    await A.screenshot({ path: `${SHOTS}/13-passe.png` });
    return `créditos +${c1 - c0}; passe ${q.pass.xp} XP`;
  });
  await step('14. campanha S1: encontro iniciado pela tela da Campanha e liquidado no servidor', async () => {
    await A.goto(BASE + '/#/campaign');
    await A.locator('[data-testid=campaign-totals]').waitFor({ timeout: 15000 });
    await A.screenshot({ path: `${SHOTS}/14-campanha.png` });
    await A.locator('[data-encounter="s1.ordem-do-eclipse.c1.e1"]').getByRole('link', { name: 'Jogar' }).click();
    await A.locator('[data-testid=campaign-banner]').waitFor({ timeout: 10000 });
    await A.getByRole('button', { name: 'Iniciar encontro' }).click();
    await A.locator('.battle').waitFor({ timeout: 15000 });
    const r = await playToEnd(A);
    const hist = await api(A, 'GET', '/api/matches');
    assert(hist.matches[0].kind === 'npc' && hist.matches[0].status === 'over', 'encontro não terminou');
    const camp = await api(A, 'GET', '/api/campaign');
    const st = (await api(A, 'GET', `/api/match/${hist.matches[0].id}/settlement`)).settlement;
    assert(st?.campaign?.encounter === 's1.ordem-do-eclipse.c1.e1', 'liquidação sem marca de campanha');
    const won = st.result === 'win';
    assert(won ? camp.totals.done === 1 : camp.totals.done === 0, `progresso ${camp.totals.done} com resultado ${st.result}`);
    return `${st.result} em ${r.rounds} rodadas · encontros concluídos ${camp.totals.done}`;
  });
  await step('15. sem erros de página/console', async () => { assert(errors.length === 0, errors.join('\n')); return 'ok'; });
} catch { /* reported by step */ } finally {
  await browser.close().catch(() => {});
  for (const p of procs) try { p.kill('SIGTERM'); } catch { /* gone */ }
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passos OK${failed ? ` · ${failed} FALHA(S)` : ''} · capturas em ${SHOTS}`);
  if (errors.length) console.log('Erros coletados:\n' + errors.join('\n'));
  process.exit(failed ? 1 : 0);
}
