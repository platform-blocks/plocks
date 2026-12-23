import { act, fireEvent } from '@testing-library/react-native';
import type { ReactTestInstance } from 'react-test-renderer';

import { completeRect, sharedState } from '../shared/state';
import type { TestRect } from '../shared/types';

/** The component instance behind a host element: what `measure` is called on. */
function measurableInstance(element: ReactTestInstance): object | null {
  let node: ReactTestInstance | null = element;
  for (let depth = 0; node && depth < 4; depth += 1) {
    const instance = node.instance as { measure?: unknown } | null;
    if (instance && typeof instance.measure === 'function') return instance;
    node = node.parent;
  }
  return null;
}

/** Gives one element its own measured box (missing fields come from the default box). */
export function setElementRect(element: ReactTestInstance, rect: Partial<TestRect>): void {
  const instance = measurableInstance(element);
  if (instance) sharedState().rects.set(instance, completeRect(rect));
}

/**
 * Fires `onLayout` on an element with the given box, and makes the element
 * measure as that box from then on. Nothing lays out in a test, so components
 * that size themselves from `onLayout` (Slider, Tabs, Carousel, AppShell) keep
 * their unmeasured state until a test does this.
 *
 * ```tsx
 * await fireLayout(screen.getByTestId('rail'), { width: 300, height: 24 });
 * ```
 */
export async function fireLayout(element: ReactTestInstance, rect: Partial<TestRect> = {}): Promise<void> {
  const layout = completeRect(rect);
  setElementRect(element, layout);
  await act(async () => {
    fireEvent(element, 'layout', { nativeEvent: { layout } });
  });
}
