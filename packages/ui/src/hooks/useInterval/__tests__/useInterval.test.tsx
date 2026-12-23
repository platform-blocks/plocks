import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react-native';

import { useInterval } from '../useInterval';

describe('useInterval', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is stopped until start() and then calls fn every interval', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useInterval(fn, 100));

    expect(result.current.active).toBe(false);
    act(() => jest.advanceTimersByTime(500));
    expect(fn).not.toHaveBeenCalled();

    act(() => result.current.start());
    expect(result.current.active).toBe(true);
    act(() => jest.advanceTimersByTime(350));
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('stop() and toggle() control the interval', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useInterval(fn, 100));

    act(() => result.current.toggle());
    act(() => jest.advanceTimersByTime(200));
    expect(fn).toHaveBeenCalledTimes(2);

    act(() => result.current.toggle());
    expect(result.current.active).toBe(false);
    act(() => jest.advanceTimersByTime(500));
    expect(fn).toHaveBeenCalledTimes(2);

    act(() => result.current.start());
    act(() => result.current.stop());
    act(() => jest.advanceTimersByTime(500));
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('does not stack timers when start() is called twice', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useInterval(fn, 100));
    act(() => {
      result.current.start();
      result.current.start();
    });
    act(() => jest.advanceTimersByTime(100));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('starts on mount with autoInvoke, once under Strict Mode', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useInterval(fn, 100, { autoInvoke: true }), { wrapper: StrictMode });
    expect(result.current.active).toBe(true);
    act(() => jest.advanceTimersByTime(300));
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('calls the latest fn without restarting, with stable controls', () => {
    const first = jest.fn();
    const second = jest.fn();
    const { result, rerender } = renderHook(({ fn }: { fn: () => void }) => useInterval(fn, 100), {
      initialProps: { fn: first },
    });
    const { start, stop, toggle } = result.current;

    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(50));
    rerender({ fn: second });
    expect(result.current.start).toBe(start);
    expect(result.current.stop).toBe(stop);
    expect(result.current.toggle).toBe(toggle);

    // The swap happened mid-period; the tick still lands at 100ms.
    act(() => jest.advanceTimersByTime(50));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('re-arms with a new interval while running', () => {
    const fn = jest.fn();
    const { result, rerender } = renderHook(({ ms }: { ms: number }) => useInterval(fn, ms), {
      initialProps: { ms: 100 },
    });
    act(() => result.current.start());
    rerender({ ms: 1000 });
    act(() => jest.advanceTimersByTime(900));
    expect(fn).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(100));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('clears the interval on unmount', () => {
    const fn = jest.fn();
    const { result, unmount } = renderHook(() => useInterval(fn, 100));
    act(() => result.current.start());
    unmount();
    act(() => jest.advanceTimersByTime(500));
    expect(fn).not.toHaveBeenCalled();
  });
});
