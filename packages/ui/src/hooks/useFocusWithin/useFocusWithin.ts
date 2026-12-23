import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefCallback } from 'react';
import type { View } from 'react-native';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { resolveDOMElement } from '../../core/overlay/focus';
import { hasDOM, isNative } from '../../core/platform/flags';

export interface UseFocusWithinOptions {
  /** Called when focus enters the container from outside it. */
  onFocus?: () => void;
  /** Called when focus leaves the container entirely. */
  onBlur?: () => void;
}

export interface UseFocusWithinHandlers {
  /** Native only: receives the focus events that bubble up from focused children. */
  onFocus?: () => void;
  /** Native only: receives the blur events that bubble up from children. */
  onBlur?: () => void;
}

export interface UseFocusWithinReturn<T> {
  /** Attach to the container. On the web this is what listens (`focusin` / `focusout`). */
  ref: RefCallback<T>;
  /**
   * Spread on the same container. On iOS and Android these are the
   * `onFocus` / `onBlur` handlers that catch the events bubbling up from
   * children; on the web it is an empty object (the ref does the work).
   */
  handlers: UseFocusWithinHandlers;
  /** `true` while the container or anything inside it has focus. */
  focused: boolean;
}

const NO_HANDLERS: UseFocusWithinHandlers = Object.freeze({});

/**
 * Tracks whether focus is anywhere inside a container, like CSS
 * `:focus-within`. Put **both** `ref` and `handlers` on the container `View`
 * so the same code works everywhere:
 *
 * - **Web:** `ref` attaches `focusin` / `focusout` listeners. Moving focus
 *   between two children does not report a blur.
 * - **iOS / Android:** `handlers` are `onFocus` / `onBlur`, which bubble up
 *   from focused children (text inputs, and anything keyboard- or
 *   switch-focusable). A blur is held for a tick so moving between two
 *   children does not flicker.
 *
 * `onFocus` / `onBlur` fire only when the container as a whole gains or loses
 * focus, and may be inline functions. `ref` and `handlers` are stable.
 *
 * @example
 * const { ref, handlers, focused } = useFocusWithin();
 * return (
 *   <View ref={ref} {...handlers} style={focused ? styles.active : styles.idle}>
 *     <TextInput />
 *     <TextInput />
 *   </View>
 * );
 */
export function useFocusWithin<T = View>(options: UseFocusWithinOptions = {}): UseFocusWithinReturn<T> {
  const [focused, setFocused] = useState(false);
  const focusedRef = useRef(false);
  const detachRef = useRef<(() => void) | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFocus = useLatestCallback(options.onFocus);
  const onBlur = useLatestCallback(options.onBlur);

  const update = useCallback(
    (next: boolean) => {
      if (focusedRef.current === next) return;
      focusedRef.current = next;
      setFocused(next);
      if (next) onFocus();
      else onBlur();
    },
    [onFocus, onBlur],
  );

  const clearBlurTimer = useCallback(() => {
    if (blurTimerRef.current !== null) clearTimeout(blurTimerRef.current);
    blurTimerRef.current = null;
  }, []);

  const ref = useCallback<RefCallback<T>>(
    (node) => {
      detachRef.current?.();
      detachRef.current = null;

      const element = hasDOM ? resolveDOMElement(node) : null;
      if (!element) return;

      const handleFocusIn = () => update(true);
      const handleFocusOut = (event: FocusEvent) => {
        const next = event.relatedTarget;
        // Focus moving to another element inside the container is not a blur.
        if (next && element.contains(next as Node)) return;
        update(false);
      };

      element.addEventListener('focusin', handleFocusIn);
      element.addEventListener('focusout', handleFocusOut);
      detachRef.current = () => {
        element.removeEventListener('focusin', handleFocusIn);
        element.removeEventListener('focusout', handleFocusOut);
      };
    },
    [update],
  );

  const handlers = useMemo<UseFocusWithinHandlers>(() => {
    if (!isNative) return NO_HANDLERS;
    return {
      onFocus: () => {
        clearBlurTimer();
        update(true);
      },
      onBlur: () => {
        clearBlurTimer();
        // Moving between two children blurs one before focusing the next.
        blurTimerRef.current = setTimeout(() => {
          blurTimerRef.current = null;
          update(false);
        }, 0);
      },
    };
  }, [clearBlurTimer, update]);

  useEffect(
    () => () => {
      clearBlurTimer();
      detachRef.current?.();
      detachRef.current = null;
    },
    [clearBlurTimer],
  );

  return useMemo(() => ({ ref, handlers, focused }), [ref, handlers, focused]);
}
