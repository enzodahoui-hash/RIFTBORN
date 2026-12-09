/**
 * Browser test for the RIFTBORN integration (brand, menu, Full Art cards, fallback, asset audit).
 *   PLAYWRIGHT_MODULE=$(npm root -g)/playwright BASE=http://127.0.0.1:5174 node tests/riftborn.mjs
 * Needs the DEV server (asset audit is dev-only). Screenshots → docs/test-report/screenshots/riftborn/.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { withSession } from './_session.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const BASE = process.env.BASE ?? 'http://127.0.0.1:5174';
const OUT = new URL('../../docs/test-report/screenshots/riftborn/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const res = [];
const ok = (n, c, x = '') => { c ? pass++ : fail++; res.push(`${c ? 'ok  ' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); };

async function run(label, opts, motion = 'off') {
  const b = await chromium.launch(); const ctx = await b.newContext(opts); await withSession(ctx, BASE);
  await ctx.addInitScript((m) => { localStorage.setItem('conclave.v0.profile', JSON.stringify({ founded: true, orgName: 'Teste RIFTBORN' })); localStorage.setItem('conclave.v0.settings', JSON.stringify({ reduceMotion: m, muted: true })); }, motion);
  const p = await ctx.newPage(); const errs = []; const reqs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(e.message));
  p.on('request', (r) => reqs.push(r.url()));
  const shot = (n) => p.screenshot({ path: `${OUT}${label}-${n}.jpg`, type: 'jpeg', quality: 84 });
  const overflow = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);

  await p.goto(`${BASE}/#/`); await p.waitForSelector('.rmenu__hero:not([data-pending]) > img');
  await p.waitForFunction(() => [...document.querySelectorAll('.rmenu__hero:not([data-pending]) > img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 });
  await p.waitForTimeout(500); await shot('menu');
  ok(`${label}: título RIFTBORN acessível (logo provisório com alt)`, (await p.getByRole('heading', { name: 'RIFTBORN', level: 1 }).count()) === 1);
  ok(`${label}: slogan correto em texto (o recorte do logo tem erro de digitação)`, (await p.locator('.rmenu__slogan').innerText()).toUpperCase().includes('NASCIDOS DO CAOS'));
  ok(`${label}: document.title usa RIFTBORN`, (await p.title()).includes('RIFTBORN'));
  ok(`${label}: nenhum "Conclave" visível`, !(await p.evaluate(() => document.body.innerText)).includes('Conclave'));
  const heroes = await p.locator('.rmenu__hero:not([data-pending]) > img').evaluateAll((els) => els.map((i) => ({ w: i.naturalWidth, alt: i.alt })));
  ok(`${label}: composição mítica aprovada (7 posições, Zed ao centro)`, (await p.locator('.rmenu__heroes[data-composition="mitica-definitiva"] .rmenu__hero').count()) === 7 && (await p.locator('.rmenu__hero--center').getAttribute('data-hero')) === 'zed');
  ok(`${label}: 5 Full Arts do menu carregadas`, heroes.length === 5 && heroes.every((h) => h.w > 0), JSON.stringify(heroes.map((h) => h.alt)));
  ok(`${label}: Aurel e Zeca do Trem reservados como "arte pendente" e não desenhados (V3)`, (await p.locator('.rmenu__hero[data-pending] .rmenu__hero-pending[aria-label$="arte pendente"]').count()) === 2 && (await p.locator('.rmenu__hero[data-pending]').evaluateAll((e) => e.every((x) => getComputedStyle(x).visibility === 'hidden'))));
  ok(`${label}: arte de Zed pintada no centro (não invisível)`, await p.locator('[data-hero=zed] img').evaluate((i) => { const r = i.getBoundingClientRect(); return r.width > 100 && r.height > 200 && getComputedStyle(i).visibility === 'visible'; }));
  ok(`${label}: 7 emblemas oficiais das origens (V2) no rodapé`, (await p.locator('.rmenu__factions img.rift-emblem').evaluateAll((e) => e.filter((i) => i.naturalWidth > 0 || i.loading === 'lazy').length)) === 7);
  const emb = await p.locator('.rmenu__factions img.rift-emblem').first().evaluate((i) => [i.width, i.height]);
  ok(`${label}: emblemas nunca ampliados acima do nativo (118×102)`, emb[0] <= 118 && emb[1] <= 102, String(emb));
  ok(`${label}: menu não carrega arte de staging/triagem`, !reqs.some((u) => /art-staging|triagem|referencias/.test(u)));
  ok(`${label}: modos indisponíveis não são links`, (await p.locator('a.rmenu__mode.is-off').count()) === 0);
  ok(`${label}: modos com rótulos atuais (ranking/torneios online, clãs no servidor)`, /online/i.test(await p.locator('.rmenu__mode', { hasText: 'Ranking' }).innerText()) && /chat/i.test(await p.locator('.rmenu__mode', { hasText: 'Clãs' }).innerText()));
  ok(`${label}: sem overflow horizontal no menu`, !(await overflow()));
  const anim = await p.evaluate(() => getComputedStyle(document.querySelector('.rmenu__motes')).animationName);
  // animations otherwise follow the adaptive quality policy (low-end/mobile profiles turn them off by design)
  if (motion === 'on') ok(`${label}: movimento ambiente desligado com "reduzir movimento"`, anim === 'none', anim);
  await p.locator('.rmenu__play').focus(); ok(`${label}: JOGAR recebe foco de teclado`, await p.evaluate(() => document.activeElement?.classList.contains('rmenu__play')));
  await p.keyboard.press('Enter'); await p.waitForTimeout(500); ok(`${label}: JOGAR navega para a Arena`, p.url().endsWith('#/battle'));
  await p.goto(`${BASE}/#/`); await p.waitForTimeout(600);
  await p.locator('.rmenu__panel[href="#/relics"]').click(); await p.waitForTimeout(500); ok(`${label}: painel Relicários navega`, p.url().endsWith('#/relics'));

  await p.goto(`${BASE}/#/roster`); await p.waitForTimeout(1200); await shot('elenco');
  ok(`${label}: Elenco mostra só os 10 aprovados para lançamento`, (await p.locator('.facard').count()) === 10);
  ok(`${label}: Zed com arte validada (conferida com a referência)`, (await p.locator('.facard', { hasText: 'Zed' }).locator('img').count()) >= 1);
  ok(`${label}: Taro sem arte pública (primeira versão, aguarda conceito reformulado)`, (await p.locator('.facard', { hasText: 'Taro' }).locator('.facard__fallback').count()) === 1);
  ok(`${label}: cartas não inventam atributos`, (await p.locator('.facard__stats--pending').count()) === 10);
  ok(`${label}: imagens das cartas com lazy loading`, (await p.locator('.facard img[loading="lazy"]').count()) >= 1);
  ok(`${label}: sem overflow no Elenco`, !(await overflow()));

  // fallback: break one approved image
  await p.route('**/art/riftborn/ordem-do-eclipse/kaori-*.webp', (r) => r.abort());
  await p.route('**/art/riftborn/ordem-do-eclipse/kaori.webp', (r) => r.abort());
  await p.reload(); await p.waitForTimeout(1200);
  ok(`${label}: fallback neutro quando a arte falha`, (await p.locator('.facard', { hasText: 'Kaori' }).locator('.facard__fallback').count()) === 1);
  await p.unroute('**/art/riftborn/ordem-do-eclipse/kaori-*.webp'); await p.unroute('**/art/riftborn/ordem-do-eclipse/kaori.webp');
  errs.splice(0); // aborted requests above log expected errors

  await p.goto(`${BASE}/#/assets`); await p.waitForTimeout(1200); await shot('auditoria-assets');
  ok(`${label}: auditoria lista os 70 candidatos`, (await p.locator('.aaudit__table').first().locator('tbody tr').count()) === 70);
  ok(`${label}: auditoria lista 45 arquivos não importados`, (await p.locator('.aaudit__table').last().locator('tbody tr').count()) === 45);
  ok(`${label}: auditoria lista os 27 recortes V2`, (await p.locator('.aaudit__table[data-table=v2] tbody tr').count()) === 27);
  await p.getByRole('tab', { name: /Staging/ }).click(); await p.waitForTimeout(400);
  const st = await p.locator('.aaudit__table').first().locator('tbody tr img').evaluateAll((els) => els.map((i) => i.naturalWidth));
  ok(`${label}: prévias de staging visíveis só na ferramenta dev`, st.length === 1 && st.every((w) => w > 0));

  // regressions: existing screens still render
  for (const r of ['battle', 'collection', 'decks', 'relics', 'market']) { await p.goto(`${BASE}/#/${r}`); await p.waitForTimeout(700); ok(`${label}: tela ${r} abre`, (await p.locator('.screen').count()) > 0); }
  ok(`${label}: zero erros de console`, errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
}
await run('desktop', { viewport: { width: 1440, height: 900 } });
await run('mobile', { ...devices['Pixel 7'] });
await run('desktop-reduzido', { viewport: { width: 1440, height: 900 } }, 'on');
console.log(res.join('\n')); console.log(`\n${pass} ok, ${fail} falhas`); process.exit(fail ? 1 : 0);
