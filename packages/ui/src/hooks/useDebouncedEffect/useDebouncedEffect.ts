import { useEffect, type DependencyList, type EffectCallback } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

/**
 * Like `useEffect`, but `effect` runs only once `deps` have stayed the same
 * for `wait` ms: after mount, and after each burst of changes settles.
 *
 * `effect` may return a cleanup function. It runs as soon as `deps` change
 * again (the result it belongs to is stale by then) and on unmount. A pending
 * run is cancelled on unmount.
 *
 * @example
 * useDebouncedEffect(() => {
 *   const controller = new AbortController();
 *   search(query, controller.signal);
 *   return () => controller.abort();
 * }, [query], 300);
 */
export function useDebouncedEffect(effect: EffectCallback, deps: DependencyList, wait: number): void {
  const latest = useLatestCallback(effect);

  useEffect(() => {
    let cleanup: ReturnType<EffectCallback>;
    const id = setTimeout(() => {
      cleanup = latest();
    }, wait);
    return () => {
      clearTimeout(id);
      if (typeof cleanup === 'function') cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller's dependency list
  }, [...deps, wait, latest]);
}
