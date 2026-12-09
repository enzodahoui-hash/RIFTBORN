import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../../server/db.ts';
import { World } from '../../server/econ.ts';
import { register } from '../../server/auth.ts';
import { backup, restore, inspect, listBackups } from '../../server/backup.ts';

test('backup online consistente, rotação, restauração offline com proteção contra voltar no tempo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rb-bk-'));
  try {
    const file = join(dir, 'live.db');
    const db = openDb(file); const world = new World(db);
    const acc = register(db, 'bkuser', 'senha-forte-1', 'Bk');
    world.onboard(acc.id, 'Bk');
    const b1 = backup(db, join(dir, 'bk'), 3, Date.parse('2026-12-09T00:00:00Z'));
    assert.equal(b1.integrity, 'ok'); assert.equal(b1.accounts, 1);
    const v1 = b1.worldVersion!;
    const old = join(dir, 'old-snapshot.db'); copyFileSync(b1.file, old);
    // more value changes after the backup
    world.mutate((s) => { s.now = Date.now(); });
    for (let i = 1; i <= 4; i++) backup(db, join(dir, 'bk'), 3, Date.parse('2026-12-09T00:00:00Z') + i * 1000);
    assert.equal(listBackups(join(dir, 'bk')).length, 3, 'rotação mantém 3');
    db.close();
    // restoring the OLD snapshot over a newer db is refused without --force
    assert.throws(() => restore(old, file), /mais novo/);
    const newest = listBackups(join(dir, 'bk')).at(-1)!;
    const r = restore(newest, file);
    assert.ok(r.previous && existsSync(r.previous), 'banco anterior preservado');
    assert.equal(inspect(file).accounts, 1);
    assert.ok(inspect(file).worldVersion! > v1);
    // the restored db opens and keeps the player's starter pack
    const db2 = openDb(file); const w2 = new World(db2);
    assert.equal(w2.myInventory(acc.id).units.length, 10);
    db2.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
