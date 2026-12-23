import { createContext, useCallback, useMemo, useRef } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { isNative } from '../../core/platform';

/** Lets `Menu.LoadMore` hear when its scroll container reaches the end (native). */
export interface MenuEndReachedContextValue {
  /** Calls `listener` each time the container arrives at its end; at once if it is already there. */
  subscribe: (listener: () => void) => () => void;
}

export const MenuEndReachedContext = createContext<MenuEndReachedContextValue | null>(null);

/** Distance from the end, in px, that counts as having reached it. */
const END_THRESHOLD = 24;

type ScrollHandlers = {
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout: (event: LayoutChangeEvent) => void;
  onContentSizeChange: (width: number, height: number) => void;
  scrollEventThrottle: number;
};

/**
 * End-of-scroll tracking for a menu's scroll container. Native only: there is
 * no IntersectionObserver there, so `Menu.LoadMore` learns it has come into
 * view from the container that scrolls it. On web `scrollProps` is `null` and
 * `Menu.LoadMore` observes itself instead.
 */
export function useMenuEndReached(): { value: MenuEndReachedContextValue; scrollProps: ScrollHandlers | null } {
  const listeners = useRef(new Set<() => void>());
  const metrics = useRef({ y: 0, content: 0, viewport: 0 });
  const atEnd = useRef(false);

  const check = useCallback(() => {
    const { y, content, viewport } = metrics.current;
    // Unmeasured is "not there yet"; content that fits is at its end already.
    const next = viewport > 0 && content > 0 && content - viewport - y <= END_THRESHOLD;
    if (next === atEnd.current) return;
    atEnd.current = next;
    if (next) listeners.current.forEach((listener) => listener());
  }, []);

  const value = useMemo<MenuEndReachedContextValue>(() => ({
    subscribe: (listener) => {
      listeners.current.add(listener);
      if (atEnd.current) listener();
      return () => {
        listeners.current.delete(listener);
      };
    },
  }), []);

  const scrollProps = useMemo<ScrollHandlers | null>(() => (isNative ? {
    onScroll: (event) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      metrics.current = { y: contentOffset.y, content: contentSize.height, viewport: layoutMeasurement.height };
      check();
    },
    onLayout: (event) => {
      metrics.current.viewport = event.nativeEvent.layout.height;
      check();
    },
    onContentSizeChange: (_width, height) => {
      metrics.current.content = height;
      check();
    },
    scrollEventThrottle: 32,
  } : null), [check]);

  return { value, scrollProps };
}
