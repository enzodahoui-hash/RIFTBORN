// Real-browser verification (Playwright/Chromium). Run: node tests/e2e.mjs [baseUrl]
// Checks per route and viewport: console errors, horizontal overflow, clipped/offscreen text, small touch targets,
// unlabeled controls, missing alt/aria, frame rate. Writes docs/test-report/e2e-results.json and screenshots.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright'); // Playwright is pre-installed globally in this environment
import { mkdirSync, writeFileSync } from 'node:fs';
import { withSession } from './_session.mjs';
const BASE = process.argv[2] ?? 'http://127.0.0.1:5173';
const OUT = new URL('../../docs/test-report/', import.meta.url).pathname; const SHOTS = OUT + 'screenshots/';
mkdirSync(SHOTS, { recursive: true });
const ROUTES = ['', 'battle', 'collection', 'inspect/u-don-capone-0', 'decks', 'market', 'recruit', 'campaign', 'missions', 'ranking', 'story', 'profile', 'pass', 'clans', 'settings', 'lab'];
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  laptop: { viewport: { width: 1024, height: 700 } },
  tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'mobile-small': { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const results = []; const b = await chromium.launch();
for (const [vname, opts] of Object.entries(VIEWPORTS)) {
  const ctx = await b.newContext(opts); await withSession(ctx, BASE); const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(`[${m.type()}] ${m.text()}`); });
  p.on('pageerror', e => errs.push('[pageerror] ' + e.message));
  p.on('requestfailed', r => errs.push('[requestfailed] ' + r.url()));
  await p.goto(BASE + '/#/found'); await p.waitForTimeout(400);
  for (let i = 0; i < 5; i++) await p.getByRole('button', { name: /Continuar|Iniciar prólogo/ }).click();
  await p.getByRole('button', { name: /Abrir as portas/ }).click(); await p.waitForTimeout(400);
  for (const r of ROUTES) {
    errs.length = 0;
    await p.goto(`${BASE}/#/${r}`); await p.waitForTimeout(1500);
    const m = await p.evaluate(() => {
      const vw = innerWidth; const bad = { overflowX: document.documentElement.scrollWidth > vw + 1, clipped: [], small: [], unlabeled: [] };
      const scr = document.querySelector('.screen'); if (scr && scr.scrollWidth > scr.clientWidth + 1) bad.overflowX = true;
      document.querySelectorAll('.main *').forEach(el => {
        const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        if (el.matches('button,a,[role=button],input,select')) {
          if (!el.closest('.card') && r.right > 0 && r.left < vw && (r.width < 40 || r.height < 36) && !el.closest('.tabs,.seg,.chip,.swatch,.finish-sw')) bad.small.push(`${el.tagName.toLowerCase()}.${(el.className + '').split(' ')[0]} ${Math.round(r.width)}x${Math.round(r.height)}`);
          const name = el.getAttribute('aria-label') || el.textContent?.trim() || el.getAttribute('title') || el.labels?.[0]?.textContent;
          if (!name) bad.unlabeled.push(el.outerHTML.slice(0, 90));
        }
        if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX === 'visible' && el.children.length === 0 && el.textContent && cs.whiteSpace !== 'nowrap' && !el.closest('.card,.cstage,.lab__stage')) bad.clipped.push(`${el.tagName.toLowerCase()}.${(el.className + '').split(' ')[0]}`);
      });
      return bad;
    });
    const shot = `${vname}-${r.replace(/\//g, '_') || 'home'}.png`; await p.screenshot({ path: SHOTS + shot });
    results.push({ viewport: vname, route: '/' + r, consoleErrors: [...errs], ...m, small: [...new Set(m.small)].slice(0, 8), clipped: [...new Set(m.clipped)].slice(0, 8), shot });
  }
  await ctx.close();
}
// frame-rate sample on the arena sequence (desktop) — headless software rendering, so only a lower bound
{
  const ctx = await b.newContext(VIEWPORTS.desktop); await withSession(ctx, BASE); const p = await ctx.newPage();
  await p.goto(BASE + '/#/found'); for (let i = 0; i < 5; i++) await p.getByRole('button', { name: /Continuar|Iniciar prólogo/ }).click();
  await p.getByRole('button', { name: /Abrir as portas/ }).click(); await p.goto(BASE + '/#/battle'); await p.waitForTimeout(800);
  const fps = await p.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
  await p.getByRole('button', { name: 'Iniciar partida' }).click(); await p.getByRole('button', { name: 'Começar' }).click();
  await p.locator('.b-hand--me .b-card__btn').first().click(); const seq = p.getByRole('button', { name: 'Confirmar' }).click();
  const fpsPlaying = await p.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else res(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
  results.push({ perf: { arenaIdleFps: fps, arenaRevealFps: fpsPlaying, note: 'headless Chromium, software GL, sandbox CPU; reveal of round 1 vs NPC' } });
}
await b.close();
writeFileSync(OUT + 'e2e-results.json', JSON.stringify(results, null, 2));
const rows = results.filter(r => r.route);
const bad = rows.filter(r => r.consoleErrors.length || r.overflowX || r.unlabeled.length);
console.log(`routes×viewports: ${rows.length}; with console errors: ${rows.filter(r => r.consoleErrors.length).length}; horizontal overflow: ${rows.filter(r => r.overflowX).length}; unlabeled controls: ${rows.filter(r => r.unlabeled.length).length}; small targets: ${rows.filter(r => r.small.length).length}; clipped text: ${rows.filter(r => r.clipped.length).length}`);
for (const r of bad) console.log(r.viewport, r.route, JSON.stringify({ e: r.consoleErrors.slice(0, 2), ox: r.overflowX, un: r.unlabeled.slice(0, 2) }));
console.log(JSON.stringify(results.at(-1).perf));
