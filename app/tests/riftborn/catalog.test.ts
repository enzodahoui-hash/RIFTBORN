import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RIFT_CANDIDATES, RIFT_NOT_IMPORTED } from '../../src/assets/riftborn.generated.ts';
import { USER_ART } from '../../src/art/userArt.ts';

const APP = new URL('../../', import.meta.url).pathname;
const PUB = join(APP, 'public/art/riftborn');
const STAGE = join(APP, 'art-staging/riftborn');
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('catalog: 70 candidates, 7 origins × 10, only the 10 Ordem do Eclipse approved for launch', () => {
  assert.equal(RIFT_CANDIDATES.length, 70);
  assert.equal(new Set(RIFT_CANDIDATES.map((c) => c.id)).size, 70);
  const by = new Map<string, number>(); for (const c of RIFT_CANDIDATES) by.set(c.origin, (by.get(c.origin) ?? 0) + 1);
  assert.deepEqual([...by.values()], Array(7).fill(10));
  const launch = RIFT_CANDIDATES.filter((c) => c.release === 'aprovado');
  assert.equal(launch.length, 10); assert.ok(launch.every((c) => c.origin === 'ordem-do-eclipse'));
});

const VALIDATION = JSON.parse(readFileSync(join(APP, '../docs/art/validacao-identidade.json'), 'utf8')).registros as { id: string; sha256: string; decisao: string }[];

test('every served art is individual_aprovada OR promoted by an identity record with the same SHA-256; files + 480/960 variants exist', () => {
  const served = RIFT_CANDIDATES.filter((c) => c.art?.served);
  assert.equal(served.length, 40);
  for (const c of served) {
    if (c.art!.status !== 'individual_aprovada') {
      const v = VALIDATION.find((x) => x.id === c.id);
      assert.ok(v && v.decisao === 'promover' && v.sha256 === c.art!.sha256, `${c.id} served without a matching validation record`);
      assert.ok(c.art!.validated, c.id);
    }
    const f = join(PUB, c.art!.file); assert.ok(existsSync(f), f); assert.equal(sha(f), c.art!.sha256, c.id);
    for (const w of [480, 960]) assert.ok(existsSync(f.replace(/\.webp$/, `-${w}.webp`)), `${c.id} ${w}`);
  }
});

test('identity validation: the 6 user-approved concepts are promoted; Taro (first version) stays in staging, never public', () => {
  const promoted = RIFT_CANDIDATES.filter((c) => c.art?.validated).map((c) => c.id).sort();
  assert.deepEqual(promoted, ['cartomante-cega', 'homem-da-meia-noite', 'karasu', 'morgana-dos-espelhos', 'oniro', 'zed']);
  const st = RIFT_CANDIDATES.filter((c) => c.art && !c.art.served);
  assert.deepEqual(st.map((c) => c.id), ['taro']);
  assert.equal(VALIDATION.find((v) => v.id === 'taro')?.decisao, 'manter_staging');
  for (const c of st) { assert.ok(existsSync(join(STAGE, c.art!.file))); assert.ok(!existsSync(join(PUB, c.art!.file)), `${c.id} leaked to public`); }
});

test('public/ holds ONLY approved individual arts: no triagem, pranchas, referências or staging files', () => {
  const files0 = [...RIFT_CANDIDATES.filter((c) => c.art?.served).map((c) => c.art!.file), ...USER_ART.map((a) => a.file)];
  const allowed = new Set(files0.flatMap((f) => { const b = f.replace(/\.webp$/, ''); return [`${b}.webp`, `${b}-480.webp`, `${b}-960.webp`]; }));
  for (const a of USER_ART) assert.equal(createHash('sha256').update(readFileSync(join(PUB, a.file))).digest('hex'), a.sha256, `sha256 ${a.file}`);
  const files = walk(PUB).map((f) => f.slice(PUB.length + 1)).filter((f) => !f.startsWith('v2/') && !f.startsWith('v3/')); // V2/V3 assets: tests/riftborn/assets*.test.ts
  assert.deepEqual(files.filter((f) => !allowed.has(f)), []);
  assert.ok(!files.some((f) => /triagem|referencias/.test(f)));
  assert.equal(RIFT_NOT_IMPORTED.length, 45);
  assert.ok(RIFT_NOT_IMPORTED.every((m) => !['individual_aprovada', 'validar_correspondencia_e_versao'].includes(m.status)));
});

test('Ferrum correspondence follows the corrected kit mapping (file name = character)', () => {
  const want: Record<string, string> = { 'omega-13': 'Ômega-13', 'iris-volt': 'Íris', 'pixel': 'Pixel', 'atlas-de-sucata': 'Atlas', 'capita-ampere': 'Ampere', 'dr-parafuso': 'Parafuso' };
  for (const [id, part] of Object.entries(want)) {
    const c = RIFT_CANDIDATES.find((x) => x.id === id)!;
    assert.ok(c, id); assert.ok(c.name.includes(part), `${id}: ${c.name}`);
    assert.equal(c.art?.file, `ferrum/${id}.webp`);
  }
});
