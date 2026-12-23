/**
 * Jest setup for native tests of an app or package built with plocks.
 *
 *   // jest.config.js
 *   setupFilesAfterEnv: ['@plocks/test-utils/jest-setup']
 *
 * It replaces the native peers @plocks/ui loads with test doubles, makes host
 * views measurable, and keeps a stray animation frame from outliving a test.
 * Every mock is a published module under `@plocks/test-utils/mocks/*`; a test
 * that needs different behaviour calls `jest.mock` on the same module itself,
 * which wins over the mock installed here.
 */
import { installLayoutShim, resetLayout } from './native/measure';

function isInstalled(id: string): boolean {
  try {
    require.resolve(id);
    return true;
  } catch {
    return false;
  }
}

// --- requestAnimationFrame ---------------------------------------------------
// React Native's preset polyfills requestAnimationFrame as
// `setTimeout(() => callback(jest.now()), 0)`. Overlay focus, Animated and
// layout code schedule frames during a render; one still pending when a test
// ends fires after Jest has torn the environment down, and its `jest.now()`
// throws in whichever suite runs next. This version is cancelable, reads the
// clock with Date.now(), and drops every stray frame after each test.
const scheduledFrames = new Set<ReturnType<typeof setTimeout>>();
const host = globalThis as unknown as {
  requestAnimationFrame: (callback: (time: number) => void) => unknown;
  cancelAnimationFrame: (id: unknown) => void;
};
host.requestAnimationFrame = (callback) => {
  const id = setTimeout(() => {
    scheduledFrames.delete(id);
    callback(Date.now());
  }, 0);
  scheduledFrames.add(id);
  return id;
};
host.cancelAnimationFrame = (id) => {
  scheduledFrames.delete(id as ReturnType<typeof setTimeout>);
  clearTimeout(id as ReturnType<typeof setTimeout>);
};

// --- native peers ------------------------------------------------------------
// Reanimated: shared values that persist across renders, animations that
// finish at once. See mocks/reanimated.
jest.mock('react-native-reanimated', () => require('./mocks/reanimated'));

// Gesture handler reaches for its native module on import, and @plocks/ui
// loads it through ReorderableList even in an app that never renders one. It
// is mocked whether or not it is installed (react-native-draggable-flatlist,
// a dependency of @plocks/ui, requires it by name).
if (isInstalled('react-native-gesture-handler')) {
  jest.mock('react-native-gesture-handler', () => require('./mocks/gesture-handler'));
} else {
  jest.mock('react-native-gesture-handler', () => require('./mocks/gesture-handler'), { virtual: true });
}

// --- optional native modules -------------------------------------------------
// @plocks/ui looks these up at run time and falls back when one is missing.
// When one is installed it gets a test double, so a component takes the same
// path here as in the app without calling into native code.
if (isInstalled('expo-haptics')) {
  jest.mock('expo-haptics', () => require('./mocks/expo-haptics'));
}
if (isInstalled('expo-linear-gradient')) {
  jest.mock('expo-linear-gradient', () => require('./mocks/expo-linear-gradient'));
}
if (isInstalled('expo-clipboard')) {
  jest.mock('expo-clipboard', () => require('./mocks/expo-clipboard'));
}
if (isInstalled('@react-native-masked-view/masked-view')) {
  jest.mock('@react-native-masked-view/masked-view', () => require('./mocks/masked-view'));
}
if (isInstalled('@react-native-async-storage/async-storage/jest/async-storage-mock')) {
  jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
  );
}

// --- layout ------------------------------------------------------------------
// Before each test rather than once: `resetMocks` / `restoreMocks` in a Jest
// config would otherwise strip the implementations after the first test.
beforeEach(() => {
  installLayoutShim();
});

afterEach(() => {
  scheduledFrames.forEach((id) => clearTimeout(id));
  scheduledFrames.clear();
  resetLayout();
});
