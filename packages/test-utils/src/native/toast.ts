import { waitFor } from '@testing-library/react-native';

import { createWaitForToastToHide } from '../shared/toast';
import { queryToast } from './overlays';
import { advanceTimers } from './timers';
import type { TextMatch } from './tree';

/**
 * Waits until a toast has left the screen: its `autoHide` time, then its exit
 * transition. Under fake timers it advances the clock step by step until the
 * toast is gone; under real timers it waits. Resolves with the time advanced
 * (0 under real timers); throws if the toast is still there at `timeout`
 * (default 10000).
 *
 * ```tsx
 * enableFakeTimers();
 * fireEvent.press(screen.getByRole('button', { name: 'Save' }));
 * await waitForToastToHide('Saved');
 * ```
 */
export const waitForToastToHide = createWaitForToastToHide<TextMatch>({
  isOnScreen: (name) => queryToast(name) !== null,
  advanceTimers,
  waitFor,
});
