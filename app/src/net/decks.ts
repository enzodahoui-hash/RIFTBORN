/**
 * Decks live on the server (V5 §1.2): the server stores ONLY unitIds the account owns, and drops any unit
 * that was sold, traded or discarded on every read. `decksStore` is just the editing cache of the screen.
 */
import { api } from './api';
import { decksStore, type SavedDeck } from '@/state/stores';

interface ServerDeck { id: string; name: string; unitIds: string[]; report?: { ok: boolean } }
let applying = false, loadedOnce = false, timer: ReturnType<typeof setTimeout> | null = null;
const DECK_SIZE = 8;
const toSaved = (d: ServerDeck): SavedDeck => ({ id: d.id, name: d.name, slots: [...d.unitIds, ...Array(Math.max(0, DECK_SIZE - d.unitIds.length)).fill(null)].slice(0, DECK_SIZE) });
const safeId = (id: string) => (/^[a-z0-9-]{1,40}$/.test(id) ? id : 'd' + Math.random().toString(36).slice(2, 8));

export async function loadDecks(): Promise<void> {
  const r = await api<{ decks: ServerDeck[] }>('GET', '/api/decks');
  applying = true;
  try {
    const decks = r.decks.map(toSaved);
    const cur = decksStore.get();
    decksStore.set({ decks, activeId: decks.some((d) => d.id === cur.activeId) ? cur.activeId : decks[0]?.id ?? null });
  } finally { applying = false; }
  loadedOnce = true;
}

export async function saveDecksNow(): Promise<void> {
  if (timer) { clearTimeout(timer); timer = null; }
  const decks = decksStore.get().decks.slice(0, 20).map((d) => ({ id: safeId(d.id), name: d.name.slice(0, 40), unitIds: d.slots.filter(Boolean) as string[] }));
  await api('PUT', '/api/decks', { decks });
}

/** Debounced write-through: every local edit is persisted on the server (ownership re-checked there). */
decksStore.subscribe(() => {
  if (applying || !loadedOnce) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; saveDecksNow().catch((e) => console.warn('[decks] save failed', e)); }, 400);
});
export const resetDecksCache = () => { loadedOnce = false; applying = true; decksStore.set({ decks: [], activeId: null }); applying = false; };
