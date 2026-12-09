import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { openDb } from '../../server/db.ts';
import { createApp } from '../../server/http.ts';

async function tryLogins(hops: string | undefined, xffFor: (i: number) => string) {
  if (hops === undefined) delete process.env.RIFTBORN_PROXY_HOPS; else process.env.RIFTBORN_PROXY_HOPS = hops;
  const db = openDb(':memory:'); const app = createApp(db);
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  const codes: number[] = [];
  for (let i = 0; i < 12; i++) {
    const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': xffFor(i) }, body: JSON.stringify({ username: 'nobody', password: 'errada-123' }) });
    codes.push(r.status); await r.text();
  }
  await new Promise<void>((r) => { app.stop(); app.server.close(() => { db.close(); r(); }); });
  delete process.env.RIFTBORN_PROXY_HOPS;
  return codes;
}

test('limite de login por IP: sem proxy confiável, X-Forwarded-For forjado é ignorado', async () => {
  const codes = await tryLogins(undefined, (i) => `10.0.0.${i}`);
  assert.ok(codes.includes(429), 'trocar o XFF não pode furar o limite');
});

test('atrás de 1 proxy confiável: usa o IP à direita (posto pelo proxy), não o forjado à esquerda', async () => {
  // attacker rotates the LEFT (client-controlled) part; the trusted proxy appends the real address on the right
  const codes = await tryLogins('1', (i) => `6.6.6.${i}, 203.0.113.7`);
  assert.ok(codes.includes(429), 'mesmo IP real → limitado');
  const distinct = await tryLogins('1', (i) => `203.0.113.${i}`);
  assert.ok(!distinct.includes(429), 'clientes reais diferentes não se bloqueiam');
});
