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
  char: string; bg?: string; fg?: string;
  /** true only for approved final art: hides the "ARTE PLACEHOLDER" mark */
  final: boolean;
  provenance: { author: string; licence: string; date: string; aiAssisted: boolean; notes?: string };
}

// Empty on purpose: no illustration with verified rights exists yet.
export const RASTER_ART: Record<string, RasterArt> = {};
