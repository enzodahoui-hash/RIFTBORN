/** Entry point: `npm run server`. Local Alpha host — NOT production (ADR 0010). */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.ts';
import { createApp } from './http.ts';
import { seedAlpha } from './seed.ts';
import { backup, describe } from './backup.ts';

const here = dirname(fileURLToPath(import.meta.url));
const file = process.env.RIFTBORN_DB ?? resolve(here, 'data', 'riftborn.db');
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
const db = openDb(file);
const app = createApp(db);
if (process.env.RIFTBORN_SEED === '1') {
  const pw = process.env.RIFTBORN_SEED_PASSWORD ?? 'riftborn-alpha';
  const r = seedAlpha(db, app.world, pw);
  console.log(`[riftborn] seed de teste: criadas [${r.created.join(', ') || '—'}], já existiam [${r.existing.join(', ') || '—'}]`);
}
const port = Number(process.env.PORT ?? 8787);
// Local only by default. In a container on a hosting service set RIFTBORN_HOST=0.0.0.0 (ADR 0012).
const host = process.env.RIFTBORN_HOST ?? '127.0.0.1';
app.server.listen(port, host, () => { console.log(`[riftborn] servidor em http://${host}:${port} (db: ${file}) — Alpha, NÃO é produção`); });
app.start();
// Automatic snapshot every RIFTBORN_BACKUP_HOURS (default 6; 0 disables). Keeps the newest 10.
const every = Number(process.env.RIFTBORN_BACKUP_HOURS ?? 6);
if (file !== ':memory:' && every > 0) {
  const dir = process.env.RIFTBORN_BACKUP_DIR ?? resolve(here, 'data', 'backups');
  const run = () => { try { console.log(`[riftborn] backup: ${describe(backup(db, dir))}`); } catch (e) { console.error('[riftborn] backup falhou:', (e as Error).message); } };
  run();
  setInterval(run, every * 3600_000).unref();
}
const shutdown = () => { app.stop(); app.server.close(() => { db.close(); process.exit(0); }); };
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
