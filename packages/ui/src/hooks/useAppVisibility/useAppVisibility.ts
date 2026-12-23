import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { hasDOM, isWeb } from '../../core/platform/flags';

export type AppVisibility = 'visible' | 'hidden';

function subscribe(onChange: () => void): () => void {
  if (isWeb) {
    if (!hasDOM) return () => {};
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function getSnapshot(): AppVisibility {
  if (isWeb) return hasDOM && document.visibilityState === 'hidden' ? 'hidden' : 'visible';
  const state = AppState.currentState;
  // Not reported yet (very early in startup) counts as visible.
  return state == null || state === 'active' ? 'visible' : 'hidden';
}

const getServerSnapshot = (): AppVisibility => 'visible';

/**
 * Whether the user can currently see the app: `'visible'` or `'hidden'`.
 *
 * - **Web:** `document.visibilityState`, updated on `visibilitychange` (tab
 *   switched, window minimized, screen locked).
 * - **iOS / Android:** React Native's `AppState`: `'active'` is `'visible'`;
 *   `'background'` and iOS's transient `'inactive'` (app switcher, an
 *   incoming call, Control Center) are `'hidden'`.
 *
 * Server renders return `'visible'`. Use it to pause polling, timers or media
 * while nobody is looking.
 *
 * @example
 * const visibility = useAppVisibility();
 * useEffect(() => {
 *   if (visibility === 'hidden') return;
 *   const id = setInterval(refresh, 5000);
 *   return () => clearInterval(id);
 * }, [visibility]);
 */
export function useAppVisibility(): AppVisibility {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
