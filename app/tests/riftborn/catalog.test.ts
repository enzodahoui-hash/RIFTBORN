import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RIFT_CANDIDATES, RIFT_NOT_IMPORTED } from '../../src/assets/riftborn.generated.ts';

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

test('every served art is individual_aprovada, exists in public/ with matching SHA-256, plus 480/960 variants', () => {
  const served = RIFT_CANDIDATES.filter((c) => c.art?.served);
  assert.equal(served.length, 34);
  for (const c of served) {
    assert.equal(c.art!.status, 'individual_aprovada', c.id);
    const f = join(PUB, c.art!.file); assert.ok(existsSync(f), f); assert.equal(sha(f), c.art!.sha256, c.id);
    for (const w of [480, 960]) assert.ok(existsSync(f.replace(/\.webp$/, `-${w}.webp`)), `${c.id} ${w}`);
  }
});

test('art to validate (incl. Zed) is in staging, never in public/', () => {
  const st = RIFT_CANDIDATES.filter((c) => c.art && !c.art.served);
  assert.deepEqual(st.map((c) => c.id).sort(), ['cartomante-cega', 'homem-da-meia-noite', 'karasu', 'morgana-dos-espelhos', 'oniro', 'taro', 'zed']);
  for (const c of st) { assert.ok(existsSync(join(STAGE, c.art!.file))); assert.ok(!existsSync(join(PUB, c.art!.file)), `${c.id} leaked to public`); }
});

test('public/ holds ONLY approved individual arts: no triagem, pranchas, referências or staging files', () => {
  const allowed = new Set(RIFT_CANDIDATES.filter((c) => c.art?.served).flatMap((c) => { const b = c.art!.file.replace(/\.webp$/, ''); return [`${b}.webp`, `${b}-480.webp`, `${b}-960.webp`]; }));
  const files = walk(PUB).map((f) => f.slice(PUB.length + 1));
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
