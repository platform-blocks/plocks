import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { splitDuration, type DurationParts } from './splitDuration';

export interface UseCountdownOptions {
  /** Count down to this moment (a `Date` or a timestamp in ms). Takes precedence over `countStart`. */
  targetDate?: Date | number;
  /** Count down through this many milliseconds, starting when `start()` is called. */
  countStart?: number;
  /** How often `count` updates, in ms. @default 1000 */
  interval?: number;
  /** Start on mount. @default true with `targetDate`, false with `countStart` */
  autoStart?: boolean;
  /** Called once each time the countdown reaches zero. */
  onComplete?: () => void;
}

export interface UseCountdownReturn extends DurationParts {
  /** Milliseconds remaining, rounded up to a multiple of `interval`; 0 once completed. */
  count: number;
  /** Whether the countdown is ticking. */
  running: boolean;
  /** Whether the countdown has reached zero. */
  completed: boolean;
  /** Start or resume. With `countStart`, starting after completion begins a new run. */
  start: () => void;
  /** Pause. With `countStart` the time left is kept; a `targetDate` keeps approaching. */
  stop: () => void;
  /** Stop and restore the initial count (the full duration, or the time left until `targetDate`). */
  reset: () => void;
}

interface CountdownState {
  count: number;
  running: boolean;
  completed: boolean;
}

interface CountdownConfig {
  targetMs: number | null;
  countStart: number | undefined;
  interval: number;
  autoStart: boolean;
}

const finiteOrZero = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0);
const stepOf = (interval: number) => (Number.isFinite(interval) && interval >= 1 ? interval : 1);

function initialRemaining(config: CountdownConfig, now: number): number {
  return finiteOrZero(config.targetMs != null ? config.targetMs - now : (config.countStart ?? 0));
}

/** Rounds up to the tick size, so a tick that fires a few ms late still shows the full unit. */
function quantize(remaining: number, interval: number): number {
  const step = stepOf(interval);
  return Math.ceil(remaining / step) * step;
}

/**
 * Headless countdown to a `targetDate`, or through a `countStart` duration.
 *
 * It does not drift: every tick recomputes the time left from a stored end
 * timestamp, so late timers and a backgrounded tab or app catch up on the next
 * tick instead of falling behind. Ticks are aligned to multiples of
 * `interval`, and `count` is rounded up to one, so with the default 1000 ms a
 * 10 second countdown shows 10, 9, … 1 and reaches 0 exactly at the end.
 *
 * `start`, `stop` and `reset` keep their identity. Changing `targetDate` or
 * `countStart` resets the countdown (and starts it again when `autoStart` is on).
 *
 * @example
 * const { days, hours, minutes, seconds } = useCountdown({ targetDate: launchDate });
 *
 * @example
 * const timer = useCountdown({ countStart: 30_000, onComplete: resend });
 * <Button onPress={timer.start} disabled={timer.running}>Resend in {timer.seconds}s</Button>;
 */
export function useCountdown(options: UseCountdownOptions): UseCountdownReturn {
  const { targetDate, countStart, interval = 1000 } = options;
  const targetMs = targetDate == null ? null : Number(targetDate);
  const autoStart = options.autoStart ?? targetMs != null;
  const complete = useLatestCallback(options.onComplete);

  const config: CountdownConfig = { targetMs, countStart, interval, autoStart };
  const configRef = useRef(config);

  const [state, setState] = useState<CountdownState>(() => ({
    count: quantize(initialRemaining(config, Date.now()), interval),
    running: false,
    completed: false,
  }));

  const endRef = useRef(0);
  const remainingRef = useRef(0);
  const runningRef = useRef(false);
  const completedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sourceRef = useRef<string | null>(null);
  const tickRef = useRef<() => void>(() => {});

  const commit = useCallback((next: CountdownState) => {
    setState((prev) =>
      prev.count === next.count && prev.running === next.running && prev.completed === next.completed
        ? prev
        : next,
    );
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    clearTimer();
    const remaining = endRef.current - Date.now();
    if (!(remaining > 0)) {
      runningRef.current = false;
      completedRef.current = true;
      remainingRef.current = 0;
      commit({ count: 0, running: false, completed: true });
      complete();
      return;
    }
    const step = stepOf(configRef.current.interval);
    commit({ count: quantize(remaining, step), running: true, completed: false });
    // Wake on the next multiple of the interval, not a fixed period from now.
    timerRef.current = setTimeout(() => tickRef.current(), remaining % step || step);
  }, [clearTimer, commit, complete]);

  const start = useCallback(() => {
    if (runningRef.current) return;
    const current = configRef.current;
    const now = Date.now();
    if (current.targetMs != null) {
      if (completedRef.current) return;
      endRef.current = current.targetMs;
    } else {
      if (completedRef.current || remainingRef.current <= 0) {
        remainingRef.current = initialRemaining(current, now);
      }
      endRef.current = now + remainingRef.current;
    }
    runningRef.current = true;
    completedRef.current = false;
    tick();
  }, [tick]);

  const stop = useCallback(() => {
    if (!runningRef.current) return;
    runningRef.current = false;
    clearTimer();
    remainingRef.current = Math.max(0, endRef.current - Date.now());
    setState((prev) => (prev.running ? { ...prev, running: false } : prev));
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    const current = configRef.current;
    runningRef.current = false;
    completedRef.current = false;
    remainingRef.current = initialRemaining(current, Date.now());
    commit({ count: quantize(remainingRef.current, current.interval), running: false, completed: false });
  }, [clearTimer, commit]);

  useEffect(() => {
    configRef.current = { targetMs, countStart, interval, autoStart };
    tickRef.current = tick;
    const source = `${targetMs}:${countStart}`;
    if (sourceRef.current !== source) {
      // First mount, or a new target / duration: begin again from it.
      sourceRef.current = source;
      reset();
      if (autoStart) start();
    } else if (runningRef.current) {
      // Effects re-ran (Strict Mode, a new interval): pick the ticking back up.
      tick();
    }
    return clearTimer;
  }, [targetMs, countStart, interval, autoStart, tick, reset, start, clearTimer]);

  return useMemo(
    () => ({
      count: state.count,
      ...splitDuration(state.count),
      running: state.running,
      completed: state.completed,
      start,
      stop,
      reset,
    }),
    [state, start, stop, reset],
  );
}
