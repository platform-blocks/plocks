import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

export interface UseIntervalOptions {
  /** Start the interval when the component mounts. Read on mount only. @default false */
  autoInvoke?: boolean;
}

export interface UseIntervalReturn {
  /** Start the interval. No-op while it is already running. */
  start: () => void;
  /** Stop the interval. */
  stop: () => void;
  /** Start the interval when stopped, stop it when running. */
  toggle: () => void;
  /** Whether the interval is currently running. */
  active: boolean;
}

/**
 * Calls `fn` every `interval` ms while active. The interval is stopped until
 * `start()` is called (or `autoInvoke` is set), always calls the latest `fn`
 * without restarting, re-arms itself when `interval` changes, and is cleared
 * on unmount. `start`, `stop` and `toggle` keep their identity.
 *
 * @example
 * const [seconds, setSeconds] = useState(0);
 * const interval = useInterval(() => setSeconds((s) => s + 1), 1000);
 * <Button onPress={interval.toggle}>{interval.active ? 'Stop' : 'Start'}</Button>;
 */
export function useInterval(
  fn: () => void,
  interval: number,
  options: UseIntervalOptions = {},
): UseIntervalReturn {
  const { autoInvoke = false } = options;
  const latest = useLatestCallback(fn);
  const [active, setActive] = useState(autoInvoke);
  // Whether the interval should be running; the timer itself only lives
  // between an effect and its cleanup.
  const wantedRef = useRef(autoInvoke);
  const idRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const intervalRef = useRef(interval);

  const disarm = useCallback(() => {
    if (idRef.current != null) {
      clearInterval(idRef.current);
      idRef.current = null;
    }
  }, []);

  const arm = useCallback(() => {
    disarm();
    idRef.current = setInterval(() => {
      latest();
    }, intervalRef.current);
  }, [disarm, latest]);

  useEffect(() => {
    intervalRef.current = interval;
    if (wantedRef.current) arm();
    return disarm;
  }, [interval, arm, disarm]);

  const start = useCallback(() => {
    if (wantedRef.current) return;
    wantedRef.current = true;
    arm();
    setActive(true);
  }, [arm]);

  const stop = useCallback(() => {
    wantedRef.current = false;
    disarm();
    setActive(false);
  }, [disarm]);

  const toggle = useCallback(() => {
    if (wantedRef.current) stop();
    else start();
  }, [start, stop]);

  return useMemo(() => ({ start, stop, toggle, active }), [start, stop, toggle, active]);
}
