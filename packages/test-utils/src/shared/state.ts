import type { TestRect } from './types';

/** The box every element measures as until a test gives it one of its own. */
export const DEFAULT_RECT: TestRect = { x: 0, y: 0, width: 320, height: 40 };

/**
 * State shared between the setup module and the helpers. It lives on the
 * global object rather than in this module so that `jest.resetModules()` (which
 * gives a test a second copy of every module) cannot split it in two.
 */
export interface SharedTestState {
  /** `null`: elements are not measurable (the environment's own behaviour). */
  defaultRect: TestRect | null;
  /** Boxes set for single elements (class instances on native, DOM elements on web). */
  rects: WeakMap<object, TestRect>;
  /** Restores what the layout shim replaced; set while it is installed. */
  uninstallLayout: (() => void) | null;
  /** Media queries a web test forced to match (or not). */
  mediaQueries: Map<string, boolean>;
  /** Live `matchMedia` results, told when a forced query changes. */
  mediaListeners: Set<(query: string) => void>;
}

const KEY = '__PLOCKS_TEST_UTILS__';

export function sharedState(): SharedTestState {
  const host = globalThis as unknown as Record<string, SharedTestState | undefined>;
  let state = host[KEY];
  if (!state) {
    state = {
      defaultRect: DEFAULT_RECT,
      rects: new WeakMap(),
      uninstallLayout: null,
      mediaQueries: new Map(),
      mediaListeners: new Set(),
    };
    host[KEY] = state;
  }
  return state;
}

/** A complete rect from a partial one, on top of the default box. */
export function completeRect(rect: Partial<TestRect> | undefined): TestRect {
  return { ...(sharedState().defaultRect ?? DEFAULT_RECT), ...rect };
}
