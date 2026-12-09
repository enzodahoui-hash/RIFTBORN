/**
 * Browser suites run against the REAL local server (V5): one fresh account per suite, its session token injected
 * into every context before the app loads. BASE must proxy /api to a running `npm run server`.
 */
let cached = null;
export async function sessionFor(BASE) {
  if (cached) return cached;
  const username = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.slice(0, 20);
  const r = await fetch(`${BASE}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password: 'senha-suite-123', displayName: 'Teste E2E' }) });
  const j = await r.json();
  if (!j.token) throw new Error(`registro falhou: ${JSON.stringify(j)} (o servidor está rodando e o BASE faz proxy de /api?)`);
  cached = { token: j.token, account: j.account };
  return cached;
}
/** Adds the session to a Playwright context (call before the first page.goto). */
export async function withSession(ctx, BASE) {
  const s = await sessionFor(BASE);
  await ctx.addInitScript((v) => { localStorage.setItem('conclave.v0.session', JSON.stringify(v)); }, s);
  return s;
}
