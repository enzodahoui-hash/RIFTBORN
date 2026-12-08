import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { V3_ASSETS, V3_REFERENCES } from '../../src/assets/riftborn-v3.generated.ts';
import { arenaByOrigin, resourceIcon, catalogProblems, ARENA_BY_ORIGIN, RESOURCE_ICON } from '../../src/config/assetCatalog.ts';
import { OFFICIAL_ORIGIN_IDS } from '../../src/domain/types.ts';

const APP = new URL('../../', import.meta.url).pathname;
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');

test('V3: 7 arenas + 8 resources served with recorded SHA-256; Desvio and resources flagged provisional', () => {
  assert.equal(V3_ASSETS.length, 15);
  for (const a of V3_ASSETS) { const f = join(APP, 'public/art/riftborn/v3', a.file); assert.ok(existsSync(f), a.file); assert.equal(sha(f), a.sha256, a.id); }
  assert.equal(V3_ASSETS.find((a) => a.id === 'arena3-desvio-provisorio')!.status, 'recorte_provisorio');
  assert.ok(V3_ASSETS.filter((a) => a.kind === 'resource').every((a) => a.status === 'recorte_provisorio_fundo_opaco'));
});
test('V3: references are documentation only, never served by the app', () => {
  assert.equal(V3_REFERENCES.length, 18);
  for (const r of V3_REFERENCES as { file: string }[]) { assert.ok(existsSync(join(APP, '../docs/art/referencias/v3', r.file)), r.file); }
  const served = readdirSync(join(APP, 'public/art/riftborn/v3'), { recursive: true }).map(String);
  assert.ok(!served.some((f) => /referencias|menu-miticos|neo-arena|estado-anterior/.test(f)));
});
test('V3 catalogue: one arena per official origin, every resource icon resolves, no dangling ids', () => {
  assert.deepEqual(catalogProblems(), []);
  assert.deepEqual(Object.keys(ARENA_BY_ORIGIN).sort(), [...OFFICIAL_ORIGIN_IDS].sort());
  for (const o of OFFICIAL_ORIGIN_IDS) assert.ok(arenaByOrigin(o), o);
  assert.equal(arenaByOrigin('desvio')!.provisional, true);
  assert.equal(arenaByOrigin('ordem-do-eclipse')!.provisional, false);
  for (const k of Object.keys(RESOURCE_ICON)) assert.ok(resourceIcon(k)?.provisional, k);
});
