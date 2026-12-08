/**
 * CENTRAL ASSET CATALOG (§36). The ONLY place screens resolve art from. Final art (made externally by the creative
 * director) replaces a file here — no screen code changes. Every entry declares its approval state; anything not
 * 'aprovado' renders with a visible PLACEHOLDER label and is never treated as final.
 *
 * Zed: the approved Full Art is NOT in this repository (open question Q1). Its entry is 'aguardando-arquivo' and the UI
 * shows a neutral "arte aprovada pendente de envio" panel — it never generates or alters Zed's visual identity.
 */
export type AssetType = 'character' | 'character-isolated' | 'skin' | 'relic' | 'scene' | 'arena' | 'frame' | 'finish' | 'emblem' | 'effect' | 'audio' | 'video';
export type Approval = 'placeholder' | 'aguardando-arquivo' | 'aprovado' | 'rejeitado';
export interface AssetEntry {
  id: string; type: AssetType; file: string | null; character?: string; origin?: string;
  width: number; height: number; ratio: string; approval: Approval;
  layers: string[]; animations: string[]; version: string; fallback: string; note?: string;
}
const DIRS: Record<AssetType, string> = {
  character: 'characters', 'character-isolated': 'characters', skin: 'skins', relic: 'relics', scene: 'scenes', arena: 'arenas',
  frame: 'frames', finish: 'finishes', emblem: 'emblems', effect: 'effects', audio: 'audio', video: 'video',
};
export const ASSET_DIRS = DIRS;
const ph = (id: string, type: AssetType, w: number, h: number, extra: Partial<AssetEntry> = {}): AssetEntry => ({
  id, type, file: `assets/${DIRS[type]}/${id.replace(/\./g, '-')}.svg`, width: w, height: h, ratio: ratio(w, h), approval: 'placeholder',
  layers: [], animations: [], version: 'ph-1', fallback: `assets/${DIRS[type]}/_placeholder.svg`, ...extra,
});
function ratio(w: number, h: number) { const g = (a: number, b: number): number => (b ? g(b, a % b) : a); const d = g(w, h); return `${w / d}:${h / d}`; }

export const ASSETS: AssetEntry[] = [
  // relics (recruitment + cosmetic). Layers prepared for external art: base, seals, inscriptions, glow, particles.
  ...['comum', 'raro', 'epico', 'lendario'].map((t) => ph(`relic.${t}`, 'relic', 1024, 1024, { layers: ['base', 'selos', 'inscricoes', 'brilho', 'particulas'], animations: ['idle', 'ativar-inscricoes', 'romper-selos', 'abrir'] })),
  ph('relic.eclipse', 'relic', 1024, 1024, { origin: 'ordem-do-eclipse', layers: ['obsidiana', 'metal-ancestral', 'selos-carmesim', 'inscricoes-da-ordem', 'sombras-vivas', 'simbolo-eclipse'], animations: ['idle', 'eclipse-abertura-exclusiva'], note: 'Direção: obsidiana negra, metal ancestral, selos carmesim, inscrições da Ordem, sombras vivas, símbolo do eclipse.' }),
  ...['comum', 'raro', 'epico'].map((t) => ph(`relic.cosmetico.${t}`, 'relic', 1024, 1024, { layers: ['base', 'cristais', 'brilho'], animations: ['idle', 'abrir'] })),
  // scenes
  ph('scene.sede', 'scene', 3840, 1640, { layers: ['ceu', 'cidade-distante', 'salao', 'objetos-interativos', 'primeiro-plano', 'particulas'], animations: ['ambiente'] }),
  ph('scene.camara', 'scene', 3840, 1640, { layers: ['abobada', 'luz-volumetrica', 'pedestais', 'particulas'], animations: ['ambiente'] }),
  ph('scene.oficina', 'scene', 3840, 1640, { layers: ['forja', 'cristais', 'brasas', 'primeiro-plano'], animations: ['ambiente', 'fusao'] }),
  ph('scene.mercado', 'scene', 3840, 1640, { layers: ['praca', 'bancas', 'luzes'], animations: ['ambiente'] }),
  // characters: Zed (approved externally, file missing) + isolated cut-outs slot
  { id: 'character.zed.fullart', type: 'character', file: null, character: 'zed', origin: 'ordem-do-eclipse', width: 2048, height: 2867, ratio: '5:7', approval: 'aguardando-arquivo',
    layers: ['fundo', 'personagem', 'efeitos'], animations: [], version: 'aprovada-externa', fallback: 'assets/characters/_pending.svg',
    note: 'Full Art aprovada pelo usuário; arquivo não está no repositório. Não gerar substituto, não alterar identidade visual.' },
  ph('character.zed.isolated', 'character-isolated', 2048, 2867, { character: 'zed', approval: 'aguardando-arquivo', file: null, fallback: 'assets/characters/_pending.svg', note: 'Recorte transparente a ser entregue com a arte final.' }),
  // frames / finishes / emblems / effects
  ph('frame.cinzas', 'frame', 1000, 1400), ph('frame.selo-carmesim', 'frame', 1000, 1400),
  ph('finish.eclipse-carmesim', 'finish', 1000, 1400, { origin: 'ordem-do-eclipse', layers: ['material', 'reflexo', 'particulas'], animations: ['inspecao'] }),
  ph('emblem.farol', 'emblem', 512, 512), ph('emblem.eclipse', 'emblem', 512, 512),
  ph('effect.sombra-viva', 'effect', 1024, 1024, { animations: ['loop'] }), ph('effect.brasas', 'effect', 1024, 1024, { animations: ['loop'] }),
  // audio / video: slots only (no files yet)
  { id: 'audio.camara.ambiente', type: 'audio', file: null, width: 0, height: 0, ratio: '-', approval: 'placeholder', layers: [], animations: [], version: '-', fallback: '', note: 'Trilha ambiente da Câmara — usar engine de áudio procedural até a entrega.' },
  { id: 'video.eclipse.abertura', type: 'video', file: null, width: 1920, height: 1080, ratio: '16:9', approval: 'placeholder', layers: [], animations: [], version: '-', fallback: '', note: 'Vídeo opcional da abertura Eclipse; a sequência atual é CSS/DOM.' },
];
export const ASSET_BY_ID: Record<string, AssetEntry> = Object.fromEntries(ASSETS.map((a) => [a.id, a]));

export interface ResolvedAsset { src: string | null; final: boolean; label: string; entry?: AssetEntry }
/** Resolve an asset; unknown ids and non-approved entries return a clearly labelled placeholder. */
export function resolveAsset(id: string, base = '/'): ResolvedAsset {
  const a = ASSET_BY_ID[id];
  if (!a) {
    // Catalogued-by-convention ids (e.g. skin.<char>.<variant>): resolve to the type's labelled placeholder.
    const t = id.split('.')[0] as AssetType; const dir = DIRS[t];
    return { src: dir ? `${base}assets/${dir}/_placeholder.svg` : null, final: false, label: 'PLACEHOLDER — SEM ARTE CADASTRADA' };
  }
  const file = a.file ?? a.fallback;
  return { src: file ? base + file : null, final: a.approval === 'aprovado', entry: a,
    label: a.approval === 'aprovado' ? '' : a.approval === 'aguardando-arquivo' ? 'ARTE APROVADA — ARQUIVO PENDENTE' : 'PLACEHOLDER — SUBSTITUIR' };
}
