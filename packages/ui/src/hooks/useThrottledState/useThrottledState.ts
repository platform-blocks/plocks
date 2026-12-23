import { useMemo, useState, type SetStateAction } from 'react';

import { useThrottledCallback, type UseThrottledCallbackReturn } from '../useThrottledCallback/useThrottledCallback';

export type UseThrottledStateReturn<T> = [
  value: T,
  setValue: UseThrottledCallbackReturn<(next: SetStateAction<T>) => void>,
];

/**
 * `useState` whose setter is throttled: the first call applies immediately,
 * and calls during the following `wait` ms are collapsed into one update with
 * the last value when the window ends.
 *
 * The setter keeps its identity (until `wait` changes), accepts an updater
 * function, and exposes `.cancel()` and `.flush()` like `useThrottledCallback`.
 *
 * @example
 * const [position, setPosition] = useThrottledState({ x: 0, y: 0 }, 100);
 * <View onPointerMove={(e) => setPosition({ x: e.nativeEvent.x, y: e.nativeEvent.y })} />;
 */
export function useThrottledState<T>(initialValue: T | (() => T), wait: number): UseThrottledStateReturn<T> {
  const [value, setValue] = useState<T>(initialValue);
  const setThrottledValue = useThrottledCallback((next: SetStateAction<T>) => setValue(next), wait);

  return useMemo<UseThrottledStateReturn<T>>(() => [value, setThrottledValue], [value, setThrottledValue]);
}
