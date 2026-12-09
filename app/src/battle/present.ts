import type { Fighter, MatchResult, ModifierLog, RoundRecord, Side } from '@/combat/types.ts';
import { RULESET } from '@/combat/content.ts';
import type { RewardGrant } from '@/combat/rewards.ts';
import { grantOnce } from '@/combat/rewards.ts';
import { toCardView, type CardView } from '@/cards/viewModel';
import { makeUnit } from '@/demo/units';
import { econ } from '@/econ-client/host';
import { toCardUnit } from '@/inventory/units';
import { CHAR_BY_ID } from '@/demo/characters';
import { createStore } from '@/state/store';

/** Presentation only: text and card views derived from engine records. No rule lives here. */
const npcViews = new Map<string, CardView>();
export function fighterView(f: Fighter): CardView {
  const own = econ().units[f.unitId];            // my server unit (opponent units are not in my replica)
  if (own) return toCardView(toCardUnit(own));
  let v = npcViews.get(f.unitId);
  if (!v) {
    const u = makeUnit(CHAR_BY_ID[f.characterId], 31, 0, true);   // neutral look for cards I can't see the cosmetics of
    v = toCardView({ ...u, id: f.unitId, demo: false });
    npcViews.set(f.unitId, v);
  }
  return v;
}

export const SIDE_NAME = (me: Side, s: Side) => (s === me ? 'Você' : 'Oponente');
export function resultText(r: MatchResult, me: Side): { title: string; tone: 'win' | 'loss' | 'draw'; reason: string } {
  const reason = {
    ko: 'por nocaute', life: 'decidido pela vida restante após a 4ª rodada', energy: 'vida empatada: decidido pela energia restante',
    draw: 'vida e energia iguais após a 4ª rodada', simultaneous_ko: 'nocaute simultâneo por efeitos (regra provisória: empate)', forfeit: 'por abandono',
  }[r.reason];
  if (r.outcome === 'draw') return { title: 'Empate', tone: 'draw', reason };
  return r.winner === me ? { title: 'Vitória', tone: 'win', reason } : { title: 'Derrota', tone: 'loss', reason };
}
export function tieText(rec: RoundRecord): string | null {
  if (rec.tieBreak === 'basePower') return 'Ataques iguais: venceu o maior poder base.';
  if (rec.tieBreak === 'initiative') return `Ataques e poder base iguais: decidiu a iniciativa (sorteada nesta rodada: ${rec.initiative === 'p1' ? 'você' : 'oponente'}).`;
  return null;
}
const STAT: Record<ModifierLog['stat'], string> = { power: 'Poder', attack: 'Ataque', attackPct: 'Ataque %', damage: 'Dano', damageTaken: 'Dano recebido', block: 'Alvo de bloqueio', protect: 'Proteção', life: 'Vida', energy: 'Energia', status: 'Efeito' };
export function modText(m: ModifierLog, me: Side): string {
  const who = m.side === me ? 'Você' : 'Oponente';
  const sign = m.amount > 0 ? '+' : '';
  const val = m.stat === 'block' || m.stat === 'protect' || m.stat === 'status' ? (m.note ?? '') : `${sign}${m.amount}${m.stat === 'attackPct' ? '%' : ''}`;
  const src = ({ ability: 'habilidade', bonus: 'bônus de origem', synergy: 'sinergia', arena: 'arena', boss: 'mecânica do chefe' } as Record<string, string>)[m.source] ?? m.source;
  return `${who} · ${STAT[m.stat]} ${val} — ${m.sourceName} (${src})${m.cancelled ? ` · cancelado: ${m.cancelled}` : ''}`;
}
export const charName = (id: string) => RULESET.characters[id]?.name ?? id;

/* ---------------------------------------------------- demo rewards (idempotent, local only) */
export interface RewardLedger { granted: string[]; orgXp: number; coins: number; fragments: number; charXp: Record<string, number>; last?: RewardGrant }
export const rewardsStore = createStore<RewardLedger>('rewards-demo', { granted: [], orgXp: 0, coins: 0, fragments: 0, charXp: {} });
/** Applies a grant once per (matchId, side). Repeated calls (re-render, double click, reconnect) do nothing. */
export function applyGrant(g: RewardGrant): boolean {
  const led = rewardsStore.get();
  const copy = { granted: [...led.granted] };
  if (!grantOnce(copy, g).ok) return false;
  const charXp = { ...led.charXp };
  for (const [k, v] of Object.entries(g.charXp)) charXp[k] = (charXp[k] ?? 0) + v;
  rewardsStore.set({ granted: copy.granted.slice(-200), orgXp: led.orgXp + g.orgXp, coins: led.coins + g.coins, fragments: led.fragments + g.fragments, charXp, last: g });
  return true;
}
