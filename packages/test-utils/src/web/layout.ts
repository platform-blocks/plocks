import { act } from '@testing-library/react';

import { completeRect, sharedState } from '../shared/state';
import { fakeTimersEnabled } from '../shared/timers';
import type { TestRect } from '../shared/types';
import { observers, setElementRect, toDOMRect } from './shim';

/**
 * Lays an element out: it measures as the given box from now on, and every
 * `ResizeObserver` watching it is told — which is how react-native-web
 * delivers `onLayout` (a tick later, hence the promise). Needs the
 * `ResizeObserver` from `@plocks/test-utils/jest-setup-web`.
 *
 * ```tsx
 * await fireLayout(screen.getByTestId('rail'), { width: 300, height: 24 });
 * ```
 */
export async function fireLayout(element: Element, rect: Partial<TestRect> = {}): Promise<void> {
  const layout = completeRect(rect);
  setElementRect(element, layout);
  const contentRect = toDOMRect(layout);
  const size = [{ inlineSize: layout.width, blockSize: layout.height }];
  const entry = { target: element, contentRect, borderBoxSize: size, contentBoxSize: size, devicePixelContentBoxSize: size };
  await act(async () => {
    observers().resize.forEach((record) => {
      if (record.targets.has(element)) record.callback([entry], record.observer);
    });
    // react-native-web measures the node on a 0ms timer before it calls onLayout.
    if (fakeTimersEnabled()) jest.advanceTimersByTime(0);
    else await new Promise<void>((resolve) => setTimeout(resolve, 0));
  });
}

/**
 * Tells every `IntersectionObserver` watching an element whether it is in
 * view (`useInViewport`, lazy content, scroll spies). Needs the
 * `IntersectionObserver` from `@plocks/test-utils/jest-setup-web`.
 *
 * ```tsx
 * fireIntersection(screen.getByTestId('sentinel'), true);
 * ```
 */
export function fireIntersection(element: Element, isIntersecting: boolean): void {
  const rect = toDOMRect(completeRect(sharedState().rects.get(element)));
  const entry = {
    target: element,
    isIntersecting,
    intersectionRatio: isIntersecting ? 1 : 0,
    boundingClientRect: rect,
    intersectionRect: isIntersecting ? rect : toDOMRect({ x: 0, y: 0, width: 0, height: 0 }),
    rootBounds: null,
    time: Date.now(),
  };
  act(() => {
    observers().intersection.forEach((record) => {
      if (record.targets.has(element)) record.callback([entry], record.observer);
    });
  });
}

/**
 * Makes a media query match (or not) and tells its listeners: the colour
 * scheme (`'(prefers-color-scheme: dark)'`), reduced motion
 * (`'(prefers-reduced-motion: reduce)'`), or a `useMediaQuery` of your own.
 * Every query starts as not matching and is reset after each test. Needs the
 * `matchMedia` from `@plocks/test-utils/jest-setup-web`.
 *
 * ```tsx
 * setMediaQuery('(prefers-color-scheme: dark)', true);
 * renderWithPlocks(<Screen />, { colorScheme: 'auto' });
 * ```
 */
export function setMediaQuery(query: string, matches: boolean): void {
  const state = sharedState();
  state.mediaQueries.set(query, matches);
  act(() => {
    state.mediaListeners.forEach((notify) => notify(query));
  });
}
