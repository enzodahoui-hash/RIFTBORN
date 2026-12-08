import { useEffect, useState } from 'preact/hooks';

const PREFIX = 'conclave.v0.';
export interface Store<T> { get(): T; set(next: Partial<T> | ((s: T) => T)): void; subscribe(fn: () => void): () => void; reset(): void }

/** Tiny persisted store (localStorage adapter; swap for server persistence later). */
export function createStore<T extends object>(key: string, initial: T): Store<T> {
  let state: T = initial;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PREFIX + key) : null;
    if (raw) state = { ...initial, ...JSON.parse(raw) };
  } catch { /* corrupted or blocked storage: fall back to defaults */ }
  const subs = new Set<() => void>();
  const persist = () => { try { localStorage.setItem(PREFIX + key, JSON.stringify(state)); } catch { /* ignore */ } };
  return {
    get: () => state,
    set(next) {
      state = typeof next === 'function' ? (next as (s: T) => T)(state) : { ...state, ...next };
      persist(); subs.forEach(f => f());
    },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    reset() { state = initial; persist(); subs.forEach(f => f()); },
  };
}

export function useStore<T extends object>(store: Store<T>): T {
  const [, force] = useState(0);
  useEffect(() => store.subscribe(() => force(n => n + 1)), [store]);
  return store.get();
}
