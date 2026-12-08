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
// Today none of the 12 playable prototype characters exists in the RIFTBORN kit, and Zed's art is in staging.
export const RASTER_ART: Record<string, RasterArt> = {};
