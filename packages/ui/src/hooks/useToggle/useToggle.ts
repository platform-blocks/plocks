import { useCallback, useMemo, useState } from 'react';

/**
 * Moves to the next option, or to `next` when it is one of the options (pass
 * a value or an updater that receives the current value). Anything that is
 * not an option advances to the next one, so a press event that reaches it
 * by accident still toggles.
 */
export type UseToggleAction<T> = (next?: T | ((current: T) => T)) => void;

export type UseToggleReturn<T> = readonly [T, UseToggleAction<T>];

const BOOLEAN_OPTIONS = [false, true] as const;

/**
 * Cycles through a list of options. With no arguments it is a boolean toggle
 * starting at `false`. The first option is the initial value; each `toggle()`
 * moves to the next and wraps around after the last.
 *
 * The options are read once, on mount. `toggle` is stable for the
 * component's lifetime.
 *
 * @example
 * const [scheme, toggleScheme] = useToggle(['light', 'dark'] as const);
 * toggleScheme();        // 'dark'
 * toggleScheme('light'); // jump to a specific option
 */
export function useToggle<T = boolean>(
  options: readonly T[] = BOOLEAN_OPTIONS as unknown as readonly T[],
): UseToggleReturn<T> {
  const [items] = useState(() => [...options]);
  const [index, setIndex] = useState(0);

  const toggle = useCallback<UseToggleAction<T>>(
    (next) => {
      setIndex((current) => {
        const value =
          typeof next === 'function' ? (next as (current: T) => T)(items[current]) : next;
        const target = items.indexOf(value as T);
        return target === -1 ? (current + 1) % items.length : target;
      });
    },
    [items],
  );

  const value = items[index];
  return useMemo(() => [value, toggle] as const, [value, toggle]);
}
