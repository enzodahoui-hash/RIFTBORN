/**
 * SQLite (node:sqlite, built into Node 22) — ADR 0010. Versioned forward-only migrations, each in a transaction.
 * `openDb(':memory:')` is used by tests; the server uses app/server/data/riftborn.db (git-ignored).
 */
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

/** Forward-only migrations. NEVER edit an applied migration: append a new one. */
export const MIGRATIONS: { id: number; name: string; sql: string }[] = [
  { id: 1, name: 'accounts-sessions', sql: `
    CREATE TABLE accounts (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL,
      pass_salt BLOB NOT NULL, pass_hash BLOB NOT NULL, role TEXT NOT NULL DEFAULT 'player', created_at INTEGER NOT NULL, disabled INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, ip TEXT);
    CREATE INDEX sessions_account ON sessions(account_id);` },
  { id: 2, name: 'world-commands-audit', sql: `
    CREATE TABLE world (id TEXT PRIMARY KEY, version INTEGER NOT NULL, config_version TEXT NOT NULL, state TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE commands (account_id TEXT NOT NULL, idem_key TEXT NOT NULL, name TEXT NOT NULL, fingerprint TEXT NOT NULL, result TEXT NOT NULL, ok INTEGER NOT NULL, at INTEGER NOT NULL,
      PRIMARY KEY (account_id, idem_key));
    CREATE TABLE ledger_journal (seq INTEGER PRIMARY KEY AUTOINCREMENT, world_version INTEGER NOT NULL, entry TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE audit_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, at INTEGER NOT NULL);` },
  { id: 3, name: 'player-data-matches', sql: `
    CREATE TABLE player_docs (account_id TEXT NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL, doc TEXT NOT NULL, version INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, kind));
    CREATE TABLE matches (id TEXT PRIMARY KEY, kind TEXT NOT NULL, p1 TEXT NOT NULL, p2 TEXT NOT NULL, mode TEXT NOT NULL, ruleset TEXT NOT NULL, status TEXT NOT NULL,
      state TEXT NOT NULL, result TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, settled INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX matches_p1 ON matches(p1); CREATE INDEX matches_p2 ON matches(p2);` },
  { id: 4, name: 'clans', sql: `
    CREATE TABLE clans (id TEXT PRIMARY KEY, tag TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL UNIQUE COLLATE NOCASE, doc TEXT NOT NULL,
      version INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE clan_members (account_id TEXT PRIMARY KEY REFERENCES accounts(id), clan_id TEXT NOT NULL REFERENCES clans(id) ON DELETE CASCADE);
    CREATE INDEX clan_members_clan ON clan_members(clan_id);` },
  { id: 5, name: 'tournaments', sql: `
    CREATE TABLE tournaments (id TEXT PRIMARY KEY, size INTEGER NOT NULL, status TEXT NOT NULL, doc TEXT NOT NULL,
      version INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE INDEX tournaments_status ON tournaments(status);` },
];

export function migrate(db: Db): number[] {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL)');
  const done = new Set((db.prepare('SELECT id FROM schema_migrations').all() as { id: number }[]).map((r) => r.id));
  const applied: number[] = [];
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    tx(db, () => { db.exec(m.sql); db.prepare('INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)').run(m.id, m.name, Date.now()); });
    applied.push(m.id);
  }
  return applied;
}

export function openDb(path: string): Db {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrate(db);
  return db;
}

/** Run fn inside one IMMEDIATE transaction (serialises writers). Rolls back on any throw. */
export function tx<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

export function auditLog(db: Db, actor: string, action: string, detail: unknown) {
  db.prepare('INSERT INTO audit_log (actor, action, detail, at) VALUES (?, ?, ?, ?)').run(actor, action, JSON.stringify(detail).slice(0, 4000), Date.now());
}
