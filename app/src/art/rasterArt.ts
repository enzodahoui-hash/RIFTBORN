/**
 * Slot for REAL illustrations (painted/commissioned art), per character and layer.
 * When an entry exists, the card renders these images instead of the procedural vector placeholder.
 *
 * Spec (docs/game-design/art/pipeline-arte-final.md):
 *  - canvas 1500 x 2100 px (5:7, 2x the largest on-screen size), WebP, sRGB
 *  - `char`: figure on transparent background; may extend above the top (frame break) — keep 12% headroom
 *  - `bg`: full background, no figure; `fg`: optional foreground on transparent background
 *  - every entry MUST carry provenance (author, licence/contract, date; tool + human review if AI-assisted).
 *    Entries without verified commercial rights must not ship (CLAUDE.md, ethics/legality rule).
 */
export interface RasterArt {
  char?: string; bg?: string; fg?: string;
  /** Single full illustration (RIFTBORN Full Art: figure + background, no text/frame). Replaces char/bg/fg. */
  full?: { src: string; srcSet?: string; focal?: string };
  /** true only for approved final art: hides the "ARTE PLACEHOLDER" mark */
  final: boolean;
  provenance: { author: string; licence: string; date: string; aiAssisted: boolean; notes?: string };
}

// Only characters whose GAME ID was verified against an approved Full Art go here (see docs/art/riftborn-integracao.md).
// r0.3.0: the 10 Ordem do Eclipse ids ARE the kit ids (ruleset ids verified equal to the catalog keys by
// tests/riftborn/roster.test.ts). Only SERVED art is used — staging (Taro) keeps the vector placeholder.
// The 12 legacy prototype characters have no RIFTBORN art.
import { RIFT_CANDIDATES } from '@/assets/riftborn.generated';
import { riftArt, riftSrcSet } from '@/config/riftborn';
import { RULESET } from '@/combat/content.ts';
import { USER_ART } from './userArt';

function fromKit(): Record<string, RasterArt> {
  const out: Record<string, RasterArt> = {};
  for (const c of RIFT_CANDIDATES) {
    const def = RULESET.characters[c.id];
    if (!def || def.status !== 'oficial' || def.origin !== c.origin || !c.art?.served) continue;
    out[c.id] = {
      full: { src: riftArt(c, 960)!, srcSet: riftSrcSet(c), focal: '50% 22%' },
      final: true,
      provenance: { author: 'Pacote RIFTBORN v1 (fornecido pelo usuário)', licence: 'a registrar pelo usuário', date: '2026-12-08', aiAssisted: false,
        notes: `Full Art ${c.art.status === 'individual_aprovada' ? 'aprovada' : 'validada (identidade conferida)'}; sha256 ${c.art.sha256.slice(0, 12)}…; autoria/uso de IA não informados pelo pacote.` },
    };
  }
  const base = '/art/riftborn/';
  for (const a of USER_ART) {
    const def = RULESET.characters[a.id];
    if (!def || def.status !== 'oficial' || def.origin !== a.origin || out[a.id]) continue;
    const f = base + a.file.replace(/\.webp$/, '');
    out[a.id] = {
      full: { src: `${f}-960.webp`, srcSet: a.width <= 480 ? undefined : `${f}-480.webp 480w, ${f}-960.webp ${Math.min(960, a.width)}w`, focal: '50% 30%' },
      final: true,
      provenance: { author: 'Usuário (gerada em IA de imagem e revisada pelo usuário)', licence: 'a registrar pelo usuário', date: a.date, aiAssisted: a.aiAssisted, notes: `${a.notes} sha256 ${a.sha256.slice(0, 12)}…` },
    };
  }
  return out;
}
export const RASTER_ART: Record<string, RasterArt> = fromKit();
