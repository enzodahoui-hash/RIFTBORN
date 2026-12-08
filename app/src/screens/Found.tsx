import { useState } from 'preact/hooks';
import { Btn } from '@/ui/common';
import { Avatar, AVATAR_COUNT, Emblem, EMBLEM_COUNT } from '@/art/emblems';
import { profileStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { audio } from '@/audio/engine';
import { Card } from '@/cards/Card';
import { toCardView } from '@/cards/viewModel';
import { DEMO_UNITS } from '@/demo/units';

const PALETTE = ['#d9a441', '#ea4b3a', '#2fd3c0', '#4aa0ff', '#7c52ff', '#5bd68a', '#f2f2f2', '#ff7ab8'];
const STEPS = ['Nome', 'Líder', 'Emblema', 'Cores', 'Prólogo'];

export default function Found() {
  const p = useStore(profileStore);
  const [step, setStep] = useState(0);
  const [intro, setIntro] = useState(false);
  const set = (x: Partial<typeof p>) => profileStore.set(x);
  const valid = [p.orgName.trim().length >= 3, p.leaderName.trim().length >= 2, true, true, true][step];
  const next = () => { audio.sfx('click'); if (step < 4) setStep(step + 1); else { setIntro(true); audio.sfx('victory'); } };
  const finish = () => { profileStore.set({ founded: true }); audio.sfx('nav'); location.hash = '#/'; };
  const view = toCardView(DEMO_UNITS.find(u => u.characterId === 'nyx') ?? DEMO_UNITS[0]);

  if (intro) return (
    <div class="found found--intro" style={`--org:${p.primary};--org2:${p.secondary}`}>
      <div class="found__vignette" />
      <div class="intro">
        <div class="intro__card"><Card view={view} variant="cinematic" /></div>
        <div class="intro__text">
          <div class="eyebrow">Cinzaluz · Prólogo</div>
          <h1 class="intro__l1">A cidade tem muitas portas.</h1>
          <p class="intro__l2">A maioria pertence a alguém. A sua ainda está sem placa.</p>
          <div class="intro__org"><Emblem index={p.emblem} size={72} primary={p.primary} secondary="#0b0912" /><div><b>{p.orgName}</b><span>Líder: {p.leaderName}</span></div></div>
          <p class="small muted">Esta introdução é demonstrativa; o roteiro final está em aberto.</p>
          <Btn size="lg" class="btn--cta" icon="flag" onClick={finish}>Abrir as portas</Btn>
        </div>
      </div>
    </div>
  );

  return (
    <div class="found" style={`--org:${p.primary};--org2:${p.secondary}`}>
      <div class="found__vignette" />
      <div class="found__panel panel panel--glass">
        <div class="eyebrow">Fundação da organização</div>
        <h1 class="display found__title">Dê um nome à sua <em>organização</em></h1>
        <ol class="steps" aria-label="Etapas">{STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} class={i < step ? 'done' : ''}>{s}</li>)}</ol>

        <div class="found__body">
          <div class="found__form">
            {step === 0 && <label class="field"><span class="label">Nome da organização</span><input class="input" maxLength={28} value={p.orgName} onInput={e => set({ orgName: (e.target as HTMLInputElement).value })} aria-label="Nome da organização" /><span class="small muted">3 a 28 caracteres.</span></label>}
            {step === 1 && <>
              <label class="field"><span class="label">Nome do líder</span><input class="input" maxLength={20} value={p.leaderName} onInput={e => set({ leaderName: (e.target as HTMLInputElement).value })} aria-label="Nome do líder" /></label>
              <div class="label">Retrato</div>
              <div class="pick-grid">{Array.from({ length: AVATAR_COUNT }, (_, i) => <button key={i} class={`pick ${p.avatar === i ? 'is-on' : ''}`} aria-pressed={p.avatar === i} aria-label={`Retrato ${i + 1}`} onClick={() => { set({ avatar: i }); audio.sfx('select'); }}><Avatar index={i} size={72} /></button>)}</div>
            </>}
            {step === 2 && <>
              <div class="label">Emblema</div>
              <div class="pick-grid">{Array.from({ length: EMBLEM_COUNT }, (_, i) => <button key={i} class={`pick ${p.emblem === i ? 'is-on' : ''}`} aria-pressed={p.emblem === i} aria-label={`Emblema ${i + 1}`} onClick={() => { set({ emblem: i }); audio.sfx('select'); }}><Emblem index={i} size={56} primary={p.primary} secondary="#0b0912" /></button>)}</div>
            </>}
            {step === 3 && <>
              <div class="label">Cor principal</div>
              <div class="swatches">{PALETTE.map(c => <button key={c} class={`swatch ${p.primary === c ? 'is-on' : ''}`} style={`--c:${c}`} aria-label={`Cor ${c}`} aria-pressed={p.primary === c} onClick={() => { set({ primary: c }); audio.sfx('select'); }} />)}</div>
              <div class="label">Cor secundária</div>
              <div class="swatches">{PALETTE.map(c => <button key={c} class={`swatch ${p.secondary === c ? 'is-on' : ''}`} style={`--c:${c}`} aria-label={`Cor secundária ${c}`} aria-pressed={p.secondary === c} onClick={() => { set({ secondary: c }); audio.sfx('select'); }} />)}</div>
              <label class="field"><span class="label">Lema (opcional)</span><input class="input" maxLength={44} value={p.motto} onInput={e => set({ motto: (e.target as HTMLInputElement).value })} aria-label="Lema" /></label>
            </>}
            {step === 4 && <div class="stack"><p>Tudo pronto. Sua organização será apresentada à cidade num prólogo curto.</p><p class="small muted">Nada aqui é definitivo: você poderá alterar emblema e cores depois no Perfil.</p></div>}
          </div>
          <aside class="found__preview" aria-label="Pré-visualização">
            <div class="idcard" style={`--c1:${p.primary};--c2:${p.secondary}`}>
              <div class="idcard__emblem"><Emblem index={p.emblem} size={84} primary={p.primary} secondary="#0b0912" /></div>
              <div class="idcard__name">{p.orgName || 'Sem nome'}</div>
              <div class="idcard__motto">{p.motto || 'Sem lema'}</div>
              <div class="idcard__leader"><Avatar index={p.avatar} size={44} /><div><span class="small muted">Líder</span><b>{p.leaderName || '—'}</b></div></div>
            </div>
          </aside>
        </div>

        <div class="row found__nav">
          <Btn variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)} icon="back">Voltar</Btn>
          <span class="grow" />
          <Btn disabled={!valid} onClick={next} icon={step === 4 ? 'play' : 'chevron'}>{step === 4 ? 'Iniciar prólogo' : 'Continuar'}</Btn>
        </div>
      </div>
    </div>
  );
}
