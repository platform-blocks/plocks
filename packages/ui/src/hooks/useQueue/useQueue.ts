import { useCallback, useMemo, useState } from 'react';

export interface UseQueueOptions<T> {
  /** Items the queue starts with; the first `limit` are active. @default [] */
  initialValues?: T[];
  /** How many items are active (in `state`) at once; the rest wait in `queue`. */
  limit: number;
}

export interface UseQueueReturn<T> {
  /** The active items: the first `limit` of everything added. */
  state: T[];
  /** The items waiting for a slot, in the order they were added. */
  queue: T[];
  /** Adds items; they become active when there is room, otherwise they wait. */
  add: (...items: T[]) => void;
  /**
   * Rewrites all items (active then waiting) and re-splits the result at
   * `limit`. Return a filtered list to remove items; waiting ones move up.
   */
  update: (fn: (items: T[]) => T[]) => void;
  /** Drops every waiting item, keeping the active ones. */
  cleanQueue: () => void;
}

/**
 * Splits a growing list into `limit` active items and a waiting queue, for
 * things like showing at most three notifications at a time. `add`, `update`
 * and `cleanQueue` keep their identity while `limit` is unchanged.
 *
 * @example
 * const { state, queue, add, update } = useQueue<string>({ limit: 2 });
 * add('a', 'b', 'c');                                  // state ['a','b'], queue ['c']
 * update((items) => items.filter((item) => item !== 'a')); // state ['b','c'], queue []
 */
export function useQueue<T>({ initialValues = [], limit }: UseQueueOptions<T>): UseQueueReturn<T> {
  const [items, setItems] = useState<T[]>(initialValues);

  const add = useCallback((...added: T[]) => setItems((current) => [...current, ...added]), []);
  const update = useCallback((fn: (items: T[]) => T[]) => setItems((current) => fn(current)), []);
  const cleanQueue = useCallback(
    () => setItems((current) => (current.length > limit ? current.slice(0, limit) : current)),
    [limit],
  );

  return useMemo(
    () => ({
      state: items.slice(0, limit),
      queue: items.slice(limit),
      add,
      update,
      cleanQueue,
    }),
    [items, limit, add, update, cleanQueue],
  );
}
