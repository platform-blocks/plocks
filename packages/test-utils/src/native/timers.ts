import { act } from '@testing-library/react-native';

import { createTimerHelpers } from '../shared/timers';
import type { ActLike } from '../shared/timers';

const helpers = createTimerHelpers(act as unknown as ActLike);

/**
 * Moves the Jest fake clock forward by `ms`, in small steps, each inside
 * `act`. Stepping matters: a timer or animation frame scheduled by one step's
 * re-render only runs if a later step reaches it, which one large
 * `jest.advanceTimersByTime` does not do. Requires fake timers.
 *
 * ```tsx
 * enableFakeTimers();
 * await advanceTimers(4000); // a toast with autoHide: 2000 is gone
 * ```
 */
export const advanceTimers = helpers.advanceTimers;

/**
 * Lets pending work finish: measurements, positioning, effects, short timers.
 * Under fake timers it advances the clock by `ms` (default 150); under real
 * timers it waits that long. Call it after anything that opens or closes an
 * overlay by hand; the helpers in this package already do.
 *
 * ```tsx
 * fireEvent.press(screen.getByRole('button', { name: 'Filters' }));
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
