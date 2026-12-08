import { PageHead, Range, Switch, Btn } from '@/ui/common';
import { settingsStore, profileStore, libraryStore, decksStore } from '@/state/stores';
import { useStore } from '@/state/store';
import { useFx } from '@/state/fx';
import { audio } from '@/audio/engine';

export default function Settings() {
  const s = useStore(settingsStore); const fx = useFx();
  const set = (x: Partial<typeof s>) => settingsStore.set(x);
  const vol = (k: keyof typeof s.volume, v: number) => { settingsStore.set(o => ({ ...o, volume: { ...o.volume, [k]: v } })); };
  const row = (label: string, desc: string, ctl: preact.JSX.Element) => <div class="setrow"><div><b>{label}</b><span class="small muted">{desc}</span></div>{ctl}</div>;
  return (
    <div class="screen settings">
      <PageHead eyebrow="Preferências" title="Ajustes" em="e acessibilidade" sub="Efeitos, áudio e leitura. Salvos neste navegador." />
      <div class="setgrid">
        <section class="panel panel--glass"><h2 class="panel__title">Efeitos visuais</h2>
          {row('Qualidade', `Em uso: ${fx.level}${s.quality === 'auto' ? ' (automática)' : ''}`, <select class="select" value={s.quality} aria-label="Qualidade" onChange={e => set({ quality: (e.target as HTMLSelectElement).value as typeof s.quality })}><option value="auto">Automática</option><option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option><option value="ultra">Ultra</option></select>)}
          {row('Reduzir movimento', 'Desliga animações contínuas e inclinação.', <select class="select" value={s.reduceMotion} aria-label="Reduzir movimento" onChange={e => set({ reduceMotion: (e.target as HTMLSelectElement).value as typeof s.reduceMotion })}><option value="auto">Seguir o sistema</option><option value="on">Sempre</option><option value="off">Nunca</option></select>)}
          {row('Efeitos pesados', 'Partículas e auras.', <Switch on={s.heavyFx} onChange={v => set({ heavyFx: v })} label="Efeitos pesados" />)}
          {row('Alto contraste', 'Texto secundário mais claro.', <Switch on={s.highContrast} onChange={v => set({ highContrast: v })} label="Alto contraste" />)}
          <Range label="Tamanho do texto" min={0.9} max={1.3} step={0.05} value={s.textScale} onChange={v => set({ textScale: v })} fmt={v => `${Math.round(v * 100)}%`} />
          {row('Selos “demo”', 'Marca dados e telas demonstrativas.', <Switch on={s.demoBadges} onChange={v => set({ demoBadges: v })} label="Selos demo" />)}
        </section>
        <section class="panel panel--glass"><h2 class="panel__title">Áudio</h2>
          {row('Mudo', 'Silencia tudo.', <Switch on={s.muted} onChange={v => set({ muted: v })} label="Mudo" />)}
          {row('Música ambiente', 'Trilha sintetizada no navegador.', <Switch on={s.musicOn} onChange={v => set({ musicOn: v })} label="Música" />)}
          {row('Legendas de sons', 'Mostra descrições dos efeitos.', <Switch on={s.captions} onChange={v => set({ captions: v })} label="Legendas de sons" />)}
          {(['master', 'music', 'sfx', 'ui'] as const).map(k => <Range key={k} label={{ master: 'Geral', music: 'Música', sfx: 'Efeitos', ui: 'Interface' }[k]} value={s.volume[k]} onChange={v => vol(k, v)} fmt={v => `${Math.round(v * 100)}%`} />)}
          <Btn size="sm" variant="secondary" icon="sound" onClick={() => audio.sfx('victory')}>Testar som</Btn>
          <p class="tiny muted">Todos os sons são sintetizados (sem arquivos de terceiros) e provisórios.</p>
        </section>
        <section class="panel panel--glass"><h2 class="panel__title">Dados locais</h2>
          <p class="small muted">Tudo é armazenado apenas no seu navegador. Não existe conta nem servidor nesta fase.</p>
          <Btn variant="danger" size="sm" onClick={() => { if (confirm('Apagar todos os dados locais?')) { [settingsStore, profileStore, libraryStore, decksStore].forEach(x => x.reset()); location.hash = '#/found'; } }}>Apagar dados locais</Btn>
        </section>
      </div>
    </div>
  );
}
