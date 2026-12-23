/**
 * The react-native-gesture-handler stand-in for native tests. The setup module
 * (`@plocks/test-utils/jest-setup`) installs it for every test file; to install
 * it by hand:
 *
 *   jest.mock('react-native-gesture-handler', () => require('@plocks/test-utils/mocks/gesture-handler'));
 *
 * The real package reaches for its native module as soon as it is imported,
 * which a Jest environment does not have, and `@plocks/ui` loads it through
 * `ReorderableList` (react-native-draggable-flatlist) and `Toast`.
 *
 * Every handler component and button renders as a plain `View` (lists and
 * inputs as their React Native counterparts). `Gesture.*()` returns a chainable
 * builder that records the callbacks it is given, and `GestureDetector` renders
 * its children untouched; no gesture is ever recognized, so a test drives the
 * behaviour behind a gesture through the component's props or callbacks.
 */
import React from 'react';
import { FlatList, ScrollView, Switch, TextInput, View } from 'react-native';

type GestureCallback = (...args: unknown[]) => void;

/** A recorded gesture: the type it was built as and the callbacks attached to it. */
export interface MockGesture {
  /** `'Pan'`, `'Tap'`, … or `'Race'` / `'Simultaneous'` / `'Exclusive'` for a composition. */
  readonly type: string;
  /** Callbacks by builder method name (`onUpdate`, `onEnd`, …). */
  readonly handlers: Record<string, GestureCallback>;
  /** Configuration by builder method name (`enabled`, `minDistance`, …). */
  readonly config: Record<string, unknown[]>;
  /** The gestures a composition was built from. */
  readonly gestures: MockGesture[];
  [method: string]: unknown;
}

function createGesture(type: string, gestures: MockGesture[] = []): MockGesture {
  const handlers: Record<string, GestureCallback> = {};
  const config: Record<string, unknown[]> = {};
  const base = { type, handlers, config, gestures };
  const gesture: MockGesture = new Proxy(base as MockGesture, {
    get(target, prop) {
      if (typeof prop !== 'string' || prop in target) return Reflect.get(target, prop);
      // Not a thenable, not a React element.
      if (prop === 'then' || prop === '$$typeof') return undefined;
      return (...args: unknown[]) => {
        if (/^on[A-Z]/.test(prop) && typeof args[0] === 'function') {
          handlers[prop] = args[0] as GestureCallback;
        } else {
          config[prop] = args;
        }
        return gesture;
      };
    },
  });
  return gesture;
}

const gestureType = (type: string) => () => createGesture(type);
const composition =
  (type: string) =>
  (...gestures: MockGesture[]) =>
    createGesture(type, gestures);

/** Gesture builders; each call returns a {@link MockGesture}. */
export const Gesture = {
  Pan: gestureType('Pan'),
  Tap: gestureType('Tap'),
  LongPress: gestureType('LongPress'),
  Fling: gestureType('Fling'),
  Pinch: gestureType('Pinch'),
  Rotation: gestureType('Rotation'),
  Hover: gestureType('Hover'),
  Native: gestureType('Native'),
  Manual: gestureType('Manual'),
  ForceTouch: gestureType('ForceTouch'),
  Race: composition('Race'),
  Simultaneous: composition('Simultaneous'),
  Exclusive: composition('Exclusive'),
};

/** Renders its children; the gesture is never recognized. */
export function GestureDetector({ children }: { gesture?: unknown; children?: React.ReactNode }) {
  return React.createElement(React.Fragment, null, children);
}

export const GestureHandlerRootView = View;

/** Returns the component unchanged. */
export function gestureHandlerRootHOC<C>(component: C): C {
  return component;
}

/** The real package's handler states. */
export const State = {
  UNDETERMINED: 0,
  FAILED: 1,
  BEGAN: 2,
  CANCELLED: 3,
  ACTIVE: 4,
  END: 5,
} as const;

/** The real package's direction flags. */
export const Directions = {
  RIGHT: 1,
  LEFT: 2,
  UP: 4,
  DOWN: 8,
} as const;

export const NativeViewGestureHandler = View;
export const TapGestureHandler = View;
export const FlingGestureHandler = View;
export const ForceTouchGestureHandler = View;
export const LongPressGestureHandler = View;
export const PanGestureHandler = View;
export const PinchGestureHandler = View;
export const RotationGestureHandler = View;

export const RawButton = View;
export const BaseButton = View;
export const RectButton = View;
export const BorderlessButton = View;
export const TouchableOpacity = View;
export const TouchableHighlight = View;
export const TouchableWithoutFeedback = View;
export const TouchableNativeFeedback = View;
export const Pressable = View;

export const Swipeable = View;
export const DrawerLayout = View;
export const DrawerLayoutAndroid = View;

export { FlatList, ScrollView, Switch, TextInput };

/** Returns the component unchanged. */
export function createNativeWrapper<C>(component: C): C {
  return component;
}
