import { act, renderHook } from '@testing-library/react-native';

import { useThrottledState } from '../useThrottledState';

describe('useThrottledState', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('applies the first update immediately and the last one at the end of the window', () => {
    const { result } = renderHook(() => useThrottledState(0, 200));
    expect(result.current[0]).toBe(0);

    act(() => result.current[1](1));
    expect(result.current[0]).toBe(1);

    act(() => {
      result.current[1](2);
      result.current[1](3);
    });
    expect(result.current[0]).toBe(1);
    act(() => jest.advanceTimersByTime(200));
    expect(result.current[0]).toBe(3);
  });

  it('accepts a lazy initial value and an updater function', () => {
    const { result } = renderHook(() => useThrottledState(() => 10, 200));
    act(() => result.current[1]((n) => n + 1));
    expect(result.current[0]).toBe(11);
  });

  it('exposes cancel and flush on a stable setter', () => {
    const { result, rerender } = renderHook(() => useThrottledState('a', 200));
    const setValue = result.current[1];
    rerender({});
    expect(result.current[1]).toBe(setValue);

    act(() => {
      setValue('b');
      setValue('c');
      setValue.flush();
    });
    expect(result.current[0]).toBe('c');

    act(() => {
      setValue('d');
      setValue.cancel();
    });
    act(() => jest.advanceTimersByTime(500));
    expect(result.current[0]).toBe('c');
  });
});
