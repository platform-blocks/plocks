import { renderHook } from '@testing-library/react-native';

import { useFocusReturn } from '../useFocusReturn';

describe('useFocusReturn (native)', () => {
  it('is a no-op that returns a stable function', () => {
    const { result, rerender, unmount } = renderHook(
      ({ opened }: { opened: boolean }) => useFocusReturn({ opened }),
      { initialProps: { opened: false } },
    );
    const returnFocus = result.current;
    rerender({ opened: true });
    rerender({ opened: false });
    expect(result.current).toBe(returnFocus);
    expect(() => returnFocus()).not.toThrow();
    expect(() => unmount()).not.toThrow();
  });
});
