import test from 'node:test';
import assert from 'node:assert/strict';
import { RIFT_CANDIDATES, type RiftCandidate } from '../../src/assets/riftborn.generated.ts';
import { FALLBACK_COMPOSITION, MYTHIC_COMPOSITION, resolveMenuComposition, slotPending } from '../../src/config/menuComposition.ts';

const at = (pos: string) => MYTHIC_COMPOSITION.slots.find((s) => s.pos === pos)!.id;

test('menu: seven mythics, one per origin, Zed centre, 3 front + 4 back (approved V2 reference)', () => {
  assert.equal(at('center'), 'zed');
  const cs = MYTHIC_COMPOSITION.slots.map((s) => RIFT_CANDIDATES.find((c) => c.id === s.id)!);
  assert.equal(new Set(cs.map((c) => c.origin)).size, 7);
  assert.ok(cs.every((c) => c.rarity === 'Mítica'));
  assert.equal(MYTHIC_COMPOSITION.slots.filter((s) => s.pos.startsWith('back')).length, 4);
  assert.equal(FALLBACK_COMPOSITION.slots.find((s) => s.pos === 'center')!.id, 'zed');
});

test('menu: live now with labelled placeholders only for the 2 mythics without art; staging art never used', () => {
  const r = resolveMenuComposition(RIFT_CANDIDATES);
  assert.equal(r.composition.id, 'mitica-definitiva'); assert.equal(r.slots.length, 7);
  assert.deepEqual(r.slots.filter((s) => s.artPending).map((s) => s.character.id).sort(), ['aurel', 'zeca-do-trem']);
  assert.ok(r.slots.filter((s) => !s.artPending).every((s) => s.character.art?.served));
  assert.ok(r.pending.some((p) => p.includes('seleção de lançamento pendente')));
});

test('menu: falls back to the Eclipse trio without sign-off, or if the centre loses served art', () => {
  assert.equal(resolveMenuComposition(RIFT_CANDIDATES, { ...MYTHIC_COMPOSITION, approvedForMenu: false }).composition.id, 'eclipse-trio');
  const noZed: RiftCandidate[] = RIFT_CANDIDATES.map((c) => c.id === 'zed' ? { ...c, art: { ...c.art!, served: false } } : c);
  const r = resolveMenuComposition(noZed);
  assert.equal(r.composition.id, 'eclipse-trio');
  assert.ok(r.slots.every((s) => s.character.art?.served), 'fallback shows only served art');
  assert.ok(slotPending(MYTHIC_COMPOSITION, noZed).some((p) => p.includes('staging')));
});

test('menu: becomes complete (no pending) once every slot has approved launch + served art', () => {
  const art = { file: 'x.webp', status: 'individual_aprovada', served: true, width: 1, height: 1, sha256: '0', source: 's' } as const;
  const ready = RIFT_CANDIDATES.map((c) => MYTHIC_COMPOSITION.slots.some((s) => s.id === c.id) ? { ...c, release: 'aprovado' as const, art: c.art?.served ? c.art : { ...art, file: `${c.id}.webp` } } : c);
  const r = resolveMenuComposition(ready, { ...MYTHIC_COMPOSITION, approvedForMenu: false });
  assert.equal(r.composition.id, 'mitica-definitiva'); assert.deepEqual(r.pending, []); assert.ok(r.slots.every((s) => !s.artPending));
});
