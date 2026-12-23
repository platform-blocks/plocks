/**
 * Jest setup for web DOM tests (react-native-web in jsdom) of an app or
 * package built with plocks.
 *
 *   // jest.web.config.js
 *   setupFilesAfterEnv: ['@plocks/test-utils/jest-setup-web']
 *
 * jsdom is a DOM without a browser around it: no layout, no media queries, no
 * observers. This fills in the parts plocks components reach for, each one
 * controllable from a test through `@plocks/test-utils/web` (`setDefaultRect`,
 * `fireLayout`, `setMediaQuery`, `fireIntersection`). Reanimated is not mocked
 * here: on web it runs for real.
 */
import { installLayoutShim, observers, resetLayout } from './web/shim';
import { sharedState } from './shared/state';

type Listener = (event: { matches: boolean; media: string }) => void;

// React Native code (Reanimated, react-native-web, @plocks/ui) reads the
// `__DEV__` global at import time. React Native's Jest preset defines it; a
// jsdom project has no preset to do so.
const globals = globalThis as unknown as { __DEV__?: boolean };
if (typeof globals.__DEV__ === 'undefined') globals.__DEV__ = true;

if (typeof window !== 'undefined') {
  // --- matchMedia ------------------------------------------------------------
  // Reduced motion, the colour scheme and the responsive hooks read it.
  window.matchMedia = ((query: string) => {
    const state = sharedState();
    const listeners = new Set<Listener>();
    const list = {
      media: query,
      onchange: null as Listener | null,
      get matches() {
        return state.mediaQueries.get(query) ?? false;
      },
      addEventListener: (_type: string, listener: Listener) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: Listener) => {
        listeners.delete(listener);
      },
      // The deprecated pair, still used by older libraries.
      addListener: (listener: Listener) => {
        listeners.add(listener);
      },
      removeListener: (listener: Listener) => {
        listeners.delete(listener);
      },
      dispatchEvent: () => false,
    };
    state.mediaListeners.add((changed) => {
      if (changed !== query) return;
      const event = { matches: list.matches, media: query };
      list.onchange?.(event);
      listeners.forEach((listener) => listener(event));
    });
    return list;
  }) as unknown as typeof window.matchMedia;

  // --- ResizeObserver / IntersectionObserver ---------------------------------
  // react-native-web delivers onLayout through ResizeObserver. Nothing resizes
  // in jsdom, so these only record who is watching what; `fireLayout` and
  // `fireIntersection` call the callbacks.
  const observerClass = (kind: 'resize' | 'intersection') =>
    class TestObserver {
      private record = {
        callback: (() => {}) as (entries: unknown[], observer: unknown) => void,
        targets: new Set<Element>(),
        observer: this as unknown,
      };
      readonly root = null;
      readonly rootMargin = '0px';
      readonly thresholds = [0];
      constructor(callback: (entries: unknown[], observer: unknown) => void) {
        this.record.callback = callback;
        observers()[kind].add(this.record);
      }
      observe(target: Element) {
        this.record.targets.add(target);
      }
      unobserve(target: Element) {
        this.record.targets.delete(target);
      }
      disconnect() {
        this.record.targets.clear();
      }
      takeRecords() {
        return [];
      }
    };
  const host = window as unknown as Record<string, unknown>;
  host.ResizeObserver = observerClass('resize');
  host.IntersectionObserver = observerClass('intersection');
  (globalThis as unknown as Record<string, unknown>).ResizeObserver = host.ResizeObserver;
  (globalThis as unknown as Record<string, unknown>).IntersectionObserver = host.IntersectionObserver;

  // --- scrolling -------------------------------------------------------------
  // jsdom has no scrollIntoView and logs "Not implemented" for the scrollTo
  // family; keyboard navigation in lists and menus calls them.
  const noop = () => {};
  window.scrollTo = noop as typeof window.scrollTo;
  window.scrollBy = noop as typeof window.scrollBy;
  if (typeof Element !== 'undefined') {
    const proto = Element.prototype as unknown as Record<string, unknown>;
    if (typeof proto.scrollIntoView !== 'function') proto.scrollIntoView = noop;
    if (typeof proto.scrollTo !== 'function') proto.scrollTo = noop;
    if (typeof proto.scrollBy !== 'function') proto.scrollBy = noop;
  }

  // --- layout ----------------------------------------------------------------
  installLayoutShim();

  afterEach(() => {
    resetLayout();
    // The live region @plocks/ui announces through outlives the tree that
    // announced; drop it so one test's message is not in the next test's DOM.
    document.querySelectorAll('[data-plocks-announcer]').forEach((node) => node.remove());
    // A right-to-left render marks <html>; do not leave it for the next test.
    document.documentElement.removeAttribute('dir');
  });
}
