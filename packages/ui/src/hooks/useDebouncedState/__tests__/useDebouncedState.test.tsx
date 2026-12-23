import { act, renderHook } from '@testing-library/react-native';

import { useDebouncedState } from '../useDebouncedState';

describe('useDebouncedState', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('applies the last value once calls stop for the wait', () => {
    const { result } = renderHook(() => useDebouncedState('a', 200));
    expect(result.current[0]).toBe('a');

    act(() => result.current[1]('b'));
    act(() => jest.advanceTimersByTime(150));
    act(() => result.current[1]('c'));
    act(() => jest.advanceTimersByTime(199));
    expect(result.current[0]).toBe('a');
    act(() => jest.advanceTimersByTime(1));
    expect(result.current[0]).toBe('c');
  });

  it('accepts a lazy initial value and an updater function', () => {
    const { result } = renderHook(() => useDebouncedState(() => 1, 100));
    act(() => result.current[1]((n) => n + 1));
    act(() => jest.advanceTimersByTime(100));
    expect(result.current[0]).toBe(2);
  });

  it('with leading, applies the first call immediately and debounces the rest', () => {
    const { result } = renderHook(() => useDebouncedState('a', 200, { leading: true }));

    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('b');

    act(() => result.current[1]('c'));
    act(() => result.current[1]('d'));
    expect(result.current[0]).toBe('b');
    act(() => jest.advanceTimersByTime(200));
    expect(result.current[0]).toBe('d');

    // After a quiet period the next call leads again.
    act(() => result.current[1]('e'));
    expect(result.current[0]).toBe('e');
    act(() => jest.advanceTimersByTime(200));
    act(() => result.current[1]('f'));
    expect(result.current[0]).toBe('f');
  });

  it('keeps a stable setter and drops a pending update on unmount', () => {
    const { result, rerender, unmount } = renderHook(() => useDebouncedState('a', 200));
    const setValue = result.current[1];
    rerender({});
    expect(result.current[1]).toBe(setValue);

    act(() => setValue('b'));
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});
