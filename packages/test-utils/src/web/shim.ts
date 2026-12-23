// No Testing Library import here: the setup module loads this file.
import { completeRect, DEFAULT_RECT, sharedState } from '../shared/state';
import type { TestRect } from '../shared/types';

type ObserverCallback = (entries: unknown[], observer: unknown) => void;

interface ObserverRecord {
  callback: ObserverCallback;
  targets: Set<Element>;
  observer: unknown;
}

interface WebObservers {
  resize: Set<ObserverRecord>;
  intersection: Set<ObserverRecord>;
}

const OBSERVERS_KEY = '__PLOCKS_TEST_UTILS_OBSERVERS__';

/** Every live ResizeObserver / IntersectionObserver made by the shims. */
export function observers(): WebObservers {
  const host = globalThis as unknown as Record<string, WebObservers | undefined>;
  let registry = host[OBSERVERS_KEY];
  if (!registry) {
    registry = { resize: new Set(), intersection: new Set() };
    host[OBSERVERS_KEY] = registry;
  }
  return registry;
}

function rectOf(element: Element): TestRect | null {
  const state = sharedState();
  return state.rects.get(element) ?? state.defaultRect;
}

export function toDOMRect(rect: TestRect): DOMRect {
  const { x, y, width, height } = rect;
  const box = { x, y, width, height, top: y, left: x, right: x + width, bottom: y + height };
  return { ...box, toJSON: () => box } as DOMRect;
}

const OFFSET_PROPS = {
  offsetWidth: 'width',
  offsetHeight: 'height',
  offsetLeft: 'x',
  offsetTop: 'y',
  clientWidth: 'width',
  clientHeight: 'height',
} as const;

/**
 * Gives elements a size. jsdom lays nothing out — every element measures
 * 0×0 at the origin — and an overlay that positions itself from its anchor's
 * box (Popover, Menu, Tooltip, Select, AutoComplete) treats an empty box as
 * "not measurable yet" and stays closed. With the shim,
 * `getBoundingClientRect()` and the `offset*` / `client*` sizes report the
 * default box ({@link setDefaultRect}) or the box a test gave the element
 * (`setElementRect`, `fireLayout`).
 *
 * `@plocks/test-utils/jest-setup-web` installs it. Returns a function that
 * restores jsdom's own behaviour.
 */
export function installLayoutShim(): () => void {
  const state = sharedState();
  if (state.uninstallLayout) return state.uninstallLayout;
  if (typeof Element === 'undefined' || typeof HTMLElement === 'undefined') return () => {};

  const originalRect = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function getBoundingClientRect(this: Element): DOMRect {
    const rect = rectOf(this);
    return rect ? toDOMRect(rect) : originalRect.call(this);
  };

  const originals = new Map<string, PropertyDescriptor | undefined>();
  (Object.keys(OFFSET_PROPS) as Array<keyof typeof OFFSET_PROPS>).forEach((prop) => {
    // jsdom defines offset* on HTMLElement and client* on Element.
    const owner = prop.startsWith('offset') ? HTMLElement.prototype : Element.prototype;
    const original = Object.getOwnPropertyDescriptor(owner, prop);
    originals.set(prop, original);
    Object.defineProperty(owner, prop, {
      configurable: true,
      get(this: Element) {
        const rect = rectOf(this);
        if (rect) return rect[OFFSET_PROPS[prop]];
        return original?.get ? original.get.call(this) : 0;
      },
    });
  });

  const uninstall = () => {
    Element.prototype.getBoundingClientRect = originalRect;
    originals.forEach((descriptor, prop) => {
      const owner = prop.startsWith('offset') ? HTMLElement.prototype : Element.prototype;
      if (descriptor) Object.defineProperty(owner, prop, descriptor);
      else delete (owner as unknown as Record<string, unknown>)[prop];
    });
    state.uninstallLayout = null;
  };
  state.uninstallLayout = uninstall;
  return uninstall;
}

/**
 * The box every element measures as. Pass `null` for jsdom's own behaviour
 * (0×0), e.g. to test an overlay with an unmeasurable anchor. Reset to 320×40
 * at the origin after each test.
 */
export function setDefaultRect(rect: Partial<TestRect> | null): void {
  sharedState().defaultRect = rect === null ? null : { ...DEFAULT_RECT, ...rect };
}

/** Gives one element its own box (missing fields come from the default box). */
export function setElementRect(element: Element, rect: Partial<TestRect>): void {
  sharedState().rects.set(element, completeRect(rect));
}

/** Back to the default box and no forced media queries. The web setup module runs it after each test. */
export function resetLayout(): void {
  const state = sharedState();
  state.defaultRect = DEFAULT_RECT;
  state.mediaQueries.clear();
}
