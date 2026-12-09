/**
 * Browser E2E for block D (modules 08–12, local demo). Usage:
 *   PLAYWRIGHT_MODULE=$(npm root -g)/playwright node tests/meta.mjs http://127.0.0.1:5174
 * Writes screenshots to docs/test-report/screenshots/riftborn-d/.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { withSession } from './_session.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const BASE = process.argv[2] ?? process.env.BASE ?? 'http://127.0.0.1:5174';
const OUT = new URL('../../docs/test-report/screenshots/riftborn-d/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

let pass = 0, fail = 0; const results = [];
const check = (name, ok, extra = '') => { (ok ? pass++ : fail++); results.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
// V5: the balance lives on the server; read it through the API with the page's own session
const credits = (p) => p.evaluate(async () => { const t = JSON.parse(localStorage.getItem('conclave.v0.session')).token; const r = await (await fetch('/api/state', { headers: { Authorization: `Bearer ${t}` } })).json(); return r.state.balances[`p:${r.me}`]?.credits ?? 0; });

async function run(label, ctxOpts) {
  const b = await chromium.launch();
  const ctx = await b.newContext(ctxOpts); await withSession(ctx, BASE);
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('conclave.v0.profile')) localStorage.setItem('conclave.v0.profile', JSON.stringify({ founded: true, orgName: 'Teste E2E', leaderName: 'Testadora' }));
    localStorage.setItem('conclave.v0.settings', JSON.stringify({ reduceMotion: 'on', heavyFx: false, muted: true }));
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => p.screenshot({ path: `${OUT}${label}-${n}.jpg`, type: 'jpeg', quality: 82 });
  const go = async (r) => { await p.goto(`${BASE}/#/${r}`); await p.reload(); await p.waitForTimeout(700); };
  const overflow = () => p.evaluate(() => [...document.querySelectorAll('.screen')].some((el) => el.scrollWidth > el.clientWidth + 2));
  const L = (n) => `${label}: ${n}`;

  // --- Ranking
  await go('ranking');
  check(L('ranking: aba do servidor (ranqueada real) abre primeiro'), await p.getByTestId('server-ladder').isVisible());
  await p.getByRole('tab', { name: 'Escada de treino (local)' }).click(); await p.waitForTimeout(200);
  check(L('ranking: minha faixa visível'), await p.getByTestId('my-rank').isVisible());
  const embs = await p.evaluate(() => [...document.querySelectorAll('img.meta-emb')].map((i) => [i.getBoundingClientRect().width, i.naturalWidth]));
  check(L('ranking: 9 emblemas V2 (8 faixas + a sua)'), embs.length === 9, String(embs.length));
  check(L('ranking: emblemas nunca ampliados'), embs.every(([w, n]) => n === 0 || w <= n + 0.5), JSON.stringify(embs.slice(0, 3)));
  check(L('ranking: escada de treino rotulada como local'), /local/i.test(await p.locator('.screen').innerText()));
  check(L('ranking: sem overflow horizontal'), !(await overflow()));
  await shot('ranking');
  await p.getByRole('tab', { name: 'Torneio' }).click(); await p.waitForTimeout(200);
  for (let guard = 0; guard < 10 && !(await p.getByTestId('champion').count()); guard++) { const btn = p.locator('.bracket__m button:not([disabled])').first(); if (!(await btn.count())) break; await btn.click(); await p.waitForTimeout(80); }
  check(L('torneio: chave chega a um campeão'), await p.getByTestId('champion').isVisible());
  await shot('torneio');
  await p.getByRole('tab', { name: 'Replays' }).click(); await p.waitForTimeout(200);
  check(L('replays: estado vazio honesto'), /Nenhum replay|Últimas/.test(await p.locator('.screen').innerText()));

  // --- Profile (V5): level and rewards come from the server; the client has no claim button (no client-side faucet)
  await go('profile');
  check(L('perfil: nível vem do servidor'), /Nível \d+/.test(await p.getByTestId('org-level').innerText()));
  check(L('perfil: sem botão de resgate no cliente'), (await p.getByTestId('progression').getByRole('button', { name: 'Resgatar' }).count()) === 0);
  check(L('perfil: explica que o servidor paga os níveis'), /servidor/i.test(await p.getByTestId('progression').innerText()));
  await shot('perfil');

  // --- Missions
  await go('missions');
  check(L('missões: banco acumulável e calendário'), (await p.getByTestId('mission-bank').isVisible()) && (await p.getByTestId('attendance').isVisible()));
  check(L('missões: banco ≥ 3 no primeiro dia'), /\b([3-9]|1\d|2[01])\b/.test(await p.getByTestId('mission-bank').innerText()));

  // --- Story
  await go('story');
  check(L('história: temporada exibida'), await p.getByTestId('season').isVisible());
  await p.getByRole('tab', { name: 'Mapa' }).click(); await p.waitForTimeout(300);
  const map = await p.evaluate(() => { const i = document.querySelector('img.meta-map'); return i ? [i.getBoundingClientRect().width, i.naturalWidth] : null; });
  check(L('história: mapa V2 não ampliado'), !!map && map[0] <= map[1] + 0.5, JSON.stringify(map));
  await shot('historia-mapa');
  await p.getByRole('tab', { name: 'Arquivo' }).click(); await p.waitForTimeout(200);
  check(L('história: lore do protótipo marcada como legado'), /legado/i.test(await p.locator('.screen').innerText()));

  // --- Pass / shop
  await p.evaluate(() => { const k = 'conclave.v0.meta-demo'; const m = JSON.parse(localStorage.getItem(k)); m.pass.xp = 900; m.pass.claimed = []; localStorage.setItem(k, JSON.stringify(m)); });
  await go('pass');
  check(L('passe: aviso de pagamentos desativados'), await p.getByTestId('payments-off').isVisible());
  const b0 = await credits(p);
  const first = p.locator('.pass-row').nth(1).locator('.pass-cell').first().getByRole('button');
  await first.click(); await p.waitForTimeout(200);
  const b1 = await credits(p);
  check(L('passe: cliente não concede créditos (pendente no servidor)'), b1 === b0, `${b0}→${b1}`);
  check(L('passe: aviso de integração pendente'), /Pendente de integração/i.test(await p.locator('.screen').innerText()));
  check(L('passe: trilha premium bloqueada'), await p.locator('.pass-row').nth(1).locator('.pass-cell').nth(1).getByRole('button').isDisabled());
  await p.getByRole('button', { name: 'Desbloquear premium' }).click(); await p.waitForTimeout(150);
  check(L('passe: premium não desbloqueia'), await p.locator('.pass-row').nth(1).locator('.pass-cell').nth(1).getByRole('button').isDisabled());
  await shot('passe');
  await p.getByRole('tab', { name: 'Loja cosmética' }).click(); await p.waitForTimeout(200);
  const b2 = await credits(p);
  await p.getByTestId('shop-item').first().getByRole('button', { name: 'Comprar' }).click(); await p.waitForTimeout(200);
  check(L('loja: compra recusada, saldo intacto'), (await credits(p)) === b2);
  check(L('passe/loja: sem overflow horizontal'), !(await overflow()));

  // --- Clans
  await p.evaluate(() => { const k = 'conclave.v0.meta-demo'; const m = JSON.parse(localStorage.getItem(k)); m.clans = []; m.myClanId = null; localStorage.setItem(k, JSON.stringify(m)); });
  await go('clans');
  const form = p.getByTestId('clan-create');
  await form.getByLabel('Nome').fill('Lâminas Testadas'); await form.getByLabel('Sigla').fill('x'); await form.getByRole('button', { name: 'Fundar' }).click(); await p.waitForTimeout(150);
  check(L('clãs: sigla inválida recusada'), !(await p.getByTestId('my-clan').count()));
  await form.getByLabel('Sigla').fill('LTX'); await form.getByRole('button', { name: 'Fundar' }).click(); await p.waitForTimeout(250);
  check(L('clãs: clã fundado'), await p.getByTestId('my-clan').isVisible());
  for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: 'Convidar membro simulado' }).click(); await p.waitForTimeout(120); }
  check(L('clãs: membros simulados rotulados'), (await p.locator('.meta-table td', { hasText: '(simulado)' }).count()) === 2);
  await p.getByLabel('Nome do novo cargo').fill('Recrutador'); await p.getByTestId('clan-roles').getByRole('button', { name: 'Salvar cargo' }).click(); await p.waitForTimeout(150);
  check(L('clãs: cargo personalizado criado'), /Recrutador/.test(await p.getByTestId('clan-roles').innerText()));
  await p.getByLabel('Mensagem').fill('veja www.golpe.example'); await p.getByRole('button', { name: 'Enviar' }).click(); await p.waitForTimeout(120);
  check(L('clãs: link no chat recusado'), (await p.locator('.chat p', { hasText: 'golpe' }).count()) === 0);
  await p.getByLabel('Mensagem').fill('boa partida'); await p.getByRole('button', { name: 'Enviar' }).click(); await p.waitForTimeout(120);
  check(L('clãs: mensagem publicada'), (await p.locator('.chat p', { hasText: 'boa partida' }).count()) === 1);
  check(L('clãs: territórios desativados'), /territ/i.test(await p.locator('.meta-off').first().innerText()));
  check(L('clãs: sem overflow horizontal'), !(await overflow()));
  await shot('clas');

  check(L('zero erros de console'), errors.length === 0, errors.slice(0, 3).join(' | '));
  await b.close();
}

await run('desktop', { viewport: { width: 1366, height: 900 } });
await run('mobile', { ...devices['Pixel 7'] });
console.log(results.join('\n'));
console.log(`\n${pass} ok, ${fail} falhas`);
process.exit(fail ? 1 : 0);
