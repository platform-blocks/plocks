import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Keyboard } from 'react-native';

import { hasDOM, isWeb } from '../../core/platform/flags';

export interface UseIdleOptions {
  /** The value before any activity has been seen. Pass `false` to start active and turn idle after the first `timeout`. @default true */
  initialState?: boolean;
}

export interface UseIdleReturn {
  /** Whether no activity has been seen for `timeout` ms. */
  idle: boolean;
  /** Report activity: clears `idle` and restarts the timeout. Identity is stable. */
  reset: () => void;
}

/** Document events that count as activity on the web. */
const WEB_ACTIVITY_EVENTS = ['keydown', 'keypress', 'mousemove', 'touchmove', 'click', 'scroll', 'wheel'] as const;

/**
 * Tracks whether the user has been inactive for `timeout` ms.
 *
 * - **Web**: activity is any `keydown`, `keypress`, `mousemove`, `touchmove`,
 *   `click`, `scroll` or `wheel` on the document.
 * - **iOS / Android**: React Native has no global input stream, so only the
 *   app returning to the foreground (`AppState` becoming `active`) and the
 *   keyboard showing or hiding count on their own. Report touches yourself by
 *   calling `reset()` from a handler near the root of the app, e.g.
 *   `<View style={{ flex: 1 }} onTouchStart={reset}>`.
 *
 * `reset()` works on every platform.
 *
 * @example
 * const { idle, reset } = useIdle(60_000);
 * return (
 *   <View style={{ flex: 1 }} onTouchStart={reset}>
 *     {idle ? <ScreenSaver /> : <App />}
 *   </View>
 * );
 */
export function useIdle(timeout: number, options: UseIdleOptions = {}): UseIdleReturn {
  const { initialState = true } = options;
  const [idle, setIdle] = useState(initialState);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeoutRef = useRef(timeout);

  const disarm = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const arm = useCallback(() => {
    disarm();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setIdle(true);
    }, timeoutRef.current);
  }, [disarm]);

  const reset = useCallback(() => {
    setIdle(false);
    arm();
  }, [arm]);

  useEffect(() => {
    timeoutRef.current = timeout;
    // Count from mount (and from a change of `timeout`), not from the first event.
    arm();

    let detach: () => void = () => {};
    if (isWeb) {
      if (hasDOM) {
        const listenerOptions = { capture: true, passive: true };
        WEB_ACTIVITY_EVENTS.forEach((type) => document.addEventListener(type, reset, listenerOptions));
        detach = () => {
          WEB_ACTIVITY_EVENTS.forEach((type) => document.removeEventListener(type, reset, listenerOptions));
        };
      }
    } else {
      const subscriptions = [
        AppState.addEventListener('change', (state) => {
          if (state === 'active') reset();
        }),
        Keyboard.addListener('keyboardDidShow', reset),
        Keyboard.addListener('keyboardDidHide', reset),
      ];
      detach = () => subscriptions.forEach((subscription) => subscription.remove());
    }

    return () => {
      detach();
      disarm();
    };
  }, [timeout, arm, disarm, reset]);

  return useMemo(() => ({ idle, reset }), [idle, reset]);
}
