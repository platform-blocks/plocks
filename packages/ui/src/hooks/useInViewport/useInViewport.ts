import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefCallback } from 'react';
import { Dimensions } from 'react-native';
import type { View } from 'react-native';

import { resolveDOMElement } from '../../core/overlay/focus';
import { hasDOM, isNative } from '../../core/platform/flags';

/** The part of a React Native host instance the native measurement reads. */
interface MeasurableNode {
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
}

export interface UseInViewportReturn<T> {
  /** Attach to the element to watch (a `View`, or any component that forwards its ref to one). */
  ref: RefCallback<T>;
  /** `true` while any part of the element is inside the window. `false` until first measured. */
  inViewport: boolean;
  /**
   * Measures the element against the window now and updates `inViewport`.
   *
   * On the web you never need it: an `IntersectionObserver` reports changes.
   * React Native has no intersection observer, so on iOS and Android the
   * element is measured when the ref attaches and when the window resizes or
   * rotates, and **you call `check` whenever it may have moved**, typically
   * from the scrolling parent: `<ScrollView onScroll={check}
   * scrollEventThrottle={100}>` (the throttle sets how often it is measured).
   * It can also be passed as the element's `onLayout`. Stable identity; it
   * ignores its arguments.
   */
  check: () => void;
}

const intersects = (
  x: number,
  y: number,
  width: number,
  height: number,
  windowWidth: number,
  windowHeight: number,
) =>
  [x, y, width, height].every(Number.isFinite) &&
  width > 0 &&
  height > 0 &&
  x < windowWidth &&
  x + width > 0 &&
  y < windowHeight &&
  y + height > 0;

/**
 * Reports whether an element is currently inside the visible window.
 *
 * - **Web:** an `IntersectionObserver` on the element keeps `inViewport` up
 *   to date by itself.
 * - **iOS / Android:** there is no intersection observer. The element is
 *   measured with `measureInWindow` against the window size when the ref
 *   attaches and when the window changes size; call the returned `check()`
 *   from the scroll container's `onScroll` to re-measure while scrolling.
 *
 * `inViewport` is `false` on the server and before the first measurement.
 *
 * @example
 * const { ref, inViewport, check } = useInViewport();
 * return (
 *   <ScrollView onScroll={check} scrollEventThrottle={100}>
 *     <View ref={ref}>{inViewport ? <Video /> : <Poster />}</View>
 *   </ScrollView>
 * );
 */
export function useInViewport<T = View>(): UseInViewportReturn<T> {
  const [inViewport, setInViewport] = useState(false);
  const nodeRef = useRef<unknown>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const frameRef = useRef<number | null>(null);

  const cancelFrame = useCallback(() => {
    if (frameRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = null;
  }, []);

  const check = useCallback(() => {
    const node = nodeRef.current;
    if (!node) return;

    if (hasDOM) {
      const element = resolveDOMElement(node);
      if (!element) return;
      const rect = element.getBoundingClientRect();
      setInViewport(
        intersects(rect.left, rect.top, rect.width, rect.height, window.innerWidth, window.innerHeight),
      );
      return;
    }

    const measurable = node as MeasurableNode;
    if (!isNative || typeof measurable.measureInWindow !== 'function') return;
    measurable.measureInWindow((x, y, width, height) => {
      // The element may have unmounted (or been swapped) while measuring.
      if (nodeRef.current !== node) return;
      const windowSize = Dimensions.get('window');
      setInViewport(intersects(x, y, width, height, windowSize.width, windowSize.height));
    });
  }, []);

  const ref = useCallback<RefCallback<T>>(
    (node) => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      cancelFrame();
      nodeRef.current = node;

      if (!node) {
        setInViewport(false);
        return;
      }

      const element = hasDOM ? resolveDOMElement(node) : null;
      if (element && typeof IntersectionObserver !== 'undefined') {
        const observer = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (entry) setInViewport(entry.isIntersecting);
        });
        observer.observe(element);
        observerRef.current = observer;
        return;
      }

      // No observer (native, or an old browser): measure once layout has run.
      if (typeof requestAnimationFrame === 'function') {
        frameRef.current = requestAnimationFrame(() => {
          frameRef.current = null;
          check();
        });
      }
    },
    [cancelFrame, check],
  );

  useEffect(() => {
    // Rotation / window resize moves things without a scroll event.
    const subscription = isNative ? Dimensions.addEventListener('change', check) : undefined;
    return () => {
      subscription?.remove();
      cancelFrame();
    };
  }, [cancelFrame, check]);

  return useMemo(() => ({ ref, inViewport, check }), [ref, inViewport, check]);
}
