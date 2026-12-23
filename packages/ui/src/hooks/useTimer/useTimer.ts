import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { splitDuration } from '../useCountdown/splitDuration';

export type UseTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface UseTimerOptions {
  /** Count down from `startMs` to zero instead of counting up. @default false */
  countdown?: boolean;
  /** The countdown's duration, or the value a stopwatch starts from, in ms. Applied on mount, `reset()` and `restart()`. @default 0 */
  startMs?: number;
  /** Start on mount. @default false */
  autoStart?: boolean;
  /** How often the values update, in ms. Use 10 to show centiseconds. @default 1000 */
  interval?: number;
  /** Called once each time a countdown reaches zero. A stopwatch never completes. */
  onComplete?: () => void;
}

export interface UseTimerReturn {
  /** Milliseconds run so far, rounded down to a multiple of `interval`. A stopwatch counts from `startMs`. */
  elapsed: number;
  /** Milliseconds left in a countdown; always 0 for a stopwatch. */
  remaining: number;
  /** The milliseconds to display: `remaining` for a countdown, `elapsed` for a stopwatch. */
  value: number;
  /** Whole hours of `value` (not wrapped at 24). */
  hours: number;
  /** Minutes of `value`, 0 to 59. */
  minutes: number;
  /** Seconds of `value`, 0 to 59. */
  seconds: number;
  /** Milliseconds of `value`, 0 to 999. */
  milliseconds: number;
  /** `idle` before the first start and after `reset()`, then `running`, `paused` or `completed`. */
  status: UseTimerStatus;
  /** Start from idle, resume from paused, or run again after completion. No-op while running. */
  start: () => void;
  /** Pause a running timer, keeping its progress. */
  pause: () => void;
  /** Resume a paused timer from where it stopped. */
  resume: () => void;
  /** Go back to the initial value and start running. */
  restart: () => void;
  /** Go back to the initial value and stop (`idle`). */
  reset: () => void;
}

interface TimerState {
  elapsed: number;
  status: UseTimerStatus;
}

interface TimerConfig {
  countdown: boolean;
  startMs: number;
  interval: number;
}

const finiteOrZero = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0);
const stepOf = (interval: number) => (Number.isFinite(interval) && interval >= 1 ? interval : 1);
/** Where a run begins: a countdown has used none of its duration, a stopwatch starts at `startMs`. */
const initialElapsed = (config: TimerConfig) => (config.countdown ? 0 : finiteOrZero(config.startMs));

/**
 * Headless timer: a stopwatch by default, a countdown with `countdown: true`.
 *
 * It does not drift: progress is the time accumulated before the current run
 * plus `Date.now()` minus the moment that run began, so late timers and a
 * backgrounded tab or app catch up on the next tick. Pausing folds the current
 * run into the accumulated time, so resuming continues from the exact
 * millisecond. Ticks are aligned to multiples of `interval`.
 *
 * All controls keep their identity.
 *
 * @example
 * const stopwatch = useTimer({ interval: 10 });
 * <Text>{stopwatch.minutes}:{stopwatch.seconds}.{Math.floor(stopwatch.milliseconds / 10)}</Text>;
 *
 * @example
 * const rest = useTimer({ countdown: true, startMs: 90_000, onComplete: notify });
 * <Button onPress={rest.status === 'running' ? rest.pause : rest.start}>Rest</Button>;
 */
export function useTimer(options: UseTimerOptions = {}): UseTimerReturn {
  const { countdown = false, startMs = 0, autoStart = false, interval = 1000 } = options;
  const complete = useLatestCallback(options.onComplete);

  const config: TimerConfig = { countdown, startMs, interval };
  const configRef = useRef(config);

  const [state, setState] = useState<TimerState>(() => ({ elapsed: initialElapsed(config), status: 'idle' }));

  /** Progress accumulated before the current run. */
  const baseRef = useRef(state.elapsed);
  /** When the current run began. */
  const startedAtRef = useRef(0);
  const statusRef = useRef<UseTimerStatus>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoStartedRef = useRef(false);
  const tickRef = useRef<() => void>(() => {});

  const commit = useCallback((next: TimerState) => {
    setState((prev) => (prev.elapsed === next.elapsed && prev.status === next.status ? prev : next));
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    clearTimer();
    const current = configRef.current;
    const step = stepOf(current.interval);
    const duration = finiteOrZero(current.startMs);
    const raw = baseRef.current + (Date.now() - startedAtRef.current);

    if (current.countdown && raw >= duration) {
      baseRef.current = duration;
      statusRef.current = 'completed';
      commit({ elapsed: duration, status: 'completed' });
      complete();
      return;
    }

    commit({ elapsed: Math.floor(raw / step) * step, status: 'running' });
    // Wake on the next multiple of the interval, or at the end of a countdown.
    let delay = step - (raw % step);
    if (current.countdown) delay = Math.min(delay, duration - raw);
    timerRef.current = setTimeout(() => tickRef.current(), Math.max(1, delay));
  }, [clearTimer, commit, complete]);

  const run = useCallback(
    (from: number) => {
      baseRef.current = from;
      startedAtRef.current = Date.now();
      statusRef.current = 'running';
      tick();
    },
    [tick],
  );

  const start = useCallback(() => {
    if (statusRef.current === 'running') return;
    run(statusRef.current === 'completed' ? initialElapsed(configRef.current) : baseRef.current);
  }, [run]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'running') return;
    clearTimer();
    baseRef.current += Date.now() - startedAtRef.current;
    statusRef.current = 'paused';
    setState((prev) => (prev.status === 'paused' ? prev : { ...prev, status: 'paused' }));
  }, [clearTimer]);

  const resume = useCallback(() => {
    if (statusRef.current === 'paused') run(baseRef.current);
  }, [run]);

  const restart = useCallback(() => {
    run(initialElapsed(configRef.current));
  }, [run]);

  const reset = useCallback(() => {
    clearTimer();
    baseRef.current = initialElapsed(configRef.current);
    statusRef.current = 'idle';
    commit({ elapsed: baseRef.current, status: 'idle' });
  }, [clearTimer, commit]);

  useEffect(() => {
    configRef.current = { countdown, startMs, interval };
    tickRef.current = tick;
    if (statusRef.current === 'running') {
      // Effects re-ran (Strict Mode, a new interval): pick the ticking back up.
      tick();
    } else if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      start();
    }
    return clearTimer;
  }, [countdown, startMs, interval, autoStart, tick, start, clearTimer]);

  return useMemo(() => {
    const duration = finiteOrZero(startMs);
    const remaining = countdown ? Math.max(0, duration - state.elapsed) : 0;
    const value = countdown ? remaining : state.elapsed;
    const parts = splitDuration(value);
    return {
      elapsed: state.elapsed,
      remaining,
      value,
      hours: parts.days * 24 + parts.hours,
      minutes: parts.minutes,
      seconds: parts.seconds,
      milliseconds: parts.milliseconds,
      status: state.status,
      start,
      pause,
      resume,
      restart,
      reset,
    };
  }, [state, countdown, startMs, start, pause, resume, restart, reset]);
}
