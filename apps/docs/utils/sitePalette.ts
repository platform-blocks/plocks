import { useSyncExternalStore } from 'react';

/** The home page's palette choice. `null` is the site's own theme. */
export interface SitePalette {
  /** Primary color, `#RRGGBB`. */
  brand: string;
  /** How far the neutrals are tinted toward it, 0–0.3. */
  neutralTint: number;
}

// Held in memory only: a reload brings the site's own colors back, and nothing
// about the reader's choice is written anywhere.
let current: SitePalette | null = null;
const listeners = new Set<() => void>();

export function getSitePalette(): SitePalette | null {
  return current;
}

export function setSitePalette(next: SitePalette | null): void {
  if (next === current || (next && current && next.brand === current.brand && next.neutralTint === current.neutralTint)) return;
  current = next;
  listeners.forEach(listener => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const serverSnapshot = () => null;

/** The current palette. Always `null` while prerendering and hydrating. */
export function useSitePalette(): SitePalette | null {
  return useSyncExternalStore(subscribe, getSitePalette, serverSnapshot);
}
