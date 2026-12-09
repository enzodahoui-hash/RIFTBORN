import { useEffect, useState } from 'preact/hooks';
import { Btn } from '@/ui/common';
import { BRAND } from '@/config/brand';
import { login, register, ApiError } from '@/net/api';

/**
 * Login / account creation on the LOCAL authoritative server (no production, no real payments).
 * Passwords go only to /api/auth/* on the same origin and are stored as scrypt hashes on the server.
 */
export default function Login({ onDone }: { onDone: (isNew: boolean) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUser] = useState('');
  const [password, setPass] = useState('');
  const [displayName, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Is a game server reachable at this address? (The static web publication has the client only.)
  const [server, setServer] = useState<'checking' | 'up' | 'down'>('checking');
  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((j) => setServer(j && j.ok ? 'up' : 'down')).catch(() => setServer('down'));
  }, []);
  async function submit(e: Event) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      if (mode === 'login') { await login(username.trim(), password); onDone(false); }
      else { await register(username.trim(), password, displayName.trim() || username.trim()); onDone(true); }
    } catch (x) { setErr(x instanceof ApiError ? x.message : 'Falha inesperada.'); }
    finally { setBusy(false); }
  }
  return (
    <div class="screen login-screen" style="display:grid;place-items:center;min-height:100vh;padding:24px">
      <form class="panel panel--glass stack" style="width:min(420px,100%)" onSubmit={submit} aria-label={mode === 'login' ? 'Entrar' : 'Criar conta'}>
        <span class="eyebrow">{BRAND.name} · Alpha local</span>
        <h1 class="display" style="margin:0">{mode === 'login' ? 'Entrar' : 'Criar conta'}</h1>
        <p class="small muted">Servidor local de teste (não é produção). Sem pagamentos reais. Os dados ficam no banco SQLite deste computador.</p>
        <div class="seg" role="group" aria-label="Modo">
          <button type="button" aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Já tenho conta</button>
          <button type="button" aria-pressed={mode === 'register'} onClick={() => setMode('register')}>Nova conta</button>
        </div>
        <label class="field"><span class="label">Usuário</span><input class="input" name="username" autoComplete="username" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_.\-]{3,24}" value={username} onInput={(e) => setUser((e.target as HTMLInputElement).value)} /></label>
        {mode === 'register' && <label class="field"><span class="label">Nome da organização</span><input class="input" name="displayName" maxLength={32} value={displayName} onInput={(e) => setName((e.target as HTMLInputElement).value)} placeholder="Ex.: Casa Cinza" /></label>}
        <label class="field"><span class="label">Senha</span><input class="input" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} maxLength={128} value={password} onInput={(e) => setPass((e.target as HTMLInputElement).value)} /></label>
        {mode === 'register' && <p class="tiny muted">Mínimo de 8 caracteres. Conta nova recebe o pacote inicial: 10 personagens, 600 créditos e 1 relicário comum; o relicário do tutorial vem ao terminar a primeira partida.</p>}
        {server === 'down' && <div class="validity warn" role="alert" data-testid="no-server">
          <span><b>Servidor do jogo indisponível neste endereço.</b> Esta publicação web contém só o aplicativo (instalável); o servidor autoritativo ainda roda apenas localmente. Para jogar: <code>npm run alpha</code> no computador (veja COMO_RODAR.md).</span></div>}
        {err && <p class="validity warn" role="alert">{err}</p>}
        <Btn class="btn--cta" size="lg" type="submit" disabled={busy || server === 'down'}>{busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta e começar'}</Btn>
      </form>
    </div>
  );
}
