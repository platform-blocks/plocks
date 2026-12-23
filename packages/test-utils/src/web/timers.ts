import { act } from '@testing-library/react';

import { createTimerHelpers } from '../shared/timers';
import type { ActLike } from '../shared/timers';

const helpers = createTimerHelpers(act as unknown as ActLike);

/**
 * Moves the Jest fake clock forward by `ms`, in small steps, each inside
 * `act`. Stepping matters on web, where Reanimated runs for real: an exit
 * animation starts in the re-render a timer causes, and its frames only run if
 * a later step reaches them. One large `jest.advanceTimersByTime` fires the
 * timer and stops, leaving the toast or overlay on screen. Requires fake timers.
 *
 * ```tsx
 * enableFakeTimers();
 * await advanceTimers(4000); // a toast with autoHide: 2000 is gone
 * ```
 */
export const advanceTimers = helpers.advanceTimers;

/**
 * Lets pending work finish: positioning, effects, focus moves, short
 * transitions. Under fake timers it advances the clock by `ms` (default 150);
 * under real timers it waits that long. Call it after anything that opens or
 * closes an overlay by hand; the helpers in this package already do.
 *
 * ```tsx
 * fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
 * await settle();
 * ```
 */
export const settle = helpers.settle;

/**
 * `jest.useFakeTimers()`; pair it with {@link restoreRealTimers}.
 *
 * ```tsx
 * beforeEach(() => enableFakeTimers());
 * afterEach(() => restoreRealTimers());
 * ```
 */
export const enableFakeTimers = helpers.enableFakeTimers;

/**
 * Runs the timers still pending inside `act`, then `jest.useRealTimers()`.
 * Skipping the first half leaves a timer to fire after the test, outside
 * `act`. Does nothing when fake timers are not installed.
 *
 * ```tsx
 * afterEach(() => restoreRealTimers());
 * ```
 */
export const restoreRealTimers = helpers.restoreRealTimers;
