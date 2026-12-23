import { useMemo, useState } from 'react';

export interface UseStateHistoryHandlers<T> {
  /** Sets a new value. Any values ahead of the current position are dropped. */
  set: (value: T) => void;
  /** Steps back in history, stopping at the first entry. @default steps = 1 */
  back: (steps?: number) => void;
  /** Steps forward in history, stopping at the latest entry. @default steps = 1 */
  forward: (steps?: number) => void;
  /** Clears the history back to the initial value. */
  reset: () => void;
}

export interface UseStateHistoryValue<T> {
  /** Every value set so far, oldest first. */
  history: T[];
  /** Index in `history` of the value currently returned. */
  current: number;
}

export type UseStateHistoryReturn<T> = readonly [
  T,
  UseStateHistoryHandlers<T>,
  UseStateHistoryValue<T>,
];

/**
 * State that remembers every value it has held, with `back` and `forward` to
 * move through them (undo / redo). The handlers object keeps its identity
 * until the initial value changes.
 *
 * @example
 * const [value, { set, back, forward }, { history, current }] = useStateHistory('');
 * const canUndo = current > 0;
 * const canRedo = current < history.length - 1;
 */
export function useStateHistory<T>(initialValue: T): UseStateHistoryReturn<T> {
  const [state, setState] = useState<UseStateHistoryValue<T>>({
    history: [initialValue],
    current: 0,
  });

  const handlers = useMemo<UseStateHistoryHandlers<T>>(
    () => ({
      set: (value) =>
        setState((previous) => {
          const history = [...previous.history.slice(0, previous.current + 1), value];
          return { history, current: history.length - 1 };
        }),
      back: (steps = 1) =>
        setState((previous) => {
          const current = Math.max(0, previous.current - steps);
          return current === previous.current ? previous : { ...previous, current };
        }),
      forward: (steps = 1) =>
        setState((previous) => {
          const current = Math.min(previous.history.length - 1, previous.current + steps);
          return current === previous.current ? previous : { ...previous, current };
        }),
      reset: () => setState({ history: [initialValue], current: 0 }),
    }),
    [initialValue],
  );

  const value = state.history[state.current];
  return useMemo(() => [value, handlers, state] as const, [value, handlers, state]);
}
