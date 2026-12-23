import { useMemo } from 'react';

import { useViewport } from '../../core/responsive';

export type Orientation = 'portrait' | 'landscape';

export interface UseOrientationReturn {
  /** `'landscape'` when the window is at least as wide as it is tall, otherwise `'portrait'`. */
  orientation: Orientation;
  /** Window width in layout points (CSS pixels on the web). */
  width: number;
  /** Window height in layout points (CSS pixels on the web). */
  height: number;
}

/**
 * The window's orientation and size, updating on rotation and resize.
 *
 * Reads the same shared, hydration-safe viewport store as `useViewport` and
 * applies the rule `useDeviceInfo().screen.orientation` uses, so the three
 * always agree. It describes the *window* (split view and resized browser
 * windows included), not the physical device posture. A statically rendered
 * page uses the provider's `serverViewport` (desktop, so `'landscape'`, by
 * default) until it hydrates.
 *
 * @example
 * const { orientation } = useOrientation();
 * return orientation === 'landscape' ? <SideBySide /> : <Stacked />;
 */
export function useOrientation(): UseOrientationReturn {
  const { width, height } = useViewport();
  return useMemo(
    () => ({ orientation: width >= height ? 'landscape' : 'portrait', width, height }),
    [width, height],
  );
}
