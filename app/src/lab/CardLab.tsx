import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Card, FX_DEFAULTS, type CardVariant, type FxConfig } from '@/cards/Card';
import type { CardView } from '@/cards/viewModel';
import { CHARACTERS, CHAR_BY_ID, SKIN_LIST } from '@/demo/characters';
import { FINISH_LIST, RARITY_LIST, RARITIES, ORIGINS } from '@/config/universe';
import type { FinishId, RarityId, SkinId } from '@/domain/types';
import { PROVISIONAL } from '@/config/provisional';
import { Btn, DemoTag, Range, Switch } from '@/ui/common';
import { Icon } from '@/art/icons';
import { createStore } from '@/state/store';
import { toast } from '@/ui/toast';
import CombatLab from './CombatLab';
import BattleLab from './BattleLab';

interface LabCfg {
  characterId: string; skin: SkinId; finish: FinishId; rarity: RarityId | 'auto'; variant: CardVariant; artVariant: 'A' | 'B' | 'C';
  patternSeed: number; iv: { a: number; b: number; c: number }; stars: number; power: number; damage: number; serial: boolean;
  fx: Partial<FxConfig>; light: { on: boolean; x: number; y: number }; quality: 'global' | 'low' | 'medium' | 'high' | 'ultra';
}
const DEFAULT: LabCfg = {
  characterId: 'don-capone', skin: 'original', finish: 'prisma', rarity: 'auto', variant: 'inspect', artVariant: 'A', patternSeed: 4242,
  iv: { a: 12, b: 9, c: 14 }, stars: 4, power: 7, damage: 5, serial: true, fx: {}, light: { on: false, x: 30, y: 25 }, quality: 'global',
};
const labStore = createStore<{ presets: { name: string; cfg: LabCfg }[] }>('lab', { presets: [] });

const QUALITY: Record<string, Partial<FxConfig>> = {
  low: { tilt: false, parallax: 0, particles: 0, aura: 0, ambient: false, idle: false },
  medium: { parallax: 0, particles: 0, aura: 0 },
  high: { particles: 0.6, aura: 0.7 }, ultra: { particles: 1, aura: 1 },
};

function toView(c: LabCfg): CardView {
  const ch = CHAR_BY_ID[c.characterId]; const sk = SKIN_LIST.find(s => s.id === c.skin)!;
  const rarity = c.rarity === 'auto' ? ch.rarity : c.rarity;
  return {
    key: 'lab', characterId: ch.id, name: ch.name, title: ch.title, origin: ch.origin, rarity, skin: c.skin, skinName: sk.name, skinRarity: sk.rarity,
    stars: c.stars, power: c.power, damage: c.damage, abilityName: ch.ability.name, abilityText: ch.ability.text, iv: c.iv,
    ivPct: Math.round(((c.iv.a + c.iv.b + c.iv.c) / (PROVISIONAL.ivMax * 3)) * 100), finish: c.finish, variant: c.artVariant, patternSeed: c.patternSeed,
    serial: c.serial ? { n: 42, of: 250 } : undefined, edition: 'Lab (demo)', season: 'Temporada 0', limited: c.serial, demo: true, legacy: ch.status !== 'oficial',
  };
}
function fxFor(c: LabCfg): Partial<FxConfig> {
  const q = c.quality === 'global' ? {} : QUALITY[c.quality];
  return { ...c.fx, ...q, light: c.light.on ? { x: c.light.x, y: c.light.y } : null };
}

function useFps() {
  const [fps, setFps] = useState(0);
  useEffect(() => { let f = 0, t0 = performance.now(), raf = 0; const loop = (t: number) => { f++; if (t - t0 >= 1000) { setFps(f); f = 0; t0 = t; } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf); }, []);
  return fps;
}

const VARIANTS: [CardVariant, string][] = [['compact', 'Coleção'], ['arena', 'Arena'], ['inspect', 'Inspeção'], ['market', 'Mercado'], ['cinematic', 'Cinemática'], ['deck', 'Deck']];

export default function CardLab() {
  const [tab, setTab] = useState<'card' | 'combat' | 'battle'>(location.hash.includes('battle') ? 'battle' : 'card');
  const [a, setA] = useState<LabCfg>(DEFAULT);
  const [b, setB] = useState<LabCfg>({ ...DEFAULT, finish: 'obsidiana', characterId: 'nyx', skin: 'ascendida' });
  const [which, setWhich] = useState<'A' | 'B'>('A');
  const [compare, setCompare] = useState(false);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [presetName, setPresetName] = useState('');
  const fps = useFps();
  const cur = which === 'A' ? a : b; const setCur = which === 'A' ? setA : setB;
  const patch = (p: Partial<LabCfg>) => setCur({ ...cur, ...p });
  const fxp = (p: Partial<FxConfig>) => patch({ fx: { ...cur.fx, ...p } });
  const baseFx = { ...FX_DEFAULTS[cur.variant], ...cur.fx };
  const views = useMemo(() => ({ a: toView(a), b: toView(b) }), [a, b]);
  const presets = labStore.get().presets;
  const [, force] = useState(0);
  useEffect(() => labStore.subscribe(() => force(n => n + 1)), []);
  const stage = useRef<HTMLDivElement>(null);

  const onLightDrag = (e: PointerEvent) => {
    const el = stage.current; if (!el) return; const r = el.getBoundingClientRect();
    patch({ light: { on: true, x: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)) } });
  };
  const cardW = device === 'mobile' ? 170 : cur.variant === 'compact' || cur.variant === 'market' ? 240 : cur.variant === 'deck' ? 150 : 340;

  const renderStage = (cfg: LabCfg, view: CardView, tag?: string) => (
    <div class={`lab-device lab-device--${device}`}>
      {tag && <span class="lab-tag">{tag}</span>}
      <div style={`width:${device === 'mobile' ? Math.min(cardW, 200) : cardW}px`}>
        <Card view={view} variant={cfg.variant} fx={fxFor(cfg)} ignoreProfile={cfg.quality !== 'global'} />
      </div>
      <div class="lab-device__label">{device === 'mobile' ? '390 × 844 (simulado)' : 'Desktop'} · {cfg.variant}</div>
    </div>
  );

  return (
    <div class="screen lab">
      <div class="lab__head">
        <div><div class="eyebrow">Ferramenta interna · somente desenvolvimento</div><h1>Card <em>Lab</em></h1></div>
        <div class="tabs" role="tablist"><button class="tab" role="tab" aria-selected={tab === 'card'} onClick={() => setTab('card')}>Cartas</button><button class="tab" role="tab" aria-selected={tab === 'combat'} onClick={() => setTab('combat')}>Efeitos de combate</button><button class="tab" role="tab" aria-selected={tab === 'battle'} onClick={() => setTab('battle')}>Battle Lab (motor)</button></div>
        <span class="chip" title="Quadros por segundo desta página"><Icon name="clock" size={16} /> {fps} fps</span>
      </div>
      {tab === 'battle' ? <BattleLab /> : tab === 'combat' ? <CombatLab /> : (
        <div class="lab__grid">
          <aside class="lab__controls panel panel--flat">
            <div class="row row--wrap">
              <div class="seg" role="group" aria-label="Configuração ativa"><button aria-pressed={which === 'A'} onClick={() => setWhich('A')}>A</button><button aria-pressed={which === 'B'} onClick={() => setWhich('B')}>B</button></div>
              <label class="row small"><Switch on={compare} onChange={setCompare} label="Comparar A/B" /> Comparar A/B</label>
              <Btn size="sm" variant="ghost" onClick={() => (which === 'A' ? setB({ ...a, fx: { ...a.fx } }) : setA({ ...b, fx: { ...b.fx } }))}>Copiar {which === 'A' ? 'A→B' : 'B→A'}</Btn>
            </div>
            <Sec title="Identidade">
              <Sel label="Personagem" value={cur.characterId} onChange={v => patch({ characterId: v })} opts={CHARACTERS.map(c => [c.id, `${c.name} · ${ORIGINS[c.origin].name}`])} />
              <Sel label="Skin / variante narrativa" value={cur.skin} onChange={v => patch({ skin: v as SkinId })} opts={SKIN_LIST.map(s => [s.id, s.name])} />
              <Sel label="Variante artística (rótulo)" value={cur.artVariant} onChange={v => patch({ artVariant: v as 'A' | 'B' | 'C' })} opts={[['A', 'A'], ['B', 'B'], ['C', 'C']]} />
              <Sel label="Raridade (moldura)" value={cur.rarity} onChange={v => patch({ rarity: v as RarityId | 'auto' })} opts={[['auto', 'Do personagem'], ...RARITY_LIST.map(r => [r.id, `${r.name} (${r.gems} ◆)`] as [string, string])]} />
              <div class="field"><span class="label">Acabamento</span><div class="finish-row">{FINISH_LIST.map(f => <button key={f.id} class={`finish-sw ${cur.finish === f.id ? 'is-on' : ''}`} onClick={() => patch({ finish: f.id })} aria-pressed={cur.finish === f.id} title={f.blurb}><i style={`background:${f.swatch}`} />{f.name}</button>)}</div></div>
              <div class="row"><Range label="Padrão visual (seed)" value={cur.patternSeed} min={1} max={99999} step={1} fmt={v => String(v)} onChange={v => patch({ patternSeed: v })} /><Btn size="sm" variant="ghost" onClick={() => patch({ patternSeed: 1 + Math.floor(Math.random() * 99999) })} icon="refresh">Sortear</Btn></div>
              <label class="row small"><Switch on={cur.serial} onChange={v => patch({ serial: v })} label="Número de série" /> Número de série (#042/250)</label>
            </Sec>
            <Sec title="Atributos (demo)">
              <Range label="Poder" min={1} max={10} step={1} value={cur.power} fmt={String} onChange={v => patch({ power: v })} />
              <Range label="Dano" min={1} max={10} step={1} value={cur.damage} fmt={String} onChange={v => patch({ damage: v })} />
              <Range label="Estrelas" min={1} max={5} step={1} value={cur.stars} fmt={String} onChange={v => patch({ stars: v })} />
              <Range label="IV · Força" min={0} max={15} step={1} value={cur.iv.a} fmt={String} onChange={v => patch({ iv: { ...cur.iv, a: v } })} />
              <Range label="IV · Impacto" min={0} max={15} step={1} value={cur.iv.b} fmt={String} onChange={v => patch({ iv: { ...cur.iv, b: v } })} />
              <Range label="IV · Técnica" min={0} max={15} step={1} value={cur.iv.c} fmt={String} onChange={v => patch({ iv: { ...cur.iv, c: v } })} />
              <div class="row small"><span class="label">IV geral</span><span class="num">{Math.round(((cur.iv.a + cur.iv.b + cur.iv.c) / 45) * 100)}%</span><Btn size="sm" variant="ghost" onClick={() => patch({ iv: { a: 15, b: 15, c: 15 } })}>Perfeito</Btn></div>
            </Sec>
            <Sec title="Variante de carta e qualidade">
              <div class="chips">{VARIANTS.map(([v, l]) => <button key={v} class="chip chip--btn" aria-pressed={cur.variant === v} onClick={() => patch({ variant: v })}>{l}</button>)}</div>
              <div class="seg" role="group" aria-label="Qualidade simulada">{(['global', 'low', 'medium', 'high', 'ultra'] as const).map(q => <button key={q} aria-pressed={cur.quality === q} onClick={() => patch({ quality: q })}>{q === 'global' ? 'Sistema' : q}</button>)}</div>
              <div class="seg" role="group" aria-label="Dispositivo"><button aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button><button aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button></div>
            </Sec>
            <Sec title="Efeitos">
              <Range label="Holografia" value={baseFx.holo} max={1.5} onChange={v => fxp({ holo: v })} />
              <Range label="Reflexos / brilho" value={baseFx.sheen} max={1.5} onChange={v => fxp({ sheen: v })} />
              <Range label="Granulado (glitter)" value={baseFx.glitter} max={1.5} onChange={v => fxp({ glitter: v })} />
              <Range label="Brilho localizado" value={baseFx.spot} max={1.5} onChange={v => fxp({ spot: v })} />
              <Range label="Textura de material" value={baseFx.texture} max={1.5} onChange={v => fxp({ texture: v })} />
              <Range label="Parallax" value={baseFx.parallax} max={1.5} onChange={v => fxp({ parallax: v })} />
              <Range label="Inclinação máx. (°)" value={baseFx.tiltMax} min={0} max={30} step={1} fmt={String} onChange={v => fxp({ tiltMax: v })} />
              <Range label="Partículas" value={baseFx.particles} max={1.5} onChange={v => fxp({ particles: v })} />
              <Range label="Aura" value={baseFx.aura} max={1.5} onChange={v => fxp({ aura: v })} />
              <label class="row small"><Switch on={baseFx.breakFrame} onChange={v => fxp({ breakFrame: v })} label="Frame Break" /> Frame Break (personagem rompe a moldura)</label>
              <label class="row small"><Switch on={baseFx.ambient} onChange={v => fxp({ ambient: v })} label="Animação ambiente" /> Cenário e personagem animados</label>
              <label class="row small"><Switch on={baseFx.idle} onChange={v => fxp({ idle: v })} label="Movimento automático" /> Balanço automático (sem ponteiro)</label>
            </Sec>
            <Sec title="Iluminação">
              <label class="row small"><Switch on={cur.light.on} onChange={v => patch({ light: { ...cur.light, on: v } })} label="Luz fixa" /> Fonte de luz fixa (arraste no palco)</label>
              <Range label="Intensidade da luz" value={baseFx.lightPower} max={2} onChange={v => fxp({ lightPower: v })} />
            </Sec>
            <Sec title="Predefinições">
              <div class="row"><input class="input" placeholder="Nome da predefinição" value={presetName} onInput={e => setPresetName((e.target as HTMLInputElement).value)} aria-label="Nome da predefinição" /><Btn size="sm" onClick={() => { if (!presetName.trim()) return; labStore.set(s => ({ presets: [...s.presets, { name: presetName.trim(), cfg: cur }] })); setPresetName(''); toast('Predefinição salva (local)'); }}>Salvar</Btn></div>
              <div class="chips">{presets.map((p, i) => <button key={i} class="chip chip--btn" onClick={() => setCur(p.cfg)}>{p.name}</button>)}</div>
              <Btn size="sm" variant="ghost" icon="scroll" onClick={() => { navigator.clipboard?.writeText(JSON.stringify(cur, null, 2)); toast('Configuração copiada (JSON)'); }}>Copiar JSON</Btn>
            </Sec>
          </aside>
          <section class="lab__stage" ref={stage} onPointerDown={e => { if (cur.light.on) { onLightDrag(e); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } }} onPointerMove={e => { if (cur.light.on && e.buttons) onLightDrag(e); }}>
            <div class="lab__stage-bg" />
            <DemoTag>Dados de demonstração</DemoTag>
            <div class={`lab__cards ${compare ? 'is-compare' : ''}`}>
              {renderStage(a, views.a, compare ? 'A' : undefined)}
              {compare && renderStage(b, views.b, 'B')}
              {!compare && which === 'B' && null}
            </div>
            {cur.light.on && <div class="lab__lightorb" style={`left:${cur.light.x}%;top:${cur.light.y}%`} aria-hidden="true"><Icon name="sun" size={22} /></div>}
            <p class="lab__hint tiny muted">Passe o mouse ou arraste o dedo sobre a carta · {RARITIES[(cur.rarity === 'auto' ? CHAR_BY_ID[cur.characterId].rarity : cur.rarity)].name} · {cur.finish}</p>
          </section>
        </div>
      )}
    </div>
  );
}

const Sec = ({ title, children }: { title: string; children: preact.ComponentChildren }) => <section class="lab__sec"><h3 class="lab__sec-title">{title}</h3><div class="stack">{children}</div></section>;
const Sel = ({ label, value, onChange, opts }: { label: string; value: string; onChange: (v: string) => void; opts: [string, string][] }) => (
  <label class="field"><span class="label">{label}</span><select class="select" value={value} onChange={e => onChange((e.target as HTMLSelectElement).value)}>{opts.map(([v, l]) => <option value={v}>{l}</option>)}</select></label>
);
