import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { Card, type CardVariant } from '@/cards/Card';
import { resolveAsset } from '@/assets/manifest';
import { Icon } from '@/art/icons';
import { Modal } from '@/ui/common';
import { oddsReport, regionAvailability, transformOdds } from '@/economy/tables.ts';
import type { RelicTier, Unit } from '@/economy/types.ts';
import { ctx } from './host';
import { unitCardView, summarizeUnit, RARITY_PT, originName, pctFmt, tierName, charOfEcon } from './view';

const BASE = import.meta.env.BASE_URL ?? '/';

/** Renders an asset from the central catalog. Non-final art always carries a visible label. */
export function AssetImg({ id, alt, class: cls, decorative }: { id: string; alt: string; class?: string; decorative?: boolean }) {
  const a = resolveAsset(id, BASE);
  // Decorative scene layers: while art is not final, show only a discreet label (ambience comes from CSS layers).
  if (decorative && !a.final && !a.provisional) return <span class={`asset asset--bgph ${cls ?? ''}`} data-asset={id}><span class="asset__label">Cenário: {a.label}</span></span>;
  return (
    <span class={`asset ${cls ?? ''} ${a.final ? '' : a.provisional ? 'asset--prov' : 'asset--ph'}`} data-asset={id} style={a.provisional && a.entry ? `--native-w:${a.entry.width}px` : undefined}>
      {a.src ? <img src={a.src} alt={alt} loading="lazy" decoding="async" draggable={false} width={a.entry?.width || undefined} height={a.entry?.height || undefined} /> : <span class="asset__missing" />}
      {!a.final && <span class="asset__label">{a.label}</span>}
    </span>
  );
}

/** Unit as a card. Characters without art in the repo (Zed) show the catalog's pending-art panel, never generated art. */
export function UnitCard({ unit, variant = 'compact', onClick, selected }: { unit: Unit; variant?: CardVariant; onClick?: () => void; selected?: boolean }) {
  const v = useMemo(() => unitCardView(unit), [unit.id, unit.equippedSkin, unit.bound?.serial]);
  const s = summarizeUnit(unit);
  if (v) return <Card view={v} variant={variant} onClick={onClick} selected={selected} interactive={variant !== 'compact'} />;
  return (
    <div class={`pending-card r-${s.rarity} ${selected ? 'is-selected' : ''}`} role={onClick ? 'button' : 'img'} tabIndex={onClick ? 0 : undefined} onClick={onClick}
      onKeyDown={(e) => { if (onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}
      aria-label={`${s.name}, ${RARITY_PT[s.rarity]}, IV ${s.ivPct}%, arte pendente`}>
      <AssetImg id={`character.${unit.characterId}.fullart`} alt="" />
      <span class="pending-card__name">{s.name}</span>
      <span class="pending-card__meta">{RARITY_PT[s.rarity]} · {originName(s.origin)} · IV {s.ivPct}%</span>
      <span class="pending-card__note">Sem dados de combate nesta versão</span>
    </div>
  );
}

export const IvBadge = ({ pct, perfect, zero }: { pct: number; perfect: boolean; zero: boolean }) => (
  <span class={`ivbadge ${perfect ? 'ivbadge--perfect' : ''} ${zero ? 'ivbadge--zero' : ''}`} title={perfect ? 'IV perfeito (15/15/15)' : zero ? 'IV 0% (0/0/0)' : 'Percentual de IV (pesos iguais)'}>
    {perfect ? <><Icon name="star" size={14} /> Perfeito</> : zero ? 'Marco 0%' : `IV ${pct}%`}
  </span>
);

export function Locks({ locks }: { locks: string[] }) {
  if (!locks.length) return null;
  const L: Record<string, string> = { listing: 'Anunciada', auction: 'Em leilão', trade: 'Em troca', match: 'Em partida', protected: 'Protegida' };
  return <>{locks.map((l) => <span key={l} class="tag tag--lock"><Icon name="lock" size={12} /> {L[l] ?? l}</span>)}</>;
}

/** Public odds for a relic: rarity stage + per-character probability, with table/config versions. */
export function OddsModal({ tier, region, onClose }: { tier: RelicTier; region?: string; onClose: () => void }) {
  const o = oddsReport(ctx.cfg, ctx.cat, tier, region);
  const [q, setQ] = useState('');
  const chars = o.characters.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.perSlot - a.perSlot);
  return (
    <Modal title={`Chances — ${ctx.cfg.relics[tier].label}${region ? ` · ${originName(region)}` : ''}`} onClose={onClose}>
      <p class="small muted">Tabela <b>{o.configVersion}</b> · catálogo <b>{o.catalogVersion}</b> · <b>EXPERIMENTAL</b> (não são as chances finais). {o.characterSlots} vaga(s) de personagem por abertura. Sorteio em duas etapas: raridade, depois personagem dentro da raridade. Nenhuma chance muda conforme seu comportamento, derrotas ou gastos.</p>
      {o.notes.map((n) => <p key={n} class="small">{n}</p>)}
      <table class="tbl"><thead><tr><th>Raridade</th><th class="num">Tabela</th><th class="num">Efetiva</th><th class="num">Personagens</th></tr></thead>
        <tbody>{o.rarity.map((r) => <tr key={r.rarity}><td>{RARITY_PT[r.rarity]}</td><td class="num">{r.tablePct}%</td><td class="num">{r.effectivePct.toFixed(2)}%</td><td class="num">{r.eligible}</td></tr>)}</tbody></table>
      <label class="field" style="margin-top:12px"><span class="label">Buscar personagem</span><input class="input" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label>
      <table class="tbl"><thead><tr><th>Personagem</th><th>Raridade</th><th class="num">Por vaga</th><th class="num">≥1 na abertura</th></tr></thead>
        <tbody>{chars.map((c) => <tr key={c.characterId}><td>{c.name}</td><td>{RARITY_PT[c.rarity]}</td><td class="num">{pctFmt(c.perSlot, 3)}</td><td class="num">{pctFmt(c.perRelicAtLeastOne, 3)}</td></tr>)}</tbody></table>
      <p class="small muted">IVs: Força, Impacto e Técnica independentes e uniformes de 0 a 15. Unidade perfeita (15/15/15) = 1/4096 por personagem recebido.</p>
    </Modal>
  );
}

export function TransformOddsModal({ onClose }: { onClose: () => void }) {
  const o = transformOdds(ctx.cfg, ctx.cat);
  const byTier = new Map<string, number>(); for (const x of o) byTier.set(x.tier, (byTier.get(x.tier) ?? 0) + x.p);
  return (
    <Modal title="Chances — Transformação de 3 fragmentos" onClose={onClose}>
      <p class="small muted">Tabela <b>{ctx.cfg.version}</b> (EXPERIMENTAL). Resultado: sempre uma skin permanente (nunca fragmento, nunca essência). Raridade estética mínima: <b>{tierName(ctx.cfg.workshop.transform.minTier)}</b>. Política para skin já possuída: <b>{ctx.cfg.workshop.transform.duplicatePolicy}</b> (provisória, configurável). Não existe receita “3 fragmentos iguais = mesma skin”.</p>
      <table class="tbl"><thead><tr><th>Raridade estética</th><th class="num">Chance</th></tr></thead><tbody>{[...byTier].map(([t, p]) => <tr key={t}><td>{tierName(t)}</td><td class="num">{pctFmt(p)}</td></tr>)}</tbody></table>
      <table class="tbl"><thead><tr><th>Skin</th><th>Personagem</th><th class="num">Chance</th></tr></thead><tbody>{o.map((x) => <tr key={x.skinId}><td>{x.name}</td><td>{charOfEcon(x.characterId)?.name}</td><td class="num">{pctFmt(x.p, 3)}</td></tr>)}</tbody></table>
    </Modal>
  );
}

export const RegionNote = ({ region }: { region: string }) => { const a = regionAvailability(ctx.cat, region); return a.ok ? <span class="small muted">{a.count} personagem(ns) lançado(s)</span> : <span class="small warn">Indisponível: {a.reason}</span>; };

export function DemoBanner({ children }: { children: ComponentChildren }) {
  return <div class="demo-banner" role="note"><Icon name="info" size={16} /><span>{children}</span></div>;
}
