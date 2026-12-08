/**
 * Asset audit (DEVELOPMENT ONLY — the route is not registered in production builds).
 * Lists every RIFTBORN candidate with real game ID (if any), preview, art state, path and pending reason,
 * plus every kit file that was deliberately NOT imported. Staging previews come from art-staging/ (never public).
 * Replacing/adding art: re-run `node scripts/import-riftborn.ts <kit>` with the updated kit (no art is generated).
 */
import { useMemo, useState } from 'preact/hooks';
import { PageHead } from '@/ui/common';
import { RIFT_CANDIDATES, RIFT_NOT_IMPORTED, type RiftCandidate } from '@/assets/riftborn.generated';
import { RIFT_ORIGINS, riftArt, type RiftOriginId } from '@/config/riftborn';
import { RULESET } from '@/combat/content';
import { DEMO_CHARACTERS } from '@/economy/catalog.ts';
import { RASTER_ART } from '@/art/rasterArt';

const STAGING = import.meta.glob('../../art-staging/riftborn/**/*-480.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const stagingUrl = (file: string) => STAGING[`../../art-staging/riftborn/${file.replace(/\.webp$/, '-480.webp')}`];

const gameIds = new Set([...Object.keys(RULESET.characters), ...DEMO_CHARACTERS.map((c) => c.id)]);
function state(c: RiftCandidate): { cls: string; label: string; why: string } {
  if (!c.art) return { cls: 'miss', label: 'sem arte', why: 'Full Art individual ainda não produzida/identificada' };
  if (c.art.status === 'validar_correspondencia_e_versao') return { cls: 'stage', label: 'staging', why: c.id === 'zed' ? 'Conferir versão aprovada de Zed e originalidade antes de publicar' : 'Conferir correspondência/versão com o personagem' };
  return { cls: 'ok', label: 'aprovada', why: gameIds.has(c.id) ? 'Associada ao ID do jogo' : 'Aprovada; personagem ainda sem regras/ID jogável — exibida no Elenco/menu, não em cartas de combate' };
}
const REASON: Record<string, string> = {
  nao_associar_sem_inspecao: 'Triagem: variante, conceito antigo ou identificação insegura',
  prancha_nao_usar_como_full_art: 'Prancha coletiva — não é arte individual',
  conceito_alternativo_nao_associar_automaticamente: 'Conceito alternativo — requer decisão',
};

export default function AssetAudit() {
  const [f, setF] = useState<'todos' | 'ok' | 'stage' | 'miss'>('todos');
  const rows = useMemo(() => RIFT_CANDIDATES.map((c) => ({ c, s: state(c) })), []);
  const shown = rows.filter((r) => f === 'todos' || r.s.cls === f);
  const n = (k: string) => rows.filter((r) => r.s.cls === k).length;
  return (
    <div class="screen aaudit">
      <PageHead eyebrow="Ferramenta interna · somente desenvolvimento" title="Auditoria" em="de assets"
        sub={`Pacote RIFTBORN v1 · ${RIFT_CANDIDATES.length} candidatos · ${n('ok')} artes aprovadas servidas · ${n('stage')} em staging (não públicas) · ${n('miss')} sem Full Art · ${RIFT_NOT_IMPORTED.length} arquivos não importados.`} />
      <p class="small muted">Para acrescentar ou substituir artes: atualize o pacote e rode <code>node scripts/import-riftborn.ts &lt;pasta do kit&gt;</code>. O script confere SHA-256 e dimensões, nunca sobrescreve arquivo diferente e nunca importa triagem/pranchas. Nenhuma arte é gerada automaticamente. Associação a um personagem jogável: entrada em <code>src/art/rasterArt.ts</code> após conferência (hoje: {Object.keys(RASTER_ART).length}).</p>
      <div class="tabs" role="tablist" style="margin:12px 0">{(['todos', 'ok', 'stage', 'miss'] as const).map((k) => <button key={k} role="tab" class="tab" aria-selected={f === k} onClick={() => setF(k)}>{{ todos: 'Todos', ok: 'Aprovadas', stage: 'Staging', miss: 'Faltando' }[k]} ({k === 'todos' ? rows.length : n(k)})</button>)}</div>
      <div class="aaudit__wrap">
        <table class="aaudit__table">
          <thead><tr><th>Prévia</th><th>Personagem</th><th>ID sugerido</th><th>ID no jogo</th><th>Origem</th><th>Lançamento</th><th>Estado</th><th>Caminho</th><th>Motivo / pendência</th></tr></thead>
          <tbody>{shown.map(({ c, s }) => {
            const url = riftArt(c, 480) ?? (c.art ? stagingUrl(c.art.file) : undefined);
            return (
              <tr key={c.id} data-state={s.cls}>
                <td><span class="aaudit__thumb">{url ? <img src={url} alt="" loading="lazy" /> : <span class="small muted">—</span>}</span></td>
                <td><b>{c.name}</b><br /><span class="small muted">{c.rarity} · {c.stars ?? '?'}★ (provisório)</span></td>
                <td class="aaudit__code">{c.id}</td>
                <td class="aaudit__code">{gameIds.has(c.id) ? c.id : '— (não existe)'}</td>
                <td style={`color:${RIFT_ORIGINS[c.origin as RiftOriginId]?.primary}`}>{RIFT_ORIGINS[c.origin as RiftOriginId]?.name ?? c.origin}</td>
                <td>{c.release === 'aprovado' ? 'aprovado' : 'seleção pendente'}</td>
                <td><span class={`aaudit__st ${s.cls}`}>{s.label}</span></td>
                <td class="aaudit__code">{c.art ? `${c.art.served ? 'public/art/riftborn/' : 'art-staging/riftborn/'}${c.art.file}` : '—'}{c.art && <><br />{c.art.width}×{c.art.height} · sha {c.art.sha256.slice(0, 10)}…</>}</td>
                <td class="small">{s.why}</td>
              </tr>);
          })}</tbody>
        </table>
      </div>
      <h2 class="display" style="margin:24px 0 8px">Arquivos do pacote não importados ({RIFT_NOT_IMPORTED.length})</h2>
      <div class="aaudit__wrap">
        <table class="aaudit__table">
          <thead><tr><th>Arquivo</th><th>Estado no manifesto</th><th>Motivo</th><th>Dimensões</th></tr></thead>
          <tbody>{RIFT_NOT_IMPORTED.map((m) => <tr key={m.file}><td class="aaudit__code">{m.file}</td><td><span class="aaudit__st no">{m.status}</span></td><td class="small">{REASON[m.status] ?? m.status}</td><td class="small">{m.width}×{m.height}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
