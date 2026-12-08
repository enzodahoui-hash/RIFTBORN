/**
 * Imports the RIFTBORN art kit into the app (repeatable; safe to re-run with a newer kit).
 *
 *   node scripts/import-riftborn.ts /path/to/RIFTBORN_kit
 *
 * Rules (PROMPT_CLAUDE.md / LEIA-ME of the kit):
 *  - every file is checked against manifest SHA-256 and dimensions; any mismatch aborts;
 *  - only `individual_aprovada` goes to public/ (served); `validar_correspondencia_e_versao` goes to
 *    art-staging/ (NOT served, visible only in the dev asset-audit screen);
 *  - a `validar_correspondencia_e_versao` file is promoted to public/ ONLY when docs/art/validacao-identidade.json
 *    has decisao='promover' for that id AND the same sha256 (filename is never evidence);
 *  - triagem, pranchas and conceitos are NEVER copied into the app;
 *  - an existing file with a different hash is never overwritten (better/approved art is preserved);
 *  - suggested IDs are catalog keys only; they are not game/database IDs.
 * Requires ImageMagick (`convert`) for the responsive 480/960 px variants.
 */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
/** Official display names that differ from the package file (V3 addendum / V4 §3). Ids never change. */
const NAME_FIX: Record<string, string> = { 'don-marfim': 'Dom Marfim', aurel: 'Aurel, Rei Sem Trono', nox: 'Nox, Último Eclipse' };

const kit = process.argv[2];
if (!kit || !existsSync(join(kit, 'assets/manifest.json'))) { console.error('uso: node scripts/import-riftborn.ts <pasta RIFTBORN_kit>'); process.exit(2); }
const APP = new URL('..', import.meta.url).pathname;
const PUB = join(APP, 'public/art/riftborn');
const STAGE = join(APP, 'art-staging/riftborn');

interface ManifestEntry { id: string; origem: string; arquivo: string; status: string; largura: number; altura: number; fonte: string; sha256: string; integrar_automaticamente: boolean; elegivel_integracao_apos_conferencia_id: boolean }
interface Candidate { id_sugerido: string; nome: string; origem: string; raridade_provisoria: string; estrelas_provisorias: number | null; lancamento: string; arte: string | null; status_arte: string }

interface Validation { id: string; arquivo: string; sha256: string; decisao: 'promover' | 'manter_staging'; forca_evidencia: string }
const VALID_FILE = join(APP, '../docs/art/validacao-identidade.json');
const validations: Validation[] = existsSync(VALID_FILE) ? JSON.parse(readFileSync(VALID_FILE, 'utf8')).registros : [];
const manifest: ManifestEntry[] = JSON.parse(readFileSync(join(kit, 'assets/manifest.json'), 'utf8'));
const candidates: Candidate[] = JSON.parse(readFileSync(join(kit, 'personagens.json'), 'utf8'));
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
const dims = (f: string) => execFileSync('identify', ['-format', '%w %h', f]).toString().split(' ').map(Number);

const errors: string[] = []; const log: string[] = [];
for (const m of manifest) {
  const f = join(kit, 'assets', m.arquivo);
  if (!existsSync(f)) { errors.push(`ausente: ${m.arquivo}`); continue; }
  if (sha(f) !== m.sha256) errors.push(`SHA-256 divergente: ${m.arquivo}`);
  const [w, h] = dims(f); if (w !== m.largura || h !== m.altura) errors.push(`dimensões divergentes: ${m.arquivo} ${w}x${h}`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const byFile = new Map(manifest.map((m) => [m.arquivo, m]));
const out: object[] = [];
for (const c of candidates) {
  const m = c.arte ? byFile.get(c.arte) : undefined;
  if (c.arte && !m) { errors.push(`personagem ${c.id_sugerido} aponta arquivo fora do manifesto: ${c.arte}`); continue; }
  if (m && m.status !== c.status_arte) { errors.push(`status divergente ${c.id_sugerido}: catálogo ${c.status_arte} ≠ manifesto ${m.status}`); continue; }
  let art: object | null = null;
  if (m && (m.status === 'individual_aprovada' || m.status === 'validar_correspondencia_e_versao')) {
    const v = validations.find((x) => x.id === c.id_sugerido);
    if (v && (v.arquivo !== m.arquivo || v.sha256 !== m.sha256)) { errors.push(`validação de ${c.id_sugerido} não corresponde ao arquivo/sha256 do pacote — nada promovido`); continue; }
    const promoted = m.status === 'validar_correspondencia_e_versao' && v?.decisao === 'promover';
    const isPublic = m.status === 'individual_aprovada' || promoted;
    const root = isPublic ? PUB : STAGE;
    const dest = join(root, m.arquivo);
    mkdirSync(dirname(dest), { recursive: true });
    if (existsSync(dest) && sha(dest) !== m.sha256) { errors.push(`NÃO sobrescrito (arquivo existente diferente): ${dest}`); continue; }
    if (!existsSync(dest)) copyFileSync(join(kit, 'assets', m.arquivo), dest);
    const base = m.arquivo.replace(/\.webp$/, '');
    for (const w of [480, 960]) {
      const v = join(root, `${base}-${w}.webp`);
      if (!existsSync(v)) execFileSync('convert', [dest, '-resize', `${w}x`, '-quality', '80', '-strip', v]);
    }
    art = { file: m.arquivo, status: m.status, served: isPublic, validated: promoted ? { decision: 'promover', strength: v!.forca_evidencia } : undefined, width: m.largura, height: m.altura, sha256: m.sha256, source: m.fonte };
    log.push(`${isPublic ? 'público ' : 'staging '} ${m.arquivo}${promoted ? ' (promovido após conferência de identidade)' : ''}`);
  }
  out.push({ id: c.id_sugerido, name: NAME_FIX[c.id_sugerido] ?? c.nome, origin: c.origem, rarity: c.raridade_provisoria, stars: c.estrelas_provisorias, release: c.lancamento, artStatus: c.status_arte, art });
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const notImported = manifest.filter((m) => !['individual_aprovada', 'validar_correspondencia_e_versao'].includes(m.status))
  .map((m) => ({ file: m.arquivo, status: m.status, sha256: m.sha256, width: m.largura, height: m.altura }));

const ts = `/* GERADO por scripts/import-riftborn.ts — não editar à mão. Fonte: pacote RIFTBORN v1 (personagens.json + assets/manifest.json). */
/* IDs são sugestões do pacote (chaves de catálogo), NÃO IDs do jogo. Raridade/estrelas são PROVISÓRIAS. */
export interface RiftArt { file: string; status: 'individual_aprovada' | 'validar_correspondencia_e_versao'; served: boolean; validated?: { decision: 'promover'; strength: string }; width: number; height: number; sha256: string; source: string }
export interface RiftCandidate { id: string; name: string; origin: string; rarity: string; stars: number | null; release: 'aprovado' | 'selecao_pendente'; artStatus: string; art: RiftArt | null }
export interface RiftUnimported { file: string; status: string; sha256: string; width: number; height: number }
export const RIFT_CANDIDATES: RiftCandidate[] = ${JSON.stringify(out, null, 1)};
export const RIFT_NOT_IMPORTED: RiftUnimported[] = ${JSON.stringify(notImported, null, 1)};
`;
writeFileSync(join(APP, 'src/assets/riftborn.generated.ts'), ts);
console.log(log.join('\n'));
console.log(`\n${manifest.length} arquivos verificados (SHA-256 + dimensões). Públicos: ${log.filter((l) => l.startsWith('público')).length}; staging: ${log.filter((l) => l.startsWith('staging')).length}; não importados: ${notImported.length}.`);
