import { useState } from 'react';

interface PreviousState<T> {
  current: T;
  previous: T | undefined;
}

/**
 * Returns the value `value` had before its latest change, or `undefined` until
 * it changes for the first time. Values are compared with `Object.is`.
 *
 * The previous value is tracked in state (not a ref written during render), so
 * it is safe under concurrent rendering, and it keeps pointing at the last
 * *different* value when the component re-renders for unrelated reasons.
 *
 * @example
 * const [count, setCount] = useState(0);
 * const previousCount = usePrevious(count); // undefined, then 0, 1, ...
 */
export function usePrevious<T>(value: T): T | undefined {
  const [state, setState] = useState<PreviousState<T>>({ current: value, previous: undefined });

  if (!Object.is(state.current, value)) {
    // Derived state: React re-renders immediately with the updated pair.
    setState({ current: value, previous: state.current });
    return state.current;
  }

  return state.previous;
}
