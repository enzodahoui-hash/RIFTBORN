/**
 * SQLite backup / restore (V5 pendência "backup do banco"). Online backup with `VACUUM INTO` (consistent snapshot,
 * safe while the server runs), integrity check of the copy, rotation, and an offline restore that refuses to run
 * over a database newer than the backup unless forced. Local Alpha only — not a production DR plan.
 */
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Db } from './db.ts';

export interface BackupInfo { file: string; bytes: number; integrity: string; worldVersion: number | null; accounts: number }

export function inspect(file: string): BackupInfo {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const integrity = String((db.prepare('PRAGMA integrity_check').get() as Record<string, unknown>).integrity_check);
    const w = db.prepare("SELECT version FROM world WHERE id = 'main'").get() as { version: number } | undefined;
    const a = db.prepare('SELECT COUNT(*) AS n FROM accounts').get() as { n: number };
    return { file, bytes: statSync(file).size, integrity, worldVersion: w?.version ?? null, accounts: a.n };
  } finally { db.close(); }
}

/** Consistent online snapshot of `db` into `dir`, then keeps only the newest `keep` backups. */
export function backup(db: Db, dir: string, keep = 10, now = Date.now()): BackupInfo {
  mkdirSync(dir, { recursive: true });
  const stamp = new Date(now).toISOString().replace(/[:.]/g, '-');
  const file = join(dir, `riftborn-${stamp}.db`);
  if (existsSync(file)) throw new Error('backup já existe');
  db.prepare('VACUUM INTO ?').run(file);
  const info = inspect(file);
  if (info.integrity !== 'ok') { unlinkSync(file); throw new Error(`backup corrompido: ${info.integrity}`); }
  const all = readdirSync(dir).filter((f) => /^riftborn-.*\.db$/.test(f)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - keep))) unlinkSync(join(dir, old));
  return info;
}

/**
 * Offline restore: the server MUST be stopped. Verifies the backup, keeps the current database as `<db>.before-restore-<ts>`
 * (never deleted), then copies the backup in place. Refuses if the backup's world version is older than the current one
 * unless `force` (restoring an old snapshot rolls back value: purchases, trades and rewards after it are lost).
 */
export function restore(backupFile: string, dbFile: string, force = false): { restored: BackupInfo; previous?: string } {
  const b = inspect(backupFile);
  if (b.integrity !== 'ok') throw new Error(`backup inválido: ${b.integrity}`);
  let previous: string | undefined;
  if (existsSync(dbFile)) {
    const cur = inspect(dbFile);
    if (!force && (cur.worldVersion ?? 0) > (b.worldVersion ?? 0)) throw new Error(`o banco atual (versão ${cur.worldVersion}) é mais novo que o backup (versão ${b.worldVersion}); use --force para voltar no tempo`);
    previous = `${dbFile}.before-restore-${Date.now()}`;
    renameSync(dbFile, previous);
    for (const ext of ['-wal', '-shm']) if (existsSync(dbFile + ext)) renameSync(dbFile + ext, previous + ext);
  }
  copyFileSync(backupFile, dbFile);
  return { restored: inspect(dbFile), previous };
}

export const listBackups = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => /^riftborn-.*\.db$/.test(f)).sort().map((f) => join(dir, f)) : []);
export const describe = (i: BackupInfo) => `${basename(i.file)} · ${(i.bytes / 1024).toFixed(0)} KiB · integridade ${i.integrity} · mundo v${i.worldVersion} · ${i.accounts} contas`;
