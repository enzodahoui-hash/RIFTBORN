#!/usr/bin/env node
/**
 * `npm run alpha` — local Alpha in one command (NOT production):
 *   1. opens/migrates the SQLite database (server/data/riftborn.db) — forward-only migrations;
 *   2. idempotent test seed (accounts alpha1 / alpha2 with the normal starter pack);
 *   3. starts the authoritative server on 127.0.0.1:8787 and the client (Vite) on 127.0.0.1:5173.
 * Ctrl+C stops both.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const password = process.env.RIFTBORN_SEED_PASSWORD ?? 'riftborn-alpha';
const env = { ...process.env, RIFTBORN_SEED: '1', RIFTBORN_SEED_PASSWORD: password };
const kids = [];
const run = (name, cmd, args) => {
  const p = spawn(cmd, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (d) => process.stdout.write(`[${name}] ${d}`));
  p.stderr.on('data', (d) => process.stderr.write(`[${name}] ${d}`));
  p.on('exit', (code) => { console.log(`[${name}] encerrado (${code})`); stop(); });
  kids.push(p); return p;
};
let stopping = false;
function stop() { if (stopping) return; stopping = true; for (const k of kids) try { k.kill('SIGTERM'); } catch { /* gone */ } setTimeout(() => process.exit(0), 500); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);

run('servidor', process.execPath, ['server/main.ts']);
run('cliente', process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5173', '--strictPort']);
setTimeout(() => {
  console.log(`
  RIFTBORN Alpha local (não é produção, sem pagamentos reais)
  Abra: http://127.0.0.1:5173/
  Contas de teste: alpha1 / alpha2 — senha: ${password}
  (ou crie uma conta nova na tela de login)
`);
}, 2500);
