import { useEffect, useState } from 'preact/hooks';
import { econ, subscribe } from './host';
import type { EconState } from '@/economy/types.ts';

/** Re-render on any economy change. */
export function useEcon(): EconState {
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((n) => n + 1)), []);
  return econ();
}
