/**
 * Accounts and sessions (ADR 0010). Passwords: scrypt with a per-account salt; constant-time compare.
 * Session tokens: 32 random bytes returned once to the client; only SHA-256(token) is stored.
 */
import { randomBytes, scryptSync, timingSafeEqual, createHash, randomUUID } from 'node:crypto';
import { type Db, tx, auditLog } from './db.ts';

export const AUTH = { sessionTtlMs: 7 * 24 * 3600_000, minPassword: 8, maxPassword: 200, scryptN: 16384 } as const;
const USER_RE = /^[a-zA-Z0-9_.-]{3,24}$/;

export type AuthCode = 'BAD_INPUT' | 'TAKEN' | 'BAD_CREDENTIALS' | 'UNAUTHORIZED' | 'DISABLED';
export class AuthError extends Error { code: AuthCode; constructor(code: AuthCode, msg?: string) { super(msg ?? code); this.code = code; } }
export interface Account { id: string; username: string; displayName: string; role: 'player' | 'admin'; createdAt: number }

const hashPw = (pw: string, salt: Buffer) => scryptSync(pw, salt, 64, { N: AUTH.scryptN, r: 8, p: 1 });
const sha = (t: string) => createHash('sha256').update(t).digest('hex');

export function validateCredentials(username: unknown, password: unknown): { username: string; password: string } {
  if (typeof username !== 'string' || !USER_RE.test(username)) throw new AuthError('BAD_INPUT', 'Usuário: 3–24 caracteres (letras, números, _ . -).');
  if (typeof password !== 'string' || password.length < AUTH.minPassword || password.length > AUTH.maxPassword) throw new AuthError('BAD_INPUT', `Senha: ${AUTH.minPassword}–${AUTH.maxPassword} caracteres.`);
  return { username, password };
}

export function register(db: Db, username: unknown, password: unknown, displayName?: unknown): Account {
  const c = validateCredentials(username, password);
  const name = typeof displayName === 'string' && displayName.trim().length >= 3 && displayName.trim().length <= 28 ? displayName.trim() : c.username;
  const salt = randomBytes(16); const hash = hashPw(c.password, salt);
  const acc: Account = { id: `acc_${randomUUID()}`, username: c.username, displayName: name, role: 'player', createdAt: Date.now() };
  try {
    tx(db, () => {
      db.prepare('INSERT INTO accounts (id, username, display_name, pass_salt, pass_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(acc.id, acc.username, acc.displayName, salt, hash, acc.role, acc.createdAt);
      auditLog(db, acc.id, 'account.register', { username: acc.username });
    });
  } catch (e) { if (String(e).includes('UNIQUE')) throw new AuthError('TAKEN', 'Usuário já existe.'); throw e; }
  return acc;
}

type Row = { id: string; username: string; display_name: string; pass_salt: Uint8Array; pass_hash: Uint8Array; role: 'player' | 'admin'; created_at: number; disabled: number };
const toAcc = (r: Row): Account => ({ id: r.id, username: r.username, displayName: r.display_name, role: r.role, createdAt: r.created_at });

export function login(db: Db, username: unknown, password: unknown, ip = ''): { token: string; account: Account; expiresAt: number } {
  if (typeof username !== 'string' || typeof password !== 'string' || password.length > AUTH.maxPassword) throw new AuthError('BAD_CREDENTIALS');
  const r = db.prepare('SELECT * FROM accounts WHERE username = ?').get(username) as Row | undefined;
  // always run scrypt (no user-enumeration timing difference)
  const salt = r ? Buffer.from(r.pass_salt) : randomBytes(16);
  const h = hashPw(password, salt);
  if (!r || !timingSafeEqual(h, Buffer.from(r.pass_hash))) { auditLog(db, r?.id ?? 'anon', 'account.login_failed', { username }); throw new AuthError('BAD_CREDENTIALS', 'Usuário ou senha incorretos.'); }
  if (r.disabled) throw new AuthError('DISABLED', 'Conta desativada.');
  const token = randomBytes(32).toString('base64url'); const now = Date.now(); const expiresAt = now + AUTH.sessionTtlMs;
  db.prepare('INSERT INTO sessions (token_hash, account_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)').run(sha(token), r.id, now, expiresAt, ip.slice(0, 64));
  auditLog(db, r.id, 'account.login', {});
  return { token, account: toAcc(r), expiresAt };
}

export function authenticate(db: Db, token: unknown): Account {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) throw new AuthError('UNAUTHORIZED');
  const r = db.prepare('SELECT a.*, s.expires_at AS exp FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = ?').get(sha(token)) as (Row & { exp: number }) | undefined;
  if (!r || r.exp < Date.now()) throw new AuthError('UNAUTHORIZED');
  if (r.disabled) throw new AuthError('DISABLED');
  return toAcc(r);
}

export function logout(db: Db, token: string) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token)); }
export function purgeExpiredSessions(db: Db) { return db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now()).changes; }
