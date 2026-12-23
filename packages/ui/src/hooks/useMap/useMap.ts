import { useReducer, useState } from 'react';

function createObservedMap<K, V>(
  entries: Iterable<readonly [K, V]> | null | undefined,
  notify: () => void,
): Map<K, V> {
  const map = new Map<K, V>(entries ?? undefined);

  map.set = (key: K, value: V) => {
    const unchanged = map.has(key) && Object.is(map.get(key), value);
    Map.prototype.set.call(map, key, value);
    if (!unchanged) notify();
    return map;
  };

  map.delete = (key: K) => {
    const removed = Map.prototype.delete.call(map, key);
    if (removed) notify();
    return removed;
  };

  map.clear = () => {
    if (map.size === 0) return;
    Map.prototype.clear.call(map);
    notify();
  };

  return map;
}

/**
 * A real `Map` whose `set`, `delete` and `clear` re-render the component.
 * Calls that change nothing (setting a key to the value it already holds,
 * deleting a missing key, clearing an empty map) do not re-render.
 *
 * **Reference identity:** the hook returns the *same* `Map` object on every
 * render and mutates it in place, so `Object.is(previous, next)` is always
 * true. Do not put the map itself in a dependency array, pass it to a
 * `React.memo` child or compare it to detect changes; depend on `map.size`,
 * on a derived value (`[...map]`, `map.get(key)`) or copy it (`new Map(map)`)
 * instead. `initialEntries` is read once, on mount.
 *
 * @example
 * const quantities = useMap<string, number>([['apple', 1]]);
 * quantities.set('pear', 2);  // re-renders
 * quantities.get('pear');     // 2
 */
export function useMap<K, V>(initialEntries?: Iterable<readonly [K, V]> | null): Map<K, V> {
  const [, notify] = useReducer((version: number) => version + 1, 0);
  const [map] = useState(() => createObservedMap(initialEntries, notify));
  return map;
}
