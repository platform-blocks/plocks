import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface UseListStateHandlers<T> {
  /** Replaces the whole list (a value or an updater), like a `useState` setter. */
  setState: Dispatch<SetStateAction<T[]>>;
  /** Adds items to the end. */
  append: (...items: T[]) => void;
  /** Adds items to the start. */
  prepend: (...items: T[]) => void;
  /** Inserts items so the first one lands at `index`. */
  insert: (index: number, ...items: T[]) => void;
  /** Removes the last item. */
  pop: () => void;
  /** Removes the first item. */
  shift: () => void;
  /** Maps every item through `fn`. */
  apply: (fn: (item: T, index: number) => T) => void;
  /** Maps only the items `condition` accepts through `fn`. */
  applyWhere: (
    condition: (item: T, index: number) => boolean,
    fn: (item: T, index: number) => T,
  ) => void;
  /** Removes the items at the given indices. */
  remove: (...indices: number[]) => void;
  /** Moves the item at `from` to `to`, shifting the items in between. */
  reorder: (positions: { from: number; to: number }) => void;
  /** Exchanges the items at `from` and `to`. */
  swap: (positions: { from: number; to: number }) => void;
  /** Replaces the item at `index`. */
  setItem: (index: number, item: T) => void;
  /** Sets one property of the item at `index` (the item is copied, not mutated). */
  setItemProp: <K extends keyof T>(index: number, prop: K, value: T[K]) => void;
  /** Keeps only the items `fn` accepts. */
  filter: (fn: (item: T, index: number) => boolean) => void;
}

export type UseListStateReturn<T> = readonly [T[], UseListStateHandlers<T>];

/**
 * Array state with handlers for the usual list edits. Every handler produces
 * a new array (the previous one is never mutated) and the handlers object is
 * stable for the component's lifetime.
 *
 * @example
 * const [todos, handlers] = useListState([{ title: 'Write docs', done: false }]);
 * handlers.append({ title: 'Ship', done: false });
 * handlers.setItemProp(0, 'done', true);
 * handlers.reorder({ from: 1, to: 0 });
 */
export function useListState<T>(initialValue: T[] | (() => T[]) = []): UseListStateReturn<T> {
  const [state, setState] = useState<T[]>(initialValue);

  const handlers = useMemo<UseListStateHandlers<T>>(
    () => ({
      setState,
      append: (...items) => setState((current) => [...current, ...items]),
      prepend: (...items) => setState((current) => [...items, ...current]),
      insert: (index, ...items) =>
        setState((current) => [...current.slice(0, index), ...items, ...current.slice(index)]),
      pop: () => setState((current) => current.slice(0, -1)),
      shift: () => setState((current) => current.slice(1)),
      apply: (fn) => setState((current) => current.map((item, index) => fn(item, index))),
      applyWhere: (condition, fn) =>
        setState((current) =>
          current.map((item, index) => (condition(item, index) ? fn(item, index) : item)),
        ),
      remove: (...indices) =>
        setState((current) => current.filter((_, index) => !indices.includes(index))),
      reorder: ({ from, to }) =>
        setState((current) => {
          if (from < 0 || from >= current.length) return current;
          const next = [...current];
          const [item] = next.splice(from, 1);
          next.splice(to, 0, item);
          return next;
        }),
      swap: ({ from, to }) =>
        setState((current) => {
          if (from < 0 || to < 0 || from >= current.length || to >= current.length) return current;
          const next = [...current];
          next[from] = current[to];
          next[to] = current[from];
          return next;
        }),
      setItem: (index, item) =>
        setState((current) => {
          const next = [...current];
          next[index] = item;
          return next;
        }),
      setItemProp: (index, prop, value) =>
        setState((current) => {
          const next = [...current];
          next[index] = { ...next[index], [prop]: value };
          return next;
        }),
      filter: (fn) => setState((current) => current.filter((item, index) => fn(item, index))),
    }),
    [],
  );

  return useMemo(() => [state, handlers] as const, [state, handlers]);
}
