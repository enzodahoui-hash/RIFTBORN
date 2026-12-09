/**
 * Client ↔ local authoritative server (ADR 0010). The client only sends INTENTS (named commands with an
 * idempotency key, match actions, deck lists); balances, draws, results and XP always come back from the server.
 *
 * Session token: kept in localStorage for the Alpha (risk R5 accepted in docs/reviews/security-review-v5.md —
 * an XSS could read it; a production build should move to an HttpOnly SameSite cookie).
 */
import { createStore } from '@/state/store';

export interface Account { id: string; username: string; displayName: string; role: string }
export interface Session { token: string | null; account: Account | null }
export const sessionStore = createStore<Session>('session', { token: null, account: null });

export class ApiError extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}

/** Only same-origin `/api` (Vite proxy in dev, or the same host in `npm run alpha`). */
export async function api<T = unknown>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const token = sessionStore.get().token;
  let res: Response;
  try {
    res = await fetch(path, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'OFFLINE', 'Servidor indisponível. Rode "npm run server" (ou "npm run alpha").');
  }
  let data: Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (res.status === 401) {
    // expired/invalid session: drop it so the app shows the login screen
    if (token) sessionStore.set({ token: null, account: null });
    throw new ApiError(401, String(data.code ?? 'UNAUTHORIZED'), String(data.message ?? 'Sessão expirada. Entre novamente.'));
  }
  // /api/cmd answers 409 with {ok:false, code, message, state}: the caller handles it as a domain outcome
  if (!res.ok && !(path === '/api/cmd' && 'ok' in data)) throw new ApiError(res.status, String(data.code ?? 'HTTP_' + res.status), String(data.message ?? data.code ?? 'Falha na requisição.'));
  return data as T;
}

interface AuthAnswer { token: string; account: Account; expiresAt: number; starter?: unknown[] }
export async function register(username: string, password: string, displayName: string) {
  const r = await api<AuthAnswer>('POST', '/api/auth/register', { username, password, displayName });
  sessionStore.set({ token: r.token, account: r.account });
  return r;
}
export async function login(username: string, password: string) {
  const r = await api<AuthAnswer>('POST', '/api/auth/login', { username, password });
  sessionStore.set({ token: r.token, account: r.account });
  return r;
}
export async function logout() {
  try { await api('POST', '/api/auth/logout'); } catch { /* already invalid */ }
  sessionStore.set({ token: null, account: null });
}
export const isLoggedIn = () => !!sessionStore.get().token;
