import type { ComponentChildren } from 'preact';
import { rankEmblem } from '@/config/assetCatalog';
import { Icon } from '@/art/icons';

/** V2 rank emblem (provisional crop): never upscaled beyond its native width; vector fallback when missing. */
export function RankEmblem({ tier, size = 64, label }: { tier: string; size?: number; label?: string }) {
  const a = rankEmblem(tier);
  if (!a) return <span class="meta-emb meta-emb--fb" style={`width:${size}px;height:${size}px`} aria-label={label}><Icon name="trophy" size={Math.round(size * 0.6)} /></span>;
  const w = Math.min(size, a.width), h = Math.round((a.height / a.width) * w);
  return <img class="meta-emb" src={a.src} width={w} height={h} alt={label ?? ''} aria-hidden={label ? undefined : 'true'} decoding="async" loading="lazy" draggable={false} data-provisional={a.provisional ? '1' : undefined} />;
}
export const LocalTag = ({ children = 'Local · não ligado ao servidor' }: { children?: ComponentChildren }) => <span class="demo-tag" title="Funciona só neste navegador, ainda sem integração com o servidor e sem valor">{children}</span>;
export const OffTag = ({ children = 'Indisponível' }: { children?: ComponentChildren }) => <span class="meta-off" title="Recurso desativado nesta etapa">{children}</span>;
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: [T, string][]; value: T; onChange: (t: T) => void; label: string }) {
  return <div class="tabs" role="tablist" aria-label={label} style="margin-bottom:16px">{tabs.map(([k, l]) => <button key={k} role="tab" class="tab" aria-selected={value === k} onClick={() => onChange(k)}>{l}</button>)}</div>;
}
