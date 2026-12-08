import type { ComponentChildren } from 'preact';
import { Icon } from '@/art/icons';
import { audio } from '@/audio/engine';
import { useEffect } from 'preact/hooks';

export const DemoTag = ({ children = 'Demo' }: { children?: ComponentChildren }) => <span class="demo-tag" title="Dado demonstrativo, não definitivo">{children}</span>;

export function Btn(p: { children: ComponentChildren; onClick?: (e: MouseEvent) => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg'; icon?: string; disabled?: boolean; block?: boolean; class?: string; href?: string; title?: string; sfx?: 'click' | 'nav' | 'back' | 'none'; type?: 'button' | 'submit' }) {
  const cls = `btn ${p.variant && p.variant !== 'primary' ? `btn--${p.variant}` : ''} ${p.size === 'lg' ? 'btn--lg' : p.size === 'sm' ? 'btn--sm' : ''} ${p.block ? 'btn--block' : ''} ${p.class ?? ''}`;
  const click = (e: MouseEvent) => { if (p.disabled) { e.preventDefault(); return; } if (p.sfx !== 'none') audio.sfx(p.sfx ?? 'click'); p.onClick?.(e); };
  const inner = <>{p.icon && <Icon name={p.icon} size={p.size === 'sm' ? 16 : 20} />}{p.children}</>;
  return p.href
    ? <a class={cls} href={p.href} onClick={click} title={p.title} aria-disabled={p.disabled}>{inner}</a>
    : <button class={cls} type={p.type ?? 'button'} onClick={click} disabled={p.disabled} title={p.title} onMouseEnter={() => audio.sfx('hover')}>{inner}</button>;
}

export function PageHead({ eyebrow, title, em, sub, accent, children }: { eyebrow?: string; title: string; em?: string; sub?: string; accent?: string; children?: ComponentChildren }) {
  return (
    <header class="page-head" style={accent ? `--accent:${accent}` : ''}>
      <div>{eyebrow && <div class="eyebrow">{eyebrow}</div>}<h1>{title} {em && <em>{em}</em>}</h1>{sub && <p class="sub">{sub}</p>}</div>
      {children && <div class="row row--wrap">{children}</div>}
    </header>
  );
}

export function Modal({ onClose, children, title }: { onClose: () => void; children: ComponentChildren; title?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div class="overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="modal panel" role="dialog" aria-modal="true" aria-label={title}>
        <div class="row" style="margin-bottom:12px">{title && <h3 class="grow">{title}</h3>}<button class="iconbtn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Currency = ({ icon, value, label, minor }: { icon: string; value: number | string; label: string; minor?: boolean }) => (
  <span class={`currency ${minor ? 'currency--minor' : ''}`} title={label}><Icon name={icon} size={18} class={`cur-${icon}`} /><span class="num">{typeof value === 'number' ? value.toLocaleString('pt-BR') : value}</span></span>
);

export const Meter = ({ v, kind = '', thin }: { v: number; kind?: 'life' | 'energy' | ''; thin?: boolean }) => (
  <div class={`bar ${kind ? `bar--${kind}` : ''} ${thin ? 'bar--thin' : ''}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><i style={`--v:${Math.max(0, Math.min(100, v))}%`} /></div>
);

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button class="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => { audio.sfx('click'); onChange(!on); }} />;
}
export function Range({ value, min = 0, max = 1, step = 0.01, onChange, label, fmt }: { value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; label: string; fmt?: (v: number) => string }) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <label class="field"><span class="row"><span class="label grow">{label}</span><span class="num small muted">{fmt ? fmt(value) : value.toFixed(2)}</span></span>
      <input class="range" type="range" min={min} max={max} step={step} value={value} style={`--fill:${fill}%`} onInput={e => onChange(Number((e.target as HTMLInputElement).value))} aria-label={label} /></label>
  );
}
