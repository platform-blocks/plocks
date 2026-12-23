import { useEffect, useRef, type DependencyList, type EffectCallback } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

/**
 * Like `useEffect`, but `effect` runs at most once every `wait` ms. The first
 * change runs immediately; changes inside the window are collapsed into one
 * run at the end of it, so the last `deps` are never dropped.
 *
 * `effect` may return a cleanup function. It runs as soon as `deps` change
 * again and on unmount. A pending run is cancelled on unmount.
 *
 * @example
 * useThrottledEffect(() => {
 *   saveScrollPosition(offset);
 * }, [offset], 500);
 */
export function useThrottledEffect(effect: EffectCallback, deps: DependencyList, wait: number): void {
  const latest = useLatestCallback(effect);
  const lastRunRef = useRef<number | null>(null);

  useEffect(() => {
    let cleanup: ReturnType<EffectCallback>;
    let id: ReturnType<typeof setTimeout> | null = null;
    const run = () => {
      id = null;
      lastRunRef.current = Date.now();
      cleanup = latest();
    };

    const sinceLastRun = lastRunRef.current == null ? Infinity : Date.now() - lastRunRef.current;
    if (sinceLastRun >= wait) run();
    else id = setTimeout(run, wait - sinceLastRun);

    return () => {
      if (id != null) clearTimeout(id);
      if (typeof cleanup === 'function') cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller's dependency list
  }, [...deps, wait, latest]);
}
