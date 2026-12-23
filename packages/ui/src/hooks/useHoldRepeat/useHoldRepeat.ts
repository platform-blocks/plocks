import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';

export interface UseHoldRepeatOptions {
  /** Time (ms) the press must be held before repeating starts. @default 400 */
  delay?: number;
  /** Time (ms) between repeats. @default 80 */
  interval?: number;
  /** Shorten the time between repeats the longer the press is held. @default false */
  accelerate?: boolean;
  /** Ignore presses, and stop a hold in progress. @default false */
  disabled?: boolean;
}

export interface UseHoldRepeatReturn {
  /** Press started: fires the callback and begins the hold. RN `Pressable`. */
  onPressIn: (event?: GestureResponderEvent) => void;
  /** Press released (or the responder was taken away): ends the hold. RN `Pressable`. */
  onPressOut: (event?: GestureResponderEvent) => void;
  /** Whether a press is currently held. */
  isHolding: boolean;
}

const DEFAULT_DELAY = 400;
const DEFAULT_INTERVAL = 80;
/** With `accelerate`, each repeat waits this fraction of the previous wait… */
const ACCELERATION = 0.9;
/** …down to this floor (ms). */
const MIN_INTERVAL = 20;

/**
 * Fires `callback` once when a press starts, then again every `interval` ms
 * once it has been held for `delay` ms, until the press ends. Spread
 * `onPressIn` / `onPressOut` onto a `Pressable` or `Button`; on web that
 * covers the mouse, touch and the Enter / Space keys.
 *
 * Repeating stops on release, when `disabled` turns true (a stepper reaching
 * its limit) and on unmount. The latest `callback` is always the one called,
 * and both handlers keep their identity.
 *
 * @example
 * const increment = useHoldRepeat(() => setValue((v) => v + 1), { accelerate: true });
 * <Pressable onPressIn={increment.onPressIn} onPressOut={increment.onPressOut} />;
 */
export function useHoldRepeat(callback: () => void, options: UseHoldRepeatOptions = {}): UseHoldRepeatReturn {
  const { delay = DEFAULT_DELAY, interval = DEFAULT_INTERVAL, accelerate = false, disabled = false } = options;
  const fire = useLatestCallback(callback);
  const [isHolding, setIsHolding] = useState(false);

  const optionsRef = useRef({ delay, interval, accelerate, disabled });
  const holdingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setIsHolding(false);
  }, []);

  useEffect(() => {
    optionsRef.current = { delay, interval, accelerate, disabled };
    if (disabled) stop();
  }, [delay, interval, accelerate, disabled, stop]);

  useEffect(() => stop, [stop]);

  const onPressIn = useCallback(() => {
    if (optionsRef.current.disabled || holdingRef.current) return;
    holdingRef.current = true;
    setIsHolding(true);
    fire();

    let repeats = 0;
    const repeat = () => {
      timerRef.current = null;
      if (!holdingRef.current) return;
      fire();
      repeats += 1;
      const current = optionsRef.current;
      const floor = Math.min(MIN_INTERVAL, current.interval);
      const wait = current.accelerate
        ? Math.max(floor, current.interval * ACCELERATION ** repeats)
        : current.interval;
      timerRef.current = setTimeout(repeat, wait);
    };
    timerRef.current = setTimeout(repeat, optionsRef.current.delay);
  }, [fire]);

  return useMemo(() => ({ onPressIn, onPressOut: stop, isHolding }), [onPressIn, stop, isHolding]);
}
