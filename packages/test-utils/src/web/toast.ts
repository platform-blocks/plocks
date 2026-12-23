import { waitFor } from '@testing-library/react';

import { createWaitForToastToHide } from '../shared/toast';
import { queryToast } from './overlays';
import type { TextMatch } from './overlays';
import { advanceTimers } from './timers';

/**
 * Waits until a toast has left the screen: its `autoHide` time, then its exit
 * animation, which on web really runs. Under fake timers it advances the
 * clock step by step until the toast is gone — the case a single
 * `jest.advanceTimersByTime` gets wrong; under real timers it waits. Resolves
 * with the time advanced (0 under real timers); throws if the toast is still
 * there at `timeout` (default 10000).
 *
 * ```tsx
 * enableFakeTimers();
 * fireEvent.click(screen.getByRole('button', { name: 'Save' }));
 * await waitForToastToHide('Saved');
 * ```
 */
export const waitForToastToHide = createWaitForToastToHide<TextMatch>({
  isOnScreen: (name) => queryToast(name) !== null,
  advanceTimers,
  waitFor,
});
