/**
 * IDEMPOTENT LOCAL TEST SEED (`npm run alpha`): two test accounts with the normal starter pack.
 * Running it again changes nothing (accounts exist → skipped; the starter pack has its own idempotency key).
 * Local Alpha only — never run against a shared or production database.
 */
import type { Db } from './db.ts';
import { register, AuthError } from './auth.ts';
import type { World } from './econ.ts';
import { auditLog } from './db.ts';

export const SEED_ACCOUNTS = [
  { username: 'alpha1', displayName: 'Casa Alpha Um' },
  { username: 'alpha2', displayName: 'Casa Alpha Dois' },
];
export function seedAlpha(db: Db, world: World, password: string): { created: string[]; existing: string[] } {
  const created: string[] = [], existing: string[] = [];
  for (const a of SEED_ACCOUNTS) {
    const row = db.prepare('SELECT id FROM accounts WHERE username = ?').get(a.username) as { id: string } | undefined;
    if (row) { existing.push(a.username); continue; }
    try {
      const acc = register(db, a.username, password, a.displayName);
      world.onboard(acc.id, acc.displayName);
      auditLog(db, 'system', 'seed.alpha_account', { username: a.username });
      created.push(a.username);
    } catch (e) { if (e instanceof AuthError && e.code === 'TAKEN') existing.push(a.username); else throw e; }
  }
  return { created, existing };
}
