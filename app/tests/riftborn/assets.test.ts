import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { V2_ASSETS, V2_REFERENCES } from '../../src/assets/riftborn-v2.generated.ts';
import { RANK_TIERS, RELIC_ART, catalogProblems, originEmblem, rankEmblem, relicArt, arenaBg, sceneArt } from '../../src/config/assetCatalog.ts';
import { RELIC_TIERS } from '../../src/economy/types.ts';

const APP = new URL('../../', import.meta.url).pathname;
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');

test('V2: 27 provisional crops served with the recorded SHA-256; references are NOT served', () => {
  assert.equal(V2_ASSETS.length, 27);
  for (const a of V2_ASSETS) {
    const f = join(APP, 'public/art/riftborn/v2', a.file);
    assert.ok(existsSync(f), a.file); assert.equal(sha(f), a.sha256, a.id); assert.equal(a.status, 'provisorio_recorte');
  }
  assert.equal(V2_REFERENCES.length, 4);
  for (const r of V2_REFERENCES) { assert.ok(existsSync(join(APP, '../docs/art/referencias', r))); assert.ok(!existsSync(join(APP, 'public', r))); }
});

test('catalogue: 7 origin emblems, 8 rank emblems in order, 5 recruitment relics + cosmetic, workshop, arenas, map, logo', () => {
  assert.deepEqual(catalogProblems(), []);
  for (const o of ['ordem-do-eclipse', 'vertice', 'ferrum', 'coroa-partida', 'instinto', 'veu', 'desvio']) assert.ok(originEmblem(o), o);
  assert.deepEqual(RANK_TIERS.map((t) => t.name), ['Escória', 'Iniciante', 'Mediano', 'Avançado', 'Superior', 'Mestre', 'Lenda', 'Desafiante']);
  for (const t of RANK_TIERS) assert.ok(rankEmblem(t.id), t.id);
  for (const t of RELIC_TIERS) assert.ok(relicArt(t), t);           // every recruitment relic tier of the economy core has art
  assert.ok(relicArt('cosmetico')); assert.equal(Object.keys(RELIC_ART).length, 6);
  assert.ok(arenaBg('imperial')); assert.ok(sceneArt('workshop')); assert.ok(sceneArt('map')); assert.ok(sceneArt('logo'));
  assert.equal(originEmblem('sindicato'), null); // legacy origins keep their vector marks
  assert.ok(V2_ASSETS.every((a) => a.width <= 800 && a.height <= 400), 'crops are small: UI must never upscale them');
});
