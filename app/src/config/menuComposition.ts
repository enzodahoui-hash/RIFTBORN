/**
 * Main-menu hero composition — DATA + one pure resolver (no DOM). Tested in tests/riftborn/menu.test.ts.
 *
 * Reference: docs/art/referencias/v2-menu-miticos-aprovado.webp (approved by the user, package V2, 2026-12-08):
 * the seven mythics of the origins, Zed in the centre, three in front and four behind. The mockup is a LAYOUT
 * reference only: it is never used as a clickable image and none of its numbers/names/chat lines are copied.
 *
 * Slot identities come from the catalogue's mythic per origin. Checked against the reference (2026-12-08):
 *   Ômega-13, Mamut Ancestral — match; Dom Marfim — matches the concept (cigar, mob boss), outfit differs;
 *   Nox — DOES NOT match the Véu figure in the reference (crowned woman); kept as the catalogue mythic, open question R8;
 *   Aurel, Zeca do Trem — no individual art yet → clearly labelled placeholder (never staging art).
 */
import type { RiftCandidate } from '../assets/riftborn.generated.ts';

export type SlotPos = 'front-l' | 'center' | 'front-r' | 'back-1' | 'back-2' | 'back-3' | 'back-4';
export interface MenuSlot { id: string; pos: SlotPos }
export interface MenuComposition {
  id: string;
  label: string;
  slots: MenuSlot[];
  /** user sign-off of the composition: placeholders are allowed for slots whose art is pending */
  approvedForMenu: boolean;
  note: string;
}

export const MYTHIC_COMPOSITION: MenuComposition = {
  id: 'mitica-definitiva',
  label: 'Os sete míticos das origens',
  slots: [
    { id: 'nox', pos: 'back-1' }, { id: 'aurel', pos: 'back-2' }, { id: 'mamut-ancestral', pos: 'back-3' }, { id: 'omega-13', pos: 'back-4' },
    { id: 'don-marfim', pos: 'front-l' }, { id: 'zed', pos: 'center' }, { id: 'zeca-do-trem', pos: 'front-r' },
  ],
  approvedForMenu: true,
  note: 'Referência aprovada no pacote V2. Arte pendente aparece como marcador identificado; nunca arte de staging.',
};

export const FALLBACK_COMPOSITION: MenuComposition = {
  id: 'eclipse-trio',
  label: 'Ordem do Eclipse',
  slots: [{ id: 'kaori', pos: 'front-l' }, { id: 'zed', pos: 'center' }, { id: 'renji', pos: 'front-r' }],
  approvedForMenu: true,
  note: 'Usada se a composição mítica perder o aval ou se o centro (Zed) ficar sem arte servida.',
};

export interface ResolvedSlot { pos: SlotPos; character: RiftCandidate; artPending: boolean }
export interface ResolvedComposition { composition: MenuComposition; slots: ResolvedSlot[]; pending: string[] }

/** What is still missing for the composition to be complete (shown in the dev asset audit). */
export function slotPending(comp: MenuComposition, catalog: RiftCandidate[]): string[] {
  const out: string[] = [];
  for (const s of comp.slots) {
    const c = catalog.find((x) => x.id === s.id);
    if (!c) { out.push(`${s.id}: não existe no catálogo`); continue; }
    if (!c.art) out.push(`${c.name}: sem arte individual`);
    else if (!c.art.served) out.push(`${c.name}: arte em validação (staging)`);
    if (c.release !== 'aprovado') out.push(`${c.name}: seleção de lançamento pendente`);
  }
  return out;
}

/**
 * The definitive composition is used when (a) it is complete, or (b) it has the user's sign-off AND its centre has
 * served art AND every slot id exists. Pending art becomes a labelled placeholder; staging art is never exposed.
 */
export function resolveMenuComposition(catalog: RiftCandidate[], definitive = MYTHIC_COMPOSITION, fallback = FALLBACK_COMPOSITION): ResolvedComposition {
  const pending = slotPending(definitive, catalog);
  const find = (id: string) => catalog.find((x) => x.id === id);
  const center = definitive.slots.find((s) => s.pos === 'center');
  const usable = pending.length === 0 || (definitive.approvedForMenu && !!center && !!find(center.id)?.art?.served && definitive.slots.every((s) => !!find(s.id)));
  const pick = usable ? definitive : fallback;
  const slots = pick.slots.map((s) => ({ s, c: find(s.id) })).filter((x): x is { s: MenuSlot; c: RiftCandidate } => !!x.c && (pick === definitive || !!x.c.art?.served))
    .map(({ s, c }) => ({ pos: s.pos, character: c, artPending: !c.art?.served }));
  return { composition: pick, slots, pending };
}
