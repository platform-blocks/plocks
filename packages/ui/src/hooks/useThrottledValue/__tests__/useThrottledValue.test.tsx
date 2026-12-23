import { act, renderHook } from '@testing-library/react-native';

import { useThrottledValue } from '../useThrottledValue';

describe('useThrottledValue', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  function setup<T>(initial: T) {
    return renderHook(({ value }: { value: T }) => useThrottledValue(value, 200), {
      initialProps: { value: initial },
    });
  }

  it('returns the initial value and applies the first change immediately', () => {
    const { result, rerender } = setup('a');
    expect(result.current).toBe('a');
    rerender({ value: 'b' });
    expect(result.current).toBe('b');
  });

  it('holds changes inside the window and then applies the latest', () => {
    const { result, rerender } = setup('a');
    rerender({ value: 'b' });
    rerender({ value: 'c' });
    rerender({ value: 'd' });
    expect(result.current).toBe('b');

    act(() => jest.advanceTimersByTime(199));
    expect(result.current).toBe('b');
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('d');
  });

  it('applies a change immediately again after a quiet window', () => {
    const { result, rerender } = setup(1);
    rerender({ value: 2 });
    act(() => jest.advanceTimersByTime(200));
    rerender({ value: 3 });
    expect(result.current).toBe(3);
  });

  it('stores a function value instead of calling it', () => {
    const first = () => 'first';
    const second = () => 'second';
    const { result, rerender } = setup(first);
    rerender({ value: second });
    expect(result.current).toBe(second);
  });

  it('leaves no timer behind on unmount', () => {
    const { rerender, unmount } = setup('a');
    rerender({ value: 'b' });
    rerender({ value: 'c' });
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});
