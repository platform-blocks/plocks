/**
 * The react-native-reanimated stand-in for native tests. The setup module
 * (`@plocks/test-utils/jest-setup`) installs it for every test file; to install
 * it by hand:
 *
 *   jest.mock('react-native-reanimated', () => require('@plocks/test-utils/mocks/reanimated'));
 *
 * Animations finish at once — `withTiming(to)` is just `to`, and completion
 * callbacks fire synchronously with `finished: true` — but shared values behave
 * like the real ones: `useSharedValue` returns the same object for the life of
 * the component, `.value` / `get()` / `set()` read and write it, and
 * `useAnimatedReaction` re-evaluates when a shared value is written.
 *
 * A test that needs different behaviour spreads this module and overrides the
 * parts it cares about (`__esModule` is non-enumerable, so a spread drops it;
 * without it `import Animated from 'react-native-reanimated'` breaks):
 *
 *   jest.mock('react-native-reanimated', () => ({
 *     ...require('@plocks/test-utils/mocks/reanimated'),
 *     __esModule: true,
 *     withTiming: (value: unknown) => value, // never reports completion
 *   }));
 *
 * It covers what @plocks/ui and its add-on packages use. An app that leans on
 * more of Reanimated (layout animations, `useAnimatedScrollHandler`, …) extends
 * it the same way. Web DOM tests do not use it: Reanimated runs for real there.
 */
import React from 'react';
import { FlatList, Image, ScrollView, Text, View } from 'react-native';

type Listener<T> = (value: T) => void;
type Updater<T> = (current: T) => T;
type AnimationCallback = (finished?: boolean) => void;
type StyleRecord = Record<string, unknown>;

/** Reanimated 4's `SharedValue` surface. */
export interface MockSharedValue<T> {
  value: T;
  get(): T;
  set(next: T | Updater<T>): void;
  addListener(listenerId: number, listener: Listener<T>): void;
  removeListener(listenerId: number): void;
  modify(modifier?: Updater<T>, forceUpdate?: boolean): void;
}

/** Re-evaluates the mounted `useAnimatedReaction`s; notified after every shared value write. */
const reactionRunners = new Set<() => void>();

/** A shared value outside a component (reanimated's `makeMutable`). */
export function makeMutable<T>(initial: T): MockSharedValue<T> {
  let current = initial;
  const listeners = new Map<number, Listener<T>>();
  const write = (next: T) => {
    current = next;
    listeners.forEach((listener) => listener(next));
    reactionRunners.forEach((run) => run());
  };
  return {
    get value() {
      return current;
    },
    set value(next: T) {
      write(next);
    },
    get: () => current,
    set: (next) => write(typeof next === 'function' ? (next as Updater<T>)(current) : next),
    addListener: (listenerId, listener) => {
      listeners.set(listenerId, listener);
    },
    removeListener: (listenerId) => {
      listeners.delete(listenerId);
    },
    modify: (modifier) => {
      if (modifier) write(modifier(current));
    },
  };
}

/** Stable for the component's lifetime, like the real hook. */
export function useSharedValue<T>(initial: T): MockSharedValue<T> {
  const ref = React.useRef<MockSharedValue<T> | null>(null);
  if (ref.current === null) ref.current = makeMutable(initial);
  return ref.current;
}

/**
 * Runs `react(current, previous)` on mount and then whenever `prepare()`'s
 * result changes — checked after every commit and after every shared value
 * write. (The real hook re-runs when one of the shared values `prepare` reads
 * changes; the mock can't see which ones it reads, so it compares results.)
 */
export function useAnimatedReaction<T>(
  prepare: () => T,
  react: (current: T, previous: T | null) => void,
  _dependencies?: React.DependencyList
): void {
  const handlers = React.useRef({ prepare, react });
  const previous = React.useRef<{ value: T } | null>(null);
  const running = React.useRef(false);

  const run = React.useCallback(() => {
    // A reaction that writes a shared value would otherwise re-enter itself.
    if (running.current) return;
    running.current = true;
    try {
      const current = handlers.current.prepare();
      const last = previous.current;
      if (last === null || !Object.is(current, last.value)) {
        previous.current = { value: current };
        handlers.current.react(current, last === null ? null : last.value);
      }
    } finally {
      running.current = false;
    }
  }, []);

  // After every commit: pick up the latest closures, then re-evaluate.
  React.useEffect(() => {
    handlers.current = { prepare, react };
    run();
  });

  React.useEffect(() => {
    reactionRunners.add(run);
    return () => {
      reactionRunners.delete(run);
    };
  }, [run]);
}

/**
 * Reads the style factory lazily, whenever a property is read (i.e. when the
 * style is flattened), so it reflects shared values written after render.
 */
export function useAnimatedStyle(updater: () => StyleRecord | undefined): StyleRecord {
  return new Proxy<StyleRecord>(
    {},
    {
      get: (_target, prop) => (updater() || {})[prop as string],
      ownKeys: () => Reflect.ownKeys(updater() || {}),
      getOwnPropertyDescriptor: (_target, prop) => {
        const latest = updater() || {};
        return prop in latest
          ? { configurable: true, enumerable: true, value: latest[prop as string] }
          : undefined;
      },
    }
  );
}

/**
 * Like {@link useAnimatedStyle}: read lazily, so the props reflect shared
 * values written after render. `createAnimatedComponent` spreads them onto the
 * component it wraps.
 */
export function useAnimatedProps(updater: () => StyleRecord | undefined): StyleRecord {
  return useAnimatedStyle(updater);
}

/** A read-only shared value computed from others; re-read on every access. */
export function useDerivedValue<T>(updater: () => T): { readonly value: T; get(): T } {
  const latest = React.useRef(updater);
  latest.current = updater;
  const ref = React.useRef<{ readonly value: T; get(): T } | null>(null);
  if (ref.current === null) {
    ref.current = {
      get value() {
        return latest.current();
      },
      get: () => latest.current(),
    };
  }
  return ref.current;
}

/** A plain ref object; there is no UI thread to measure it from. */
export function useAnimatedRef<T>(): React.RefObject<T | null> {
  return React.useRef<T | null>(null);
}

/** A scroll handler that does nothing: no scroll events are produced in a test. */
export function useAnimatedScrollHandler(_handlers?: unknown, _dependencies?: React.DependencyList) {
  return (_event?: unknown): void => {};
}

/** Never runs: there are no frames in a test. */
export function useFrameCallback(_callback: (frame: unknown) => void, _autostart?: boolean) {
  return { setActive: (_active: boolean): void => {}, isActive: false, callbackId: 0 };
}

/**
 * Reanimated's own reduced-motion hook (the OS setting): `false`. plocks
 * components read `useReducedMotion` from @plocks/ui instead, which the
 * `reducedMotion` option of `renderWithPlocks` controls.
 */
export const useReducedMotion = (): boolean => false;

export function withTiming<T>(value: T, _config?: unknown, callback?: AnimationCallback): T {
  callback?.(true);
  return value;
}

export function withSpring<T>(value: T, _config?: unknown, callback?: AnimationCallback): T {
  callback?.(true);
  return value;
}

/** Ends where it stands: reports completion and returns 0 velocity travel. */
export function withDecay(_config?: unknown, callback?: AnimationCallback): number {
  callback?.(true);
  return 0;
}

export const withClamp = <T>(_config: unknown, value: T): T => value;
export const withDelay = <T>(_delay: number, value: T): T => value;
export const withRepeat = <T>(value: T): T => value;
export const withSequence = <T>(...values: T[]): T => values[0];
export const cancelAnimation = (_sharedValue?: unknown): void => {};

/** The first output value: animations are pinned to their start in tests. */
export const interpolate = (_value: number, _inputRange: readonly number[], outputRange: readonly number[]): number =>
  outputRange[0];
export const interpolateColor = (
  _value: number,
  _inputRange: readonly number[],
  outputRange: readonly string[]
): string => outputRange[0];

export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

/** `null`: nothing is laid out, as on a component that is not mounted yet. */
export const measure = (_animatedRef?: unknown): null => null;
export const scrollTo = (_animatedRef?: unknown, _x?: number, _y?: number, _animated?: boolean): void => {};

export const ReduceMotion = {
  System: 'system',
  Always: 'always',
  Never: 'never',
} as const;

export const Extrapolation = {
  CLAMP: 'clamp',
  EXTEND: 'extend',
  IDENTITY: 'identity',
} as const;

type EasingFunction = (t: number) => number;
const linear: EasingFunction = (t) => t;
const easingFactory = (..._args: unknown[]): EasingFunction => linear;

export const Easing = {
  linear,
  ease: linear,
  quad: linear,
  cubic: linear,
  bounce: linear,
  back: easingFactory,
  elastic: easingFactory,
  bezier: easingFactory,
  inOut: easingFactory,
  out: easingFactory,
  in: easingFactory,
};

/** No Worklets Babel plugin in native tests, so nothing is a worklet. */
export const isWorkletFunction = (_value: unknown): boolean => false;

export const runOnJS = <F>(fn: F): F => fn;
export const runOnUI = <F>(fn: F): F => fn;

/**
 * The wrapped component, with `animatedProps` (from {@link useAnimatedProps})
 * spread onto it, so what a test sees is what the animation ends at.
 */
export function createAnimatedComponent<P extends object>(component: React.ComponentType<P>) {
  const Component = component as React.ComponentType<Record<string, unknown>>;
  const AnimatedComponent = React.forwardRef<unknown, Record<string, unknown>>(function AnimatedComponent(
    { animatedProps, ...rest },
    ref
  ) {
    return React.createElement(Component, { ...rest, ...(animatedProps as StyleRecord | undefined), ref });
  });
  AnimatedComponent.displayName = `Animated(${component.displayName ?? component.name ?? 'Component'})`;
  return AnimatedComponent as unknown as React.ComponentType<P & { animatedProps?: Partial<P> }>;
}

/** A layout animation (`FadeIn`, `SlideOutDown`, `LinearTransition`, …): every modifier returns it. */
interface LayoutAnimation {
  (...args: unknown[]): LayoutAnimation;
  [modifier: string]: LayoutAnimation;
}

function layoutAnimation(): LayoutAnimation {
  const animation: LayoutAnimation = new Proxy((() => animation) as LayoutAnimation, {
    get: (_target, prop) => (prop === 'then' || prop === '$$typeof' ? undefined : animation),
    construct: () => animation,
  });
  return animation;
}

// Entering / exiting / layout animations do nothing in a test: the element is
// simply there, then gone.
export const FadeIn = layoutAnimation();
export const FadeInDown = layoutAnimation();
export const FadeInUp = layoutAnimation();
export const FadeInLeft = layoutAnimation();
export const FadeInRight = layoutAnimation();
export const FadeOut = layoutAnimation();
export const FadeOutDown = layoutAnimation();
export const FadeOutUp = layoutAnimation();
export const FadeOutLeft = layoutAnimation();
export const FadeOutRight = layoutAnimation();
export const SlideInDown = layoutAnimation();
export const SlideInUp = layoutAnimation();
export const SlideInLeft = layoutAnimation();
export const SlideInRight = layoutAnimation();
export const SlideOutDown = layoutAnimation();
export const SlideOutUp = layoutAnimation();
export const SlideOutLeft = layoutAnimation();
export const SlideOutRight = layoutAnimation();
export const ZoomIn = layoutAnimation();
export const ZoomOut = layoutAnimation();
export const LinearTransition = layoutAnimation();
export const Layout = layoutAnimation();

const Animated = {
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
  createAnimatedComponent,
};

export default Animated;
