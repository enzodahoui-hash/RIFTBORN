/**
 * Imports the RIFTBORN visual package V2 (complement to V1). Repeatable; safe to re-run.
 *
 *   node scripts/import-riftborn-v2.ts /path/to/RIFTBORN_V2
 *
 * Rules (V2 LEIA-ME):
 *  - every manifest file must exist with the declared width/height (the V2 manifest has no hashes: the SHA-256 is
 *    computed here and recorded in the generated catalogue + checked by tests, so later swaps are detectable);
 *  - all V2 files are PROVISIONAL crops of boards (`provisorio_recorte`): served as-is, never upscaled, never
 *    presented as final art; the generated catalogue keeps the status and note for the UI;
 *  - `referencias/` (full mockups/boards) are NOT served by the app: converted to WebP under docs/art/referencias;
 *  - an existing file with different content is never overwritten.
 */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync, copyFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, basename } from 'node:path';

const kit = process.argv[2];
if (!kit || !existsSync(join(kit, 'manifest.json'))) { console.error('uso: node scripts/import-riftborn-v2.ts <pasta RIFTBORN_V2>'); process.exit(2); }
const APP = new URL('..', import.meta.url).pathname;
const PUB = join(APP, 'public/art/riftborn/v2');
const REF = join(APP, '../docs/art/referencias');

interface Entry { id: string; path: string; width: number; height: number; source: string; status: string; note: string }
const manifest: { version: number; assets: Entry[] } = JSON.parse(readFileSync(join(kit, 'manifest.json'), 'utf8'));
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const dims = (f: string) => execFileSync('identify', ['-format', '%w %h', f]).toString().split(' ').map(Number);
const KIND: Record<string, string> = { marca: 'logo', relicarios: 'relic', cenarios: 'scene', origens: 'originEmblem', ranking: 'rankEmblem', arenas: 'arenaBg', mapa: 'map' };

const errors: string[] = []; const out: object[] = [];
const ids = new Set<string>();
for (const m of manifest.assets) {
  if (ids.has(m.id)) errors.push(`id duplicado: ${m.id}`); ids.add(m.id);
  const src = join(kit, m.path);
  if (!existsSync(src)) { errors.push(`ausente: ${m.path}`); continue; }
  const [w, h] = dims(src); if (w !== m.width || h !== m.height) { errors.push(`dimensões divergentes: ${m.path} ${w}x${h}`); continue; }
  const folder = m.path.split('/')[1]; const kind = KIND[folder];
  if (!kind) { errors.push(`pasta desconhecida: ${m.path}`); continue; }
  const rel = m.path.replace(/^assets\//, ''); const dest = join(PUB, rel); const hash = sha(src);
  mkdirSync(dirname(dest), { recursive: true });
  if (existsSync(dest) && sha(dest) !== hash) { errors.push(`NÃO sobrescrito (arquivo existente diferente): ${dest}`); continue; }
  if (!existsSync(dest)) copyFileSync(src, dest);
  out.push({ id: m.id, kind, file: rel, width: w, height: h, sha256: hash, status: m.status, note: m.note, source: m.source });
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

mkdirSync(REF, { recursive: true });
const refs: string[] = [];
for (const f of readdirSync(join(kit, 'referencias'))) {
  const dest = join(REF, `v2-${basename(f).replace(/\.\w+$/, '')}.webp`);
  if (!existsSync(dest)) execFileSync('convert', [join(kit, 'referencias', f), '-quality', '82', dest]);
  refs.push(dest.slice(REF.length + 1));
}

const ts = `/* GERADO por scripts/import-riftborn-v2.ts — não editar à mão. Fonte: pacote RIFTBORN V2 (manifest.json v${manifest.version}). */
/* TODOS são recortes PROVISÓRIOS de pranchas (fundo incorporado, resolução nativa limitada): não ampliar, não apresentar como arte final. */
export type V2Kind = 'logo' | 'relic' | 'scene' | 'originEmblem' | 'rankEmblem' | 'arenaBg' | 'map';
export interface V2Asset { id: string; kind: V2Kind; file: string; width: number; height: number; sha256: string; status: 'provisorio_recorte'; note: string; source: string }
export const V2_ASSETS: V2Asset[] = ${JSON.stringify(out, null, 1)};
/** Referências completas (mockups/pranchas) — somente documentação, NÃO servidas pelo app. */
export const V2_REFERENCES = ${JSON.stringify(refs)};
`;
writeFileSync(join(APP, 'src/assets/riftborn-v2.generated.ts'), ts);
console.log(`${out.length} recortes importados (dimensões conferidas, SHA-256 registrado); ${refs.length} referências convertidas para docs/art/referencias.`);
