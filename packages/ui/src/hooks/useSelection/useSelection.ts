import { useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface UseSelectionOptions<T> {
  /** Every item that can be selected. `isAllSelected` / `isSomeSelected` are measured against it. */
  data: T[];
  /** Items selected on mount. @default [] */
  defaultSelection?: T[];
  /**
   * Clear the selection whenever `data` becomes a different array. Pass a
   * memoized `data` when this is on, or every render clears it.
   * @default false
   */
  resetSelectionOnDataChange?: boolean;
}

export interface UseSelectionHandlers<T> {
  /** Adds an item to the selection (no-op when already selected). */
  select: (item: T) => void;
  /** Removes an item from the selection. */
  deselect: (item: T) => void;
  /** Selects the item when it is not selected, deselects it otherwise. */
  toggle: (item: T) => void;
  /** `true` when `data` is not empty and every item in it is selected. */
  isAllSelected: () => boolean;
  /** `true` when at least one item in `data` is selected. */
  isSomeSelected: () => boolean;
  /** Replaces the selection (a value or an updater). */
  setSelection: Dispatch<SetStateAction<T[]>>;
  /** Clears the selection. */
  resetSelection: () => void;
}

export type UseSelectionReturn<T> = readonly [T[], UseSelectionHandlers<T>];

/**
 * Tracks which items of a list are selected, in selection order. Items are
 * compared by identity (`===`), so select primitives (ids) or the same object
 * references that are in `data`.
 *
 * `select`, `deselect`, `toggle`, `setSelection` and `resetSelection` are
 * stable; the handlers object itself changes with the selection, because
 * `isAllSelected` and `isSomeSelected` read it.
 *
 * @example
 * const ids = useMemo(() => rows.map((row) => row.id), [rows]);
 * const [selection, { toggle, isAllSelected, setSelection, resetSelection }] =
 *   useSelection({ data: ids });
 */
export function useSelection<T>({
  data,
  defaultSelection = [],
  resetSelectionOnDataChange = false,
}: UseSelectionOptions<T>): UseSelectionReturn<T> {
  const [selection, setSelection] = useState<T[]>(defaultSelection);
  const dataRef = useRef(data);

  // An effect (not a render-phase reset) so an un-memoized `data` cannot loop.
  useEffect(() => {
    if (dataRef.current === data) return;
    dataRef.current = data;
    if (resetSelectionOnDataChange) {
      setSelection((current) => (current.length ? [] : current));
    }
  }, [data, resetSelectionOnDataChange]);

  const actions = useMemo(
    () => ({
      select: (item: T) =>
        setSelection((current) => (current.includes(item) ? current : [...current, item])),
      deselect: (item: T) =>
        setSelection((current) =>
          current.includes(item) ? current.filter((selected) => selected !== item) : current,
        ),
      toggle: (item: T) =>
        setSelection((current) =>
          current.includes(item)
            ? current.filter((selected) => selected !== item)
            : [...current, item],
        ),
      setSelection,
      resetSelection: () => setSelection((current) => (current.length ? [] : current)),
    }),
    [],
  );

  const handlers = useMemo<UseSelectionHandlers<T>>(
    () => ({
      ...actions,
      isAllSelected: () =>
        data.length > 0 && data.every((item) => selection.includes(item)),
      isSomeSelected: () => data.some((item) => selection.includes(item)),
    }),
    [actions, data, selection],
  );

  return useMemo(() => [selection, handlers] as const, [selection, handlers]);
}
