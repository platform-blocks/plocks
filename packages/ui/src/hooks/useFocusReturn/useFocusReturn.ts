import { useCallback, useEffect, useRef } from 'react';

import { useIsomorphicLayoutEffect } from '../../core/hooks/useIsomorphicLayoutEffect';
import { focusElement, getActiveElement } from '../../core/overlay/focus';
import { hasDOM } from '../../core/platform/flags';

export interface UseFocusReturnOptions {
  /** Whether the surface that takes focus (a panel, drawer, inline editor) is open. */
  opened: boolean;
  /**
   * Move focus back automatically when `opened` becomes `false` (or the
   * component unmounts while open). Turn off to call the returned function
   * yourself, for example after an exit animation.
   * @default true
   */
  shouldReturnFocus?: boolean;
}

/**
 * Remembers which element had focus when `opened` became `true` and gives
 * focus back to it when `opened` becomes `false`, so keyboard and screen
 * reader users land where they were. Returns a stable `returnFocus()` for
 * doing it manually.
 *
 * - **Web:** records `document.activeElement` and restores it without
 *   scrolling the page. Nothing happens if that element has since left the
 *   document.
 * - **iOS / Android:** a no-op. Native has no document-level focus to record;
 *   the platform restores accessibility focus when a modal closes.
 *
 * The library's own overlays (`Dialog`, `Popover`, `Menu`, anything built on
 * `useLayer` / `useFloating`) already return focus; use this hook for custom
 * surfaces that do not go through them.
 *
 * @example
 * const [opened, { open, close }] = useDisclosure();
 * useFocusReturn({ opened });
 */
export function useFocusReturn({ opened, shouldReturnFocus = true }: UseFocusReturnOptions): () => void {
  const lastActiveRef = useRef<HTMLElement | null>(null);
  const wasOpenedRef = useRef(false);
  const shouldReturnRef = useRef(shouldReturnFocus);

  const returnFocus = useCallback(() => {
    if (!hasDOM) return;
    const target = lastActiveRef.current;
    if (target && target.isConnected) focusElement(target);
  }, []);

  // A layout effect, so the element is recorded before an autofocus effect moves focus.
  useIsomorphicLayoutEffect(() => {
    shouldReturnRef.current = shouldReturnFocus;
    if (!hasDOM) return;
    if (opened && !wasOpenedRef.current) {
      lastActiveRef.current = getActiveElement();
    } else if (!opened && wasOpenedRef.current && shouldReturnFocus) {
      returnFocus();
    }
    wasOpenedRef.current = opened;
  }, [opened, shouldReturnFocus, returnFocus]);

  // Unmounting while open closes the surface too. A passive effect: React DOM
  // re-focuses the previously focused element after the mutation phase, which
  // would undo a focus move made from a layout-effect cleanup.
  useEffect(
    () => () => {
      if (wasOpenedRef.current && shouldReturnRef.current) returnFocus();
      wasOpenedRef.current = false;
    },
    [returnFocus],
  );

  return returnFocus;
}
