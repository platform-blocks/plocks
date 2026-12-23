import { act, renderHook } from '@testing-library/react-native';

import { useThrottledCallback } from '../useThrottledCallback';

describe('useThrottledCallback', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs the first call immediately', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottledCallback(fn, 200));
    act(() => result.current('a'));
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a');
  });

  it('collapses calls inside the window into one trailing call with the latest args', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottledCallback(fn, 200));
    act(() => {
      result.current('a');
      result.current('b');
      result.current('c');
    });
    expect(fn).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(199));
    expect(fn).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(1));
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('c');
  });

  it('makes no trailing call when nothing was called inside the window', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottledCallback(fn, 200));
    act(() => result.current('a'));
    act(() => jest.advanceTimersByTime(1000));
    expect(fn).toHaveBeenCalledTimes(1);

    act(() => result.current('b'));
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('calls at most once per window under a steady stream', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottledCallback(fn, 200));
    for (let i = 0; i < 20; i += 1) {
      act(() => result.current(i));
      act(() => jest.advanceTimersByTime(50));
    }
    // 1000ms of calls with a 200ms window: the leading call plus one per window.
    expect(fn).toHaveBeenCalledTimes(6);
  });

  it('cancel() drops the trailing call and lets the next call lead', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottledCallback(fn, 200));
    act(() => {
      result.current('a');
      result.current('b');
      result.current.cancel();
    });
    act(() => jest.advanceTimersByTime(500));
    expect(fn).toHaveBeenCalledTimes(1);

    act(() => {
      result.current('c');
      result.current.cancel();
      result.current('d');
    });
    expect(fn).toHaveBeenLastCalledWith('d');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('flush() runs the trailing call now, and is a no-op with nothing pending', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottledCallback(fn, 200));
    act(() => result.current.flush());
    expect(fn).not.toHaveBeenCalled();

    act(() => {
      result.current('a');
      result.current('b');
      result.current.flush();
    });
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('b');
    act(() => jest.advanceTimersByTime(500));
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('reads the latest callback without recreating the wrapper, and cancels on unmount', () => {
    const calls: string[] = [];
    const { result, rerender, unmount } = renderHook(
      ({ tag }: { tag: string }) => useThrottledCallback((arg: string) => calls.push(`${tag}:${arg}`), 200),
      { initialProps: { tag: 'v1' } },
    );
    const wrapper = result.current;
    act(() => {
      wrapper('first');
      wrapper('second');
    });
    rerender({ tag: 'v2' });
    expect(result.current).toBe(wrapper);
    act(() => jest.advanceTimersByTime(200));
    expect(calls).toEqual(['v1:first', 'v2:second']);

    act(() => jest.advanceTimersByTime(200));
    act(() => {
      wrapper('third');
      wrapper('fourth');
    });
    unmount();
    act(() => jest.advanceTimersByTime(500));
    expect(calls).toEqual(['v1:first', 'v2:second', 'v2:third']);
  });
});
