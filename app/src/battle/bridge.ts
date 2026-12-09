import type { ModeConfig, OwnedUnit, PlayerEntry } from '@/combat/types.ts';
import { RULESET } from '@/combat/content.ts';
import { MODES, DEFAULT_MODE } from '@/combat/modes.ts';
import { validateDeck, describeIssue, ivModsFor } from '@/combat/rules.ts';
import { decksStore, type SavedDeck } from '@/state/stores';
import { econ, ME } from '@/econ-client/host';
import { isUsable } from '@/inventory/units';

/**
 * CLIENT ADAPTER between the server inventory replica and the pure combat core — used ONLY for the deck-legality
 * preview. Matches are created on the server, which rebuilds the collection from its own records (V5 §1.3).
 */
export function playerCollection(): OwnedUnit[] {
  return Object.values(econ().units).filter((u) => u.owner === ME && !u.destroyed)
    .map((u) => ({ unitId: u.id, characterId: u.characterId, ivMods: ivModsFor(RULESET, u.iv, u.level), locked: !isUsable(u.id) }));
}
const unitChar = (id: string) => econ().units[id]?.characterId;
export const charName = (id: string) => RULESET.characters[id]?.name ?? id;
export const modeOf = (id: string | undefined): ModeConfig => MODES[id ?? DEFAULT_MODE] ?? MODES[DEFAULT_MODE];

export function deckReport(deck: SavedDeck | undefined, mode: ModeConfig) {
  const ids = (deck?.slots ?? []).filter(Boolean) as string[];
  const rep = validateDeck(ids, playerCollection(), mode, RULESET);
  return { ...rep, ids, messages: rep.issues.map(i => describeIssue(i, charName)) };
}

/** Best-effort legal fill: keeps chosen units, adds distinct characters, cheapest-first when the limit is tight. */
export function autoFill(current: (string | null)[], mode: ModeConfig): string[] | null {
  const keep = (current.filter(Boolean) as string[]).filter(k => isUsable(k));
  const chars = new Set<string>(); const out: string[] = [];
  for (const k of keep) { const c = unitChar(k)!; if (!chars.has(c) && out.length < mode.deckSize) { chars.add(c); out.push(k); } }
  const ok = (c: string) => RULESET.characters[c] && !mode.bannedCharacters?.includes(c) && (!mode.allowedCharacters || mode.allowedCharacters.includes(c));
  const bestUnit = new Map<string, string>(); // one usable unit per character (highest level, then IV)
  const pool = Object.values(econ().units).filter(u => isUsable(u.id));
  for (const u of pool.sort((a, b) => b.level - a.level || (b.iv.forca + b.iv.impacto + b.iv.tecnica) - (a.iv.forca + a.iv.impacto + a.iv.tecnica))) if (!bestUnit.has(u.characterId)) bestUnit.set(u.characterId, u.id);
  const stars = () => out.reduce((t, k) => t + RULESET.characters[unitChar(k)!].stars, 0);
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
  return { id: 'player', name, kind: 'human', deck: deck.slots.filter(Boolean) as string[], collection: playerCollection() };
}

/** Creates a legal starter deck for the selected arena if the player has none (both Decks and Arena call this). */
export function ensureStarterDeck() {
  const st = decksStore.get();
  if (st.decks.length || !ME || !Object.keys(econ().units).length) return;
  const mode = modeOf(st.modeId);
  const slots = autoFill([], mode) ?? [];
  const d = { id: 'd' + Math.random().toString(36).slice(2, 7), name: 'Deck inicial', slots: [...slots, ...Array(Math.max(0, mode.deckSize - slots.length)).fill(null)] };
  decksStore.set({ decks: [d], activeId: d.id });
}
