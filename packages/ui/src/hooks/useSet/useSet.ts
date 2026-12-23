import { useReducer, useState } from 'react';

function createObservedSet<T>(values: Iterable<T> | null | undefined, notify: () => void): Set<T> {
  const set = new Set<T>(values ?? undefined);

  set.add = (value: T) => {
    const had = set.has(value);
    Set.prototype.add.call(set, value);
    if (!had) notify();
    return set;
  };

  set.delete = (value: T) => {
    const removed = Set.prototype.delete.call(set, value);
    if (removed) notify();
    return removed;
  };

  set.clear = () => {
    if (set.size === 0) return;
    Set.prototype.clear.call(set);
    notify();
  };

  return set;
}

/**
 * A real `Set` whose `add`, `delete` and `clear` re-render the component.
 * Calls that change nothing (adding a value already present, deleting a
 * missing one, clearing an empty set) do not re-render.
 *
 * **Reference identity:** the hook returns the *same* `Set` object on every
 * render and mutates it in place, so `Object.is(previous, next)` is always
 * true. Do not put the set itself in a dependency array, pass it to a
 * `React.memo` child or compare it to detect changes; depend on `set.size`,
 * on a derived value (`[...set]`, `set.has(id)`) or copy it (`new Set(set)`)
 * instead. `initialValues` is read once, on mount.
 *
 * @example
 * const selected = useSet<string>(['a']);
 * selected.add('b');     // re-renders
 * selected.has('b');     // true
 * useEffect(() => { ... }, [selected.size]); // not [selected]
 */
export function useSet<T>(initialValues?: Iterable<T> | null): Set<T> {
  const [, notify] = useReducer((version: number) => version + 1, 0);
  const [set] = useState(() => createObservedSet(initialValues, notify));
  return set;
}
