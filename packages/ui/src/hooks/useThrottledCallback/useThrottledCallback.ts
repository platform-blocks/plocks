import { useEffect, useMemo, useRef } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

// `never[]` parameters accept any function type (parameters are contravariant)
// without resorting to `any`; `Parameters<F>` still recovers the real ones.
type AnyFunction = (...args: never[]) => unknown;

export interface UseThrottledCallbackReturn<F extends AnyFunction> {
  /** Call the wrapped function, at most once per `wait` ms. Identity is stable across renders. */
  (...args: Parameters<F>): void;
  /** Drop the pending trailing call and let the next call run immediately. */
  cancel: () => void;
  /** Run the pending trailing call now, with the most recent args. */
  flush: () => void;
}

/**
 * Returns a stable throttled wrapper around `callback`.
 *
 * The first call runs immediately. Calls made during the following `wait` ms
 * are collapsed into one trailing call with the most recent arguments, made
 * when the window ends, so the last call is never lost. Useful for scroll,
 * drag and resize handlers.
 *
 * The returned function exposes `.cancel()` and `.flush()`, mirroring
 * `useDebouncedCallback`. The wrapper identity is stable (until `wait`
 * changes), so it's safe in dependency arrays; it always calls the latest
 * `callback`. A pending call is cancelled on unmount.
 *
 * @example
 * const report = useThrottledCallback((y: number) => track('scroll', y), 250);
 * <ScrollView onScroll={(e) => report(e.nativeEvent.contentOffset.y)} scrollEventThrottle={16} />;
 */
export function useThrottledCallback<F extends AnyFunction>(
  callback: F,
  wait: number,
): UseThrottledCallbackReturn<F> {
  // TS can't see that a generic F accepts Parameters<F>; this view is exact.
  const latest = useLatestCallback(callback as unknown as (...args: Parameters<F>) => unknown);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastArgsRef = useRef<Parameters<F> | null>(null);
  const lastRunRef = useRef<number | null>(null);

  // Cancel any pending invocation when the component unmounts.
  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    },
    [],
  );

  return useMemo(() => {
    const invoke = (args: Parameters<F>) => {
      lastRunRef.current = Date.now();
      lastArgsRef.current = null;
      latest(...args);
    };

    const throttled = ((...args: Parameters<F>) => {
      const sinceLastRun = lastRunRef.current == null ? Infinity : Date.now() - lastRunRef.current;
      if (sinceLastRun >= wait && !timeoutRef.current) {
        invoke(args);
        return;
      }
      lastArgsRef.current = args;
      if (timeoutRef.current) return;
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        if (lastArgsRef.current) invoke(lastArgsRef.current);
      }, Math.max(0, wait - sinceLastRun));
    }) as UseThrottledCallbackReturn<F>;

    throttled.cancel = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      lastArgsRef.current = null;
      lastRunRef.current = null;
    };

    throttled.flush = () => {
      if (!timeoutRef.current) return;
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      if (lastArgsRef.current) invoke(lastArgsRef.current);
    };

    return throttled;
  }, [wait, latest]);
}
