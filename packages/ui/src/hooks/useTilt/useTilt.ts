import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions } from 'react-native';
import type { GestureResponderEvent, View } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { useReducedMotion } from '../../core/motion/useReducedMotion';
import { hasDOM, isWeb } from '../../core/platform/flags';
import { requestOrientationPermission, subscribeOrientation } from './orientation';

export interface UseTiltValues {
  /** Horizontal position, `-max` (left edge) to `max` (right edge). */
  roll: number;
  /** Vertical position, `-max` (top edge) to `max` (bottom edge). */
  tilt: number;
}

export interface UseTiltOptions {
  /** The value reported at the element's edges; `roll` and `tilt` stay within `-max…max`. @default 1 */
  max?: number;
  /**
   * Track the pointer across the whole window instead of over the element
   * (web). On iOS and Android touches only reach the element itself, so there
   * the touch position is measured against the window instead of the element.
   * @default false
   */
  trackWindow?: boolean;
  /**
   * Also follow the device's orientation while no pointer is over the element:
   * the web `deviceorientation` event, or the optional `expo-sensors` package
   * on iOS and Android (pointer-only when it is not installed). The pose the
   * device is in at the first reading is neutral, and ±30° from it reaches the
   * edges. iOS Safari asks for motion access on the first press.
   * @default false
   */
  gyroscope?: boolean;
  /** Return to the centre when the pointer leaves or the touch ends. @default true */
  reset?: boolean;
  /** Stop tracking and return to the centre. @default false */
  disabled?: boolean;
  /** Called with plain numbers on every change, for consumers that do not use the shared values. */
  onChange?: (values: UseTiltValues) => void;
}

export interface UseTiltHandlers {
  /** Native: a touch began on the element. */
  onTouchStart?: (event: GestureResponderEvent) => void;
  /** Native: the touch moved. */
  onTouchMove?: (event: GestureResponderEvent) => void;
  /** Native: the touch lifted. */
  onTouchEnd?: (event: GestureResponderEvent) => void;
  /** Native: the system took the touch away. */
  onTouchCancel?: (event: GestureResponderEvent) => void;
}

export interface UseTiltReturn {
  /** Attach to the element the pointer is tracked over. */
  ref: (node: View | null) => void;
  /** Spread onto the same element. Touch handlers on iOS / Android; empty on web, where DOM pointer events are used. */
  handlers: UseTiltHandlers;
  /** Horizontal position as a reanimated shared value, `-max…max`. */
  roll: SharedValue<number>;
  /** Vertical position as a reanimated shared value, `-max…max`. */
  tilt: SharedValue<number>;
  /** Whether a pointer is over the element (or a touch is down on it). */
  active: boolean;
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Degrees of device rotation, from the neutral pose, that reach the edge. */
const GYROSCOPE_RANGE = 30;
const RESET_DURATION = 300;
const NO_HANDLERS: UseTiltHandlers = Object.freeze({});

const clampUnit = (value: number) => (value > 1 ? 1 : value < -1 ? -1 : value) || 0;

/**
 * Tracks where the pointer is over an element as two normalized numbers:
 * `roll` (−1 at the left edge, 1 at the right) and `tilt` (−1 at the top, 1 at
 * the bottom), optionally following the device's orientation too. The values
 * are reanimated shared values, so driving a transform from them does not
 * re-render React; `onChange` reports the same numbers to plain callbacks.
 *
 * Web listens to DOM pointer events on the element (or the window with
 * `trackWindow`); iOS and Android use the touch handlers in `handlers`, which
 * do not claim the gesture, so scrolling and presses inside keep working.
 * With reduced motion on, nothing is tracked and both values stay 0.
 *
 * @example
 * const { ref, handlers, roll, tilt } = useTilt();
 * const style = useAnimatedStyle(() => ({
 *   transform: [{ perspective: 800 }, { rotateY: `${roll.value * 12}deg` }, { rotateX: `${-tilt.value * 12}deg` }],
 * }));
 * return <Animated.View ref={ref} {...handlers} style={style} />;
 */
export function useTilt(options: UseTiltOptions = {}): UseTiltReturn {
  const { max = 1, trackWindow = false, gyroscope = false, reset = true, disabled = false } = options;
  const reduced = useReducedMotion();
  const off = disabled || reduced;
  const change = useLatestCallback(options.onChange);

  const roll = useSharedValue(0);
  const tilt = useSharedValue(0);
  const [active, setActive] = useState(false);
  const [node, setNode] = useState<View | null>(null);

  const nodeRef = useRef<View | null>(null);
  const pointerRef = useRef(false);
  const rectRef = useRef<Rect | null>(null);
  const lastRef = useRef({ roll: 0, tilt: 0 });
  const config = useRef({ max, trackWindow, reset, off });
  config.current = { max, trackWindow, reset, off };

  const ref = useCallback((next: View | null) => {
    nodeRef.current = next;
    setNode(next);
  }, []);

  /** Writes a normalized (−1…1) position. */
  const write = useCallback(
    (x: number, y: number, animate: boolean) => {
      const scale = Number.isFinite(config.current.max) ? config.current.max : 1;
      const next = { roll: clampUnit(x) * scale || 0, tilt: clampUnit(y) * scale || 0 };
      if (next.roll === lastRef.current.roll && next.tilt === lastRef.current.tilt) return;
      lastRef.current = next;
      roll.value = animate ? withTiming(next.roll, { duration: RESET_DURATION }) : next.roll;
      tilt.value = animate ? withTiming(next.tilt, { duration: RESET_DURATION }) : next.tilt;
      change(next);
    },
    [roll, tilt, change]
  );

  const movePointer = useCallback(
    (x: number, y: number, rect: Rect) => {
      if (!(rect.width > 0) || !(rect.height > 0)) return;
      write(((x - rect.left) / rect.width) * 2 - 1, ((y - rect.top) / rect.height) * 2 - 1, false);
    },
    [write]
  );

  const enter = useCallback(() => {
    if (pointerRef.current) return;
    pointerRef.current = true;
    setActive(true);
  }, []);

  const leave = useCallback(() => {
    if (!pointerRef.current) return;
    pointerRef.current = false;
    rectRef.current = null;
    setActive(false);
    if (config.current.reset) write(0, 0, true);
  }, [write]);

  // Disabled (or reduced motion): drop back to the centre at once.
  useEffect(() => {
    if (!off) return;
    pointerRef.current = false;
    rectRef.current = null;
    setActive(false);
    write(0, 0, false);
  }, [off, write]);

  // Web: DOM pointer events, which cover mouse, pen and touch.
  useEffect(() => {
    if (!hasDOM || off || !node) return;
    const element = node as unknown as HTMLElement;
    if (typeof element.addEventListener !== 'function') return;
    const moveTarget: HTMLElement | Window = trackWindow ? window : element;
    const leaveTarget: HTMLElement = trackWindow ? document.documentElement : element;

    const onMove = (event: Event) => {
      const { clientX, clientY } = event as PointerEvent;
      enter();
      movePointer(
        clientX,
        clientY,
        trackWindow
          ? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
          : element.getBoundingClientRect()
      );
    };
    const onPress = gyroscope ? () => requestOrientationPermission() : null;

    moveTarget.addEventListener('pointermove', onMove);
    leaveTarget.addEventListener('pointerleave', leave);
    leaveTarget.addEventListener('pointercancel', leave);
    if (onPress) element.addEventListener('pointerdown', onPress);
    return () => {
      moveTarget.removeEventListener('pointermove', onMove);
      leaveTarget.removeEventListener('pointerleave', leave);
      leaveTarget.removeEventListener('pointercancel', leave);
      if (onPress) element.removeEventListener('pointerdown', onPress);
    };
  }, [node, off, trackWindow, gyroscope, enter, leave, movePointer]);

  // Device orientation, while no pointer is steering.
  useEffect(() => {
    if (!gyroscope || off) return;
    let neutral: { beta: number; gamma: number } | null = null;
    const unsubscribe = subscribeOrientation((reading) => {
      if (pointerRef.current) return;
      if (!neutral) neutral = reading;
      write((reading.gamma - neutral.gamma) / GYROSCOPE_RANGE, (reading.beta - neutral.beta) / GYROSCOPE_RANGE, false);
    });
    return () => unsubscribe?.();
  }, [gyroscope, off, write]);

  const handlers = useMemo<UseTiltHandlers>(() => {
    if (isWeb) return NO_HANDLERS;

    const point = { x: 0, y: 0 };
    const track = (event: GestureResponderEvent) => {
      point.x = event.nativeEvent.pageX;
      point.y = event.nativeEvent.pageY;
      if (rectRef.current) movePointer(point.x, point.y, rectRef.current);
    };
    return {
      onTouchStart: (event) => {
        if (config.current.off) return;
        enter();
        if (config.current.trackWindow) {
          const { width, height } = Dimensions.get('window');
          rectRef.current = { left: 0, top: 0, width, height };
        } else {
          // Measured per touch: the element may have scrolled since the last one.
          rectRef.current = null;
          nodeRef.current?.measureInWindow?.((left, top, width, height) => {
            if (!pointerRef.current) return;
            rectRef.current = { left, top, width, height };
            movePointer(point.x, point.y, rectRef.current);
          });
        }
        track(event);
      },
      onTouchMove: (event) => {
        if (pointerRef.current) track(event);
      },
      onTouchEnd: leave,
      onTouchCancel: leave,
    };
  }, [enter, leave, movePointer]);

  return useMemo(() => ({ ref, handlers, roll, tilt, active }), [ref, handlers, roll, tilt, active]);
}
