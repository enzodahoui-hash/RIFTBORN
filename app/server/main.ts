/** Entry point: `npm run server`. Local Alpha host — NOT production (ADR 0010). */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.ts';
import { createApp } from './http.ts';

const here = dirname(fileURLToPath(import.meta.url));
const file = process.env.RIFTBORN_DB ?? resolve(here, 'data', 'riftborn.db');
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
const db = openDb(file);
const app = createApp(db);
const port = Number(process.env.PORT ?? 8787);
app.server.listen(port, '127.0.0.1', () => { console.log(`[riftborn] servidor local em http://127.0.0.1:${port} (db: ${file}) — NÃO é produção`); });
app.start();
const shutdown = () => { app.stop(); app.server.close(() => { db.close(); process.exit(0); }); };
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
