import { useEffect, useRef, type DependencyList, type EffectCallback } from 'react';

/**
 * `useEffect` that skips the first render: `effect` runs only when `deps`
 * change after mount. It may return a cleanup function, as with `useEffect`.
 *
 * Safe under React Strict Mode, whose extra mount / unmount / mount cycle in
 * development does not count as an update.
 *
 * @example
 * useDidUpdate(() => {
 *   toast.show({ message: `Sorted by ${sortKey}` });
 * }, [sortKey]);
 */
export function useDidUpdate(effect: EffectCallback, deps?: DependencyList): void {
  const mountedRef = useRef(false);

  // Declared first so its cleanup resets the flag before a Strict Mode re-run
  // of the effect below, which then counts as the mount again.
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  useEffect(() => {
    if (mountedRef.current) return effect();
    mountedRef.current = true;
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller's dependency list
  }, deps);
}
