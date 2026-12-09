/**
 * `npm run backup` → snapshot of the live database (works with the server running).
 * `npm run restore -- <arquivo.db> [--force]` → offline restore (STOP the server first).
 * `npm run backup -- --list` → lists backups.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { backup, restore, listBackups, inspect, describe } from './backup.ts';

const here = dirname(fileURLToPath(import.meta.url));
const dbFile = process.env.RIFTBORN_DB ?? resolve(here, 'data', 'riftborn.db');
const dir = process.env.RIFTBORN_BACKUP_DIR ?? resolve(here, 'data', 'backups');
const [cmd, ...rest] = process.argv.slice(2);
try {
  if (cmd === 'restore') {
    const file = rest.find((a) => !a.startsWith('--'));
    if (!file) throw new Error('informe o arquivo: npm run restore -- <arquivo.db>');
    const r = restore(resolve(file), dbFile, rest.includes('--force'));
    console.log(`Restaurado: ${describe(r.restored)}${r.previous ? `\nBanco anterior guardado em ${r.previous}` : ''}`);
  } else if (rest.includes('--list') || cmd === 'list') {
    const l = listBackups(dir); console.log(l.length ? l.map((f) => describe(inspect(f))).join('\n') : `Nenhum backup em ${dir}`);
  } else {
    if (!existsSync(dbFile)) throw new Error(`banco não encontrado: ${dbFile}`);
    const db = new DatabaseSync(dbFile);
    try { console.log(`Backup criado: ${describe(backup(db, dir))}\nPasta: ${dir}`); } finally { db.close(); }
  }
} catch (e) { console.error(`[backup] ${(e as Error).message}`); process.exit(1); }
