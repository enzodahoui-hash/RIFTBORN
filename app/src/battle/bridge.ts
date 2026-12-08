import type { ModeConfig, OwnedUnit, PlayerEntry } from '@/combat/types.ts';
import { RULESET } from '@/combat/content.ts';
import { MODES, DEFAULT_MODE } from '@/combat/modes.ts';
import { validateDeck, describeIssue, NEUTRAL_IV, NEUTRAL_TRAINING } from '@/combat/rules.ts';
import { DEMO_UNITS, UNIT_BY_ID } from '@/demo/units';
import { decksStore, type SavedDeck } from '@/state/stores';

/**
 * CLIENT ADAPTER between the demo collection (UI data) and the pure combat core.
 * IVs/training are passed as NEUTRAL: the IV combat formula is not designed yet (§20 / §31).
 * In an online build ownership comes from the server inventory, never from the client.
 */
export const PLAYER_COLLECTION: OwnedUnit[] = DEMO_UNITS.map(u => ({
  unitId: u.id, characterId: u.characterId, ivMods: NEUTRAL_IV, training: NEUTRAL_TRAINING,
  skin: u.cosmetic.skin, finish: u.cosmetic.finish,
}));
export const charName = (id: string) => RULESET.characters[id]?.name ?? id;
export const modeOf = (id: string | undefined): ModeConfig => MODES[id ?? DEFAULT_MODE] ?? MODES[DEFAULT_MODE];

export function deckReport(deck: SavedDeck | undefined, mode: ModeConfig) {
  const ids = (deck?.slots ?? []).filter(Boolean) as string[];
  const rep = validateDeck(ids, PLAYER_COLLECTION, mode, RULESET);
  return { ...rep, ids, messages: rep.issues.map(i => describeIssue(i, charName)) };
}

/** Best-effort legal fill: keeps chosen units, adds distinct characters, cheapest-first when the limit is tight. */
export function autoFill(current: (string | null)[], mode: ModeConfig): string[] | null {
  const keep = (current.filter(Boolean) as string[]).filter(k => UNIT_BY_ID[k]);
  const chars = new Set<string>(); const out: string[] = [];
  for (const k of keep) { const c = UNIT_BY_ID[k].characterId; if (!chars.has(c) && out.length < mode.deckSize) { chars.add(c); out.push(k); } }
  const ok = (c: string) => RULESET.characters[c] && !mode.bannedCharacters?.includes(c) && (!mode.allowedCharacters || mode.allowedCharacters.includes(c));
  const bestUnit = new Map<string, string>(); // one unit per character (highest IV for flavor only; IV has no combat effect)
  for (const u of [...DEMO_UNITS].sort((a, b) => (b.iv.a + b.iv.b + b.iv.c) - (a.iv.a + a.iv.b + a.iv.c))) if (!bestUnit.has(u.characterId)) bestUnit.set(u.characterId, u.id);
  const stars = () => out.reduce((t, k) => t + RULESET.characters[UNIT_BY_ID[k].characterId].stars, 0);
  const cands = [...bestUnit.entries()].filter(([c]) => !chars.has(c) && ok(c)).sort((a, b) => RULESET.characters[b[0]].stars - RULESET.characters[a[0]].stars);
  // greedy: take the most expensive candidate that still leaves room to finish with the cheapest remaining ones
  while (out.length < mode.deckSize && cands.length) {
    const need = mode.deckSize - out.length - 1;
    const idx = cands.findIndex(([c], i) => {
      const rest = cands.filter((_, j) => j !== i).map(([x]) => RULESET.characters[x].stars).sort((a, b) => a - b).slice(0, need);
      return rest.length === need && stars() + RULESET.characters[c].stars + rest.reduce((t, x) => t + x, 0) <= mode.starLimit;
    });
    if (idx < 0) return null;
    const [c, id] = cands.splice(idx, 1)[0]; chars.add(c); out.push(id);
  }
  return out.length === mode.deckSize ? out : null;
}

export function playerEntry(deck: SavedDeck, name = 'Você'): PlayerEntry {
  return { id: 'player', name, kind: 'human', deck: deck.slots.filter(Boolean) as string[], collection: PLAYER_COLLECTION };
}

/** Creates a legal starter deck for the selected arena if the player has none (both Decks and Arena call this). */
export function ensureStarterDeck() {
  const st = decksStore.get();
  if (st.decks.length) return;
  const mode = modeOf(st.modeId);
  const slots = autoFill([], mode) ?? [];
  const d = { id: 'd' + Math.random().toString(36).slice(2, 7), name: 'Deck inicial', slots: [...slots, ...Array(Math.max(0, mode.deckSize - slots.length)).fill(null)] };
  decksStore.set({ decks: [d], activeId: d.id });
}
