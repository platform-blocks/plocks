import { useCallback, useMemo, useState } from 'react';

/** A partial state, or a function that derives one from the current state. */
export type UseSetStatePatch<T extends object> = Partial<T> | ((current: T) => Partial<T>);

export type UseSetStateReturn<T extends object> = readonly [
  T,
  (patch: UseSetStatePatch<T>) => void,
];

/**
 * Object state whose setter shallow-merges, like a class component's
 * `setState`: pass only the keys that change. Nested objects are replaced,
 * not merged. The setter is stable for the component's lifetime.
 *
 * @example
 * const [form, setForm] = useSetState({ name: '', email: '' });
 * setForm({ name: 'Ada' });                        // email is kept
 * setForm((current) => ({ email: `${current.name}@example.com` }));
 */
export function useSetState<T extends object>(initialState: T | (() => T)): UseSetStateReturn<T> {
  const [state, setFullState] = useState<T>(initialState);

  const setState = useCallback((patch: UseSetStatePatch<T>) => {
    setFullState((current) => ({
      ...current,
      ...(typeof patch === 'function' ? patch(current) : patch),
    }));
  }, []);

  return useMemo(() => [state, setState] as const, [state, setState]);
}
