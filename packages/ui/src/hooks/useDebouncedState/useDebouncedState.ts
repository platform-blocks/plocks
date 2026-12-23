import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from 'react';

export interface UseDebouncedStateOptions {
  /** Apply the first call after a quiet period immediately, and debounce the calls that follow it. @default false */
  leading?: boolean;
}

export type UseDebouncedStateReturn<T> = [value: T, setValue: (next: SetStateAction<T>) => void];

/**
 * `useState` whose setter is debounced: the value updates `wait` ms after the
 * last call, with the last value passed. Use it when nothing needs the live
 * value (an uncontrolled input driving a search); when the live value must
 * render too, keep it in `useState` and derive with `useDebouncedValue`.
 *
 * The setter keeps its identity (until `wait` or `leading` change), accepts
 * an updater function, and a pending update is dropped on unmount.
 *
 * @example
 * const [query, setQuery] = useDebouncedState('', 300);
 * <Input defaultValue="" onChangeText={setQuery} />;
 */
export function useDebouncedState<T>(
  initialValue: T | (() => T),
  wait: number,
  options: UseDebouncedStateOptions = {},
): UseDebouncedStateReturn<T> {
  const { leading = false } = options;
  const [value, setValue] = useState<T>(initialValue);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True between a leading update and the end of the quiet period after it.
  const cooldownRef = useRef(false);

  const clear = useCallback(() => {
    if (timeoutRef.current != null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const setDebouncedValue = useCallback(
    (next: SetStateAction<T>) => {
      clear();
      if (leading && !cooldownRef.current) {
        cooldownRef.current = true;
        setValue(next);
        timeoutRef.current = setTimeout(() => {
          timeoutRef.current = null;
          cooldownRef.current = false;
        }, wait);
        return;
      }
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        cooldownRef.current = false;
        setValue(next);
      }, wait);
    },
    [clear, leading, wait],
  );

  return useMemo<UseDebouncedStateReturn<T>>(() => [value, setDebouncedValue], [value, setDebouncedValue]);
}
