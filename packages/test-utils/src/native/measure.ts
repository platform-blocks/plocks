// No Testing Library import here: the setup module loads this file, and an app
// may run it with react-test-renderer alone.
import { DEFAULT_RECT, sharedState } from '../shared/state';
import type { TestRect } from '../shared/types';

type MeasureCallback = (x: number, y: number, width: number, height: number, pageX: number, pageY: number) => void;
type MeasureInWindowCallback = (x: number, y: number, width: number, height: number) => void;
type MeasureLayoutCallback = (left: number, top: number, width: number, height: number) => void;

interface NativeMethodMocks {
  measure: jest.Mock;
  measureInWindow: jest.Mock;
  measureLayout: jest.Mock;
}

/** React Native's shared mock of a host component's native methods (the Jest preset's). */
function loadNativeMethodMocks(): NativeMethodMocks | null {
  // React Native 0.81+ ships its Jest preset as @react-native/jest-preset;
  // before that the same file lived in react-native/jest.
  const candidates = ['@react-native/jest-preset/jest/MockNativeMethods', 'react-native/jest/MockNativeMethods'];
  for (const id of candidates) {
    try {
      const loaded = jest.requireActual(id) as { default?: NativeMethodMocks } & Partial<NativeMethodMocks>;
      const methods = loaded.default ?? (loaded as NativeMethodMocks);
      if (methods && jest.isMockFunction(methods.measure)) return methods;
    } catch {
      // Not this layout of React Native; try the next.
    }
  }
  return null;
}

function rectOf(instance: unknown): TestRect | null {
  const state = sharedState();
  const own = typeof instance === 'object' && instance !== null ? state.rects.get(instance) : undefined;
  return own ?? state.defaultRect;
}

/**
 * Makes `measure`, `measureInWindow` and `measureLayout` answer. React Native's
 * Jest preset mocks them as functions that never call back, so anything that
 * positions itself from a measurement — Popover, Menu, Tooltip, an anchored
 * Select — waits forever and stays closed. With the shim every host view
 * measures as the default box ({@link setDefaultRect}) or the box a test gave it
 * (`setElementRect`, `fireLayout`).
 *
 * `@plocks/test-utils/jest-setup` installs it before each test. Returns `false`
 * when React Native's mocks can't be found (a custom preset).
 */
export function installLayoutShim(): boolean {
  const methods = loadNativeMethodMocks();
  if (!methods) return false;

  methods.measure.mockImplementation(function measure(this: unknown, callback?: MeasureCallback) {
    const rect = rectOf(this);
    if (rect) callback?.(rect.x, rect.y, rect.width, rect.height, rect.x, rect.y);
  });
  methods.measureInWindow.mockImplementation(function measureInWindow(this: unknown, callback?: MeasureInWindowCallback) {
    const rect = rectOf(this);
    if (rect) callback?.(rect.x, rect.y, rect.width, rect.height);
  });
  methods.measureLayout.mockImplementation(function measureLayout(
    this: unknown,
    _relativeTo: unknown,
    onSuccess?: MeasureLayoutCallback
  ) {
    const rect = rectOf(this);
    if (rect) onSuccess?.(rect.x, rect.y, rect.width, rect.height);
  });
  return true;
}

/**
 * The box every element measures as. Pass `null` to make elements unmeasurable
 * again (React Native's Jest default), e.g. to test an overlay's fallback.
 * Reset to 320×40 at the origin after each test.
 */
export function setDefaultRect(rect: Partial<TestRect> | null): void {
  sharedState().defaultRect = rect === null ? null : { ...DEFAULT_RECT, ...rect };
}

/** Back to the default box. `@plocks/test-utils/jest-setup` runs it after each test. */
export function resetLayout(): void {
  sharedState().defaultRect = DEFAULT_RECT;
}
