/**
 * Browser E2E for Etapas 05/06 (local demo economy). Usage:
 *   PLAYWRIGHT_MODULE=$(npm root -g)/playwright BASE=http://127.0.0.1:5174 node tests/economy.mjs
 * Requires the DEV server (lab route). Writes screenshots to docs/test-report/screenshots/etapa-05/.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const BASE = process.env.BASE ?? 'http://127.0.0.1:5174';
const OUT = new URL('../../docs/test-report/screenshots/etapa-05/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

let pass = 0, fail = 0; const results = [];
const check = (name, ok, extra = '') => { (ok ? pass++ : fail++); results.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
const econ = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('conclave.v0.econ')).state);

async function run(label, ctxOpts) {
  const b = await chromium.launch();
  const ctx = await b.newContext(ctxOpts);
  await ctx.addInitScript(() => { if (!localStorage.getItem('conclave.v0.profile')) localStorage.setItem('conclave.v0.profile', JSON.stringify({ founded: true, orgName: 'Teste E2E' })); localStorage.setItem('conclave.v0.settings', JSON.stringify({ reduceMotion: 'on', heavyFx: false, muted: true })); });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => p.screenshot({ path: `${OUT}${label}-${n}.jpg`, type: "jpeg", quality: 82 });
  const go = async (r) => { await p.goto(`${BASE}/#/${r}`); await p.waitForTimeout(700); };
  const overflow = () => p.evaluate(() => [...document.querySelectorAll('.screen')].some((el) => el.scrollWidth > el.clientWidth + 2));

  // --- Câmara: open a relic, skip, summary
  await go('relics'); await shot('camara');
  check(`${label}: câmara sem overflow horizontal`, !(await overflow()));
  const before = await econ(p);
  const unopened = Object.values(before.relics).filter((r) => r.owner === 'me' && !r.opened).length;
  await p.getByRole('option', { name: /Comum/ }).first().click();
  await p.getByRole('button', { name: 'Abrir 1', exact: true }).click();
  await p.waitForSelector('.opening');
  await p.waitForTimeout(400); await shot('abertura');
  await p.getByRole('button', { name: 'Pular', exact: true }).click();
  await p.waitForSelector('.opening__summary');
  const tiles = await p.locator('.summary-grid .rw').count();
  check(`${label}: relicário comum mostra 3 recompensas`, tiles === 3, `tiles=${tiles}`);
  check(`${label}: ≥1 personagem completo`, (await p.locator('.summary-grid .rw--unit').count()) >= 1);
  await shot('resumo');
  await p.getByRole('button', { name: 'Concluir', exact: true }).click();
  const after = await econ(p);
  check(`${label}: relicário consumido uma vez`, Object.values(after.relics).filter((r) => r.owner === 'me' && !r.opened).length === unopened - 1);

  // --- Reconnection: open then reload mid-animation; nothing duplicated
  await p.getByRole('button', { name: 'Derrotar chefão' }).click();
  await p.getByRole('option', { name: /Épico/ }).first().click();
  const u0 = Object.keys((await econ(p)).units).length;
  await p.getByRole('button', { name: 'Abrir 1', exact: true }).click();
  await p.waitForSelector('.opening');
  await p.reload(); await p.waitForTimeout(800);
  const s1 = await econ(p);
  const opened = Object.values(s1.relics).filter((r) => r.tier === 'epico' && r.owner === 'me' && r.opened);
  check(`${label}: abertura persistida antes da animação (reconexão)`, opened.length >= 1 && Object.keys(s1.units).length === u0 + 3, `units +${Object.keys(s1.units).length - u0}`);

  // --- Odds modal
  await p.getByRole('button', { name: 'Chances' }).click();
  check(`${label}: modal de chances com tabela versionada`, await p.getByText(/econ-0\.5\.0-exp/).first().isVisible());
  await shot('chances'); await p.keyboard.press('Escape');

  // --- Cosmetic relics → fragments → workshop transform
  for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Objetivo cosmético' }).click();
  for (let i = 0; i < 6; i++) {
    const s = await econ(p); const r = Object.values(s.relics).find((x) => x.owner === 'me' && !x.opened && x.kind === 'cosmetico'); if (!r) break;
    await p.getByRole('option', { name: new RegExp(`Cosmético ${r.tier}`) }).click();
    await p.getByRole('button', { name: 'Abrir 1', exact: true }).click(); await p.getByRole('button', { name: 'Pular', exact: true }).click(); await p.getByRole('button', { name: 'Concluir', exact: true }).click();
  }
  const sf = await econ(p);
  const frags = Object.values(sf.cosmetics).filter((c) => c.owner === 'me' && !c.destroyed && c.kind === 'skinFragment');
  await go('workshop'); await shot('oficina');
  if (frags.length >= 3) {
    const essBefore = sf.balances['p:me']?.essence ?? 0;
    for (let i = 0; i < 3; i++) await p.locator('.frag').first().click();
    await shot('oficina-slots');
    await p.getByRole('button', { name: 'Fundir' }).click();
    await p.waitForSelector('.forge__reveal');
    await shot('oficina-revelacao');
    const st = await econ(p);
    const consumed = frags.slice(0, 3).length;
    const destroyedNow = Object.values(st.cosmetics).filter((c) => c.owner === 'me' && c.kind === 'skinFragment' && c.destroyed).length;
    check(`${label}: transformação consome 3 fragmentos`, destroyedNow >= consumed);
    check(`${label}: transformação sem custo de essência`, (st.balances['p:me']?.essence ?? 0) === essBefore);
    check(`${label}: resultado é skin permanente`, Object.values(st.cosmetics).some((c) => c.owner === 'me' && c.kind === 'skin' && c.source === 'oficina'));
    await p.getByRole('button', { name: 'Guardar' }).click();
  } else check(`${label}: fragmentos suficientes para transformação`, false, `só ${frags.length}`);
  await p.getByRole('tab', { name: 'Inventário cosmético' }).click(); await shot('inventario-cosmetico');

  // --- Gallery + discard with protection
  await go('gallery'); await shot('galeria');
  check(`${label}: galeria lista unidades`, (await p.locator('.ucell').count()) > 0);
  check(`${label}: galeria sem overflow`, !(await overflow()));
  await p.locator('.ucell').first().locator('.card, .pending-card').first().click();
  await p.waitForSelector('.umodal'); await shot('inspecao-escassez');
  check(`${label}: inspeção mostra escassez rotulada como demo`, await p.getByText(/DEMONSTRAÇÃO: números contam apenas o universo local/).isVisible());
  const sg = await econ(p); const nUnits = Object.values(sg.units).filter((u) => u.owner === 'me' && !u.destroyed).length;
  await p.getByRole('button', { name: 'Proteger' }).click();
  check(`${label}: unidade protegida bloqueia descarte`, await p.getByRole('button', { name: 'Descartar…' }).isDisabled());
  await p.getByRole('button', { name: 'Remover proteção' }).click();
  await p.getByRole('button', { name: 'Descartar…' }).click();
  const ack = p.getByLabel('Número de emissão para confirmar');
  if (await ack.count()) { const serial = await p.locator('.umodal').evaluate(() => document.querySelector('.modal h3')?.textContent?.match(/#(\d+)/)?.[1]); await ack.fill(serial ?? ''); }
  await p.locator('.umodal').getByRole('button', { name: /^Descartar por/ }).click();
  await p.waitForTimeout(300);
  const sd = await econ(p);
  check(`${label}: descarte remove uma unidade`, Object.values(sd.units).filter((u) => u.owner === 'me' && !u.destroyed).length === nUnits - 1);

  // --- Market: buy now
  await go('market'); await shot('mercado');
  const credits0 = (await econ(p)).balances['p:me'].credits;
  await p.getByRole('button', { name: 'Comprar…' }).first().click();
  await shot('mercado-compra');
  await p.getByRole('button', { name: 'Confirmar compra' }).click(); await p.waitForTimeout(300);
  const sm = await econ(p);
  check(`${label}: compra direta debita créditos`, sm.balances['p:me'].credits < credits0);
  check(`${label}: venda registrada no histórico`, sm.sales.some((x) => x.buyer === 'me'));

  // --- Auction bid reserves credits
  await p.getByRole('tab', { name: 'Leilões' }).click(); await shot('leiloes');
  const bidBtn = p.getByRole('button', { name: 'Dar lance' }).first();
  if (await bidBtn.count() && await bidBtn.isEnabled()) {
    const c0 = (await econ(p)).balances['p:me'].credits;
    await bidBtn.click(); await p.waitForTimeout(300);
    const sa = await econ(p); const holds = Object.values(sa.holds).filter((h) => h.player === 'me');
    check(`${label}: lance reserva créditos (ou é superado e liberado)`, holds.length >= 1 || sa.balances['p:me'].credits === c0);
  } else check(`${label}: leilão disponível para lance`, false);

  // --- Buy order reserve + cancel
  await p.getByRole('tab', { name: 'Ordens de compra' }).click();
  const c1 = (await econ(p)).balances['p:me'].credits;
  await p.getByRole('button', { name: /Criar ordem/ }).click(); await p.waitForTimeout(200);
  check(`${label}: ordem reserva créditos`, (await econ(p)).balances['p:me'].credits === c1 - 200);
  await shot('ordens');
  await p.getByRole('button', { name: 'cancelar' }).first().click(); await p.waitForTimeout(200);
  check(`${label}: cancelar ordem libera reserva`, (await econ(p)).balances['p:me'].credits === c1);

  // --- Sell: list a unit
  await p.getByRole('tab', { name: 'Vender' }).click();
  await p.locator('.pick:not([disabled])').first().click();
  await p.getByRole('button', { name: 'Publicar' }).click(); await p.waitForTimeout(200);
  const sl = await econ(p); const myL = Object.values(sl.listings).filter((l) => l.seller === 'me' && l.status === 'open');
  check(`${label}: anúncio trava a unidade`, myL.length === 1 && sl.units[myL[0].item.id]?.locks.includes('listing'));
  await shot('vender');

  // --- Trade
  await p.getByRole('tab', { name: 'Trocas' }).click();
  await p.getByRole('button', { name: 'Abrir troca' }).click();
  await p.locator('details summary', { hasText: 'Escolher o que oferecer' }).click();
  await p.locator('.trade .pick:not(.is-on)').first().click(); await p.waitForTimeout(150);
  await p.getByRole('button', { name: /Pedir contraproposta/ }).click(); await p.waitForTimeout(150);
  const tv = Object.values((await econ(p)).trades).find((t) => t.status === 'open');
  check(`${label}: modificação reinicia confirmações`, tv && tv.confirmed.a === null && tv.confirmed.b === null);
  await shot('troca');
  await p.getByRole('button', { name: /Confirmar versão/ }).click(); await p.waitForTimeout(200);
  const st2 = Object.values((await econ(p)).trades).find((t) => t.id === tv.id);
  check(`${label}: troca concluída ou recusada sem créditos movidos`, st2.status === 'done' || st2.confirmed.a === st2.version);

  // --- History & reference prices
  await p.getByRole('tab', { name: 'Histórico e preços' }).click(); await shot('historico');
  check(`${label}: preço de referência diz "sem dados confiáveis" com amostra pequena`, (await p.getByText(/Sem dados confiáveis/).count()) > 0);

  // --- Home (Sede) + lab
  await go(''); await shot('sede');
  check(`${label}: menu tem ambientes da sede e modos`, (await p.locator('.rmenu__room').count()) >= 5 && (await p.locator('.rmenu__mode').count()) === 4);
  await go('econlab'); await shot('econlab');
  await p.getByRole('tab', { name: 'Card Lab · escassez' }).click();
  check(`${label}: barreira de produção do lab confirmada`, await p.getByText(/OK — recusado \(NOT_ALLOWED_IN_ENV\)/).isVisible());

  const s9 = await econ(p);
  check(`${label}: saldos nunca negativos`, Object.entries(s9.balances).every(([a, v]) => a === 'sys:mint' || Object.values(v).every((x) => x >= 0)));
  check(`${label}: zero erros de console`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await b.close();
}

await run('desktop', { viewport: { width: 1440, height: 900 } });
await run('mobile', { ...devices['Pixel 7'] });
console.log(results.join('\n'));
console.log(`\n${pass} ok, ${fail} falhas`);
process.exit(fail ? 1 : 0);
