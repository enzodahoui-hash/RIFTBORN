/**
 * Imports the RIFTBORN cumulative package V3 (assets only; V1/V2 bases are already imported). Repeatable.
 *
 *   node scripts/import-riftborn-v3.ts /path/to/RIFTBORN_V3
 *
 * - `assets/arenas/*` (individual backgrounds; Desvio is a PROVISIONAL crop) and `assets/recursos/*` (provisional crops
 *   with opaque background) are served from public/art/riftborn/v3 with dimensions checked and SHA-256 recorded.
 * - `referencias/**` are art-direction mockups: NEVER served by the app, copied to docs/art/referencias/v3 only.
 * - An existing file with different content is never overwritten.
 */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, basename } from 'node:path';

const kit = process.argv[2];
if (!kit || !existsSync(join(kit, 'manifest-v3.json'))) { console.error('uso: node scripts/import-riftborn-v3.ts <pasta RIFTBORN_V3>'); process.exit(2); }
const APP = new URL('..', import.meta.url).pathname;
const PUB = join(APP, 'public/art/riftborn/v3');
const REF = join(APP, '../docs/art/referencias/v3');
interface Entry { path: string; tipo: string; source: string; width: number; height: number }
const manifest: Entry[] = JSON.parse(readFileSync(join(kit, 'manifest-v3.json'), 'utf8'));
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const dims = (f: string) => execFileSync('identify', ['-format', '%w %h', f]).toString().split(' ').map(Number);

const errors: string[] = []; const assets: object[] = []; const refs: object[] = [];
for (const m of manifest) {
  const src = join(kit, m.path);
  if (!existsSync(src)) { errors.push(`ausente: ${m.path}`); continue; }
  const [w, h] = dims(src); if (w !== m.width || h !== m.height) { errors.push(`dimensões divergentes: ${m.path} ${w}x${h}`); continue; }
  const hash = sha(src);
  const isRef = m.path.startsWith('referencias/');
  const dest = isRef ? join(REF, m.path.replace(/^referencias\//, '')) : join(PUB, m.path.replace(/^assets\//, ''));
  mkdirSync(dirname(dest), { recursive: true });
  if (existsSync(dest) && sha(dest) !== hash) { errors.push(`NÃO sobrescrito (arquivo existente diferente): ${dest}`); continue; }
  if (!existsSync(dest)) copyFileSync(src, dest);
  const folder = m.path.split('/')[1];
  const id = `${folder === 'arenas' ? 'arena3' : 'recurso'}-${basename(m.path, '.webp')}`;
  if (isRef) refs.push({ file: m.path.replace(/^referencias\//, ''), tipo: m.tipo, width: w, height: h, sha256: hash });
  else assets.push({ id, kind: folder === 'arenas' ? 'arenaBg' : 'resource', file: m.path.replace(/^assets\//, ''), width: w, height: h, sha256: hash, status: m.tipo, source: m.source });
}
for (const f of ['PROMPT-CLAUDE.md', 'ADENDO-GDD.md', 'LEIA-ME.md', 'manifest-v3.json']) { const d = join(REF, '..', '..', '..', 'game-design', 'riftborn', 'v3', f); mkdirSync(dirname(d), { recursive: true }); copyFileSync(join(kit, f), d); }
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const ts = `/* GERADO por scripts/import-riftborn-v3.ts — não editar à mão. Fonte: pacote RIFTBORN V3 (manifest-v3.json). */
/* arenas: fundos individuais (Desvio = recorte provisório). recursos: recortes provisórios com fundo opaco. Não ampliar. */
export type V3Kind = 'arenaBg' | 'resource';
export interface V3Asset { id: string; kind: V3Kind; file: string; width: number; height: number; sha256: string; status: 'fundo_individual' | 'recorte_provisorio' | 'recorte_provisorio_fundo_opaco'; source: string }
export const V3_ASSETS: V3Asset[] = ${JSON.stringify(assets, null, 1)};
/** Referências de direção de arte (mockups) — somente documentação em docs/art/referencias/v3, NÃO servidas. */
export const V3_REFERENCES = ${JSON.stringify(refs)};
`;
writeFileSync(join(APP, 'src/assets/riftborn-v3.generated.ts'), ts);
console.log(`${assets.length} assets servidos, ${refs.length} referências em docs (dimensões conferidas, SHA-256 registrado).`);
