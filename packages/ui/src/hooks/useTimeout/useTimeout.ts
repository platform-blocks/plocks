import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

export interface UseTimeoutOptions {
  /** Start the timeout when the component mounts. Read on mount only. @default false */
  autoInvoke?: boolean;
}

export interface UseTimeoutReturn<Args extends unknown[] = []> {
  /** Schedule the call, replacing a pending one. Arguments are passed to the function. */
  start: (...args: Args) => void;
  /** Cancel the pending call, if any. */
  clear: () => void;
}

/**
 * Calls `fn` once, `delay` ms after `start()`. Calling `start()` again
 * restarts the wait; `clear()` cancels it. The latest `fn` is always the one
 * called, the pending call is cancelled on unmount, and `start` / `clear`
 * keep their identity.
 *
 * @example
 * const [visible, setVisible] = useState(false);
 * const { start, clear } = useTimeout(() => setVisible(false), 2000);
 * <Button onPress={() => { setVisible(true); start(); }}>Show for 2s</Button>;
 */
export function useTimeout<Args extends unknown[] = []>(
  fn: (...args: Args) => void,
  delay: number,
  options: UseTimeoutOptions = {},
): UseTimeoutReturn<Args> {
  const { autoInvoke = false } = options;
  const latest = useLatestCallback(fn);
  const idRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const delayRef = useRef(delay);
  const autoInvokeRef = useRef(autoInvoke);

  useEffect(() => {
    delayRef.current = delay;
  }, [delay]);

  const clear = useCallback(() => {
    if (idRef.current != null) {
      clearTimeout(idRef.current);
      idRef.current = null;
    }
  }, []);

  const start = useCallback(
    (...args: Args) => {
      clear();
      idRef.current = setTimeout(() => {
        idRef.current = null;
        latest(...args);
      }, delayRef.current);
    },
    [clear, latest],
  );

  useEffect(() => {
    // Only reachable with no arguments, which is what an auto-invoked call gets.
    if (autoInvokeRef.current) (start as unknown as () => void)();
    return clear;
  }, [start, clear]);

  return useMemo(() => ({ start, clear }), [start, clear]);
}
