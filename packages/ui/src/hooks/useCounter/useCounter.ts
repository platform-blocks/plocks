import { useMemo, useState } from 'react';

export interface UseCounterOptions {
  /** Lowest value the counter can reach. @default -Infinity */
  min?: number;
  /** Highest value the counter can reach. @default Infinity */
  max?: number;
  /** Amount `increment` and `decrement` move by. @default 1 */
  step?: number;
}

export interface UseCounterHandlers {
  /** Adds `step`, stopping at `max`. */
  increment: () => void;
  /** Subtracts `step`, stopping at `min`. */
  decrement: () => void;
  /** Sets the count, clamped to `min`/`max`. */
  set: (value: number) => void;
  /** Returns to the initial value (clamped). */
  reset: () => void;
}

export type UseCounterReturn = readonly [number, UseCounterHandlers];

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * A number with `increment`, `decrement`, `set` and `reset` handlers, kept
 * between `min` and `max`. The handlers object keeps its identity until an
 * option (or the initial value) changes.
 *
 * @example
 * const [count, { increment, decrement, reset }] = useCounter(1, { min: 1, max: 10 });
 */
export function useCounter(initialValue = 0, options: UseCounterOptions = {}): UseCounterReturn {
  const { min = -Infinity, max = Infinity, step = 1 } = options;
  const [count, setCount] = useState(() => clamp(initialValue, min, max));

  const handlers = useMemo<UseCounterHandlers>(
    () => ({
      increment: () => setCount((current) => clamp(current + step, min, max)),
      decrement: () => setCount((current) => clamp(current - step, min, max)),
      set: (value) => setCount(clamp(value, min, max)),
      reset: () => setCount(clamp(initialValue, min, max)),
    }),
    [initialValue, min, max, step],
  );

  return useMemo(() => [count, handlers] as const, [count, handlers]);
}
