// Frame-rate sampling per route × quality level. Headless Chromium uses SOFTWARE rendering: absolute numbers are a pessimistic
// lower bound, useful for relative comparison between quality levels, NOT a statement about real phones.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
import { withSession } from './_session.mjs';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const BASE = process.argv[2] ?? 'http://127.0.0.1:5173';
const routes = ['', 'collection', 'inspect/u-don-capone-0', 'battle', 'market'];
const sample = (p, ms) => p.evaluate(ms => new Promise(res => { const d = []; let last = performance.now(); const t0 = last; const f = t => { d.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); const avg = d.reduce((s, x) => s + x, 0) / d.length; res({ fps: +(1000 / avg).toFixed(1), p95ms: +d[Math.floor(d.length * .95)].toFixed(1), frames: d.length }); } }; requestAnimationFrame(f); }), ms);
const b = await chromium.launch(); const out = [];
for (const dev of ['desktop', 'mobile']) for (const q of ['low', 'medium', 'high', 'ultra']) {
  const ctx = await b.newContext(dev === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }); await withSession(ctx, BASE);
  const p = await ctx.newPage();
  await p.addInitScript(q => { localStorage.setItem('conclave.v0.settings', JSON.stringify({ quality: q, reduceMotion: 'off', heavyFx: true, volume: { master: .7, music: .5, sfx: .8, ui: .6 }, muted: true, musicOn: false, captions: false, highContrast: false, textScale: 1, demoBadges: true })); localStorage.setItem('conclave.v0.profile', JSON.stringify({ founded: true, orgName: 'Teste', leaderName: 'Teste', avatar: 0, emblem: 0, primary: '#d9a441', secondary: '#7c52ff', motto: '', level: 12, xp: 340, xpNext: 800, coins: 1, gems: 1, energyTokens: 1 })); }, q);
  for (const r of routes) { await p.goto(`${BASE}/#/${r}`); await p.waitForTimeout(1800); const s = await sample(p, 3000); out.push({ device: dev, quality: q, route: '/' + r, ...s }); }
  await ctx.close();
}
await b.close();
writeFileSync(new URL('../../docs/test-report/perf-results.json', import.meta.url).pathname, JSON.stringify(out, null, 2));
console.table(out.map(o => ({ dev: o.device, q: o.quality, route: o.route, fps: o.fps, p95ms: o.p95ms })));
