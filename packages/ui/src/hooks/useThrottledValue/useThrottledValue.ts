import { useEffect, useRef, useState } from 'react';

import { useThrottledCallback } from '../useThrottledCallback/useThrottledCallback';

/**
 * Returns a copy of `value` that updates at most once every `wait` ms. The
 * first change is applied immediately; changes inside the window are
 * collapsed into one update with the latest value when the window ends.
 *
 * Use it to keep an expensive subtree from re-rendering on every scroll,
 * drag or slider frame. For "wait until it stops changing" use
 * `useDebouncedValue`.
 *
 * @example
 * const [offset, setOffset] = useState(0);
 * const throttledOffset = useThrottledValue(offset, 200);
 */
export function useThrottledValue<T>(value: T, wait: number): T {
  const [throttledValue, setThrottledValue] = useState<T>(value);
  // Wrapped so a function value is stored, not called as a state updater.
  const update = useThrottledCallback((next: T) => setThrottledValue(() => next), wait);
  const seenRef = useRef(value);

  useEffect(() => {
    if (Object.is(seenRef.current, value)) return;
    seenRef.current = value;
    update(value);
  }, [value, update]);

  return throttledValue;
}
