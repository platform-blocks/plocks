import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react-native';

import { useCountdown, type UseCountdownOptions } from '../useCountdown';

describe('useCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('with countStart, waits for start() and counts down once per interval', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useCountdown({ countStart: 3000, onComplete }));

    expect(result.current).toMatchObject({ count: 3000, seconds: 3, running: false, completed: false });
    act(() => jest.advanceTimersByTime(5000));
    expect(result.current.count).toBe(3000);

    act(() => result.current.start());
    expect(result.current.running).toBe(true);
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.count).toBe(2000);
    act(() => jest.advanceTimersByTime(1999));
    expect(result.current.count).toBe(1000);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toMatchObject({ count: 0, seconds: 0, running: false, completed: true });
    expect(onComplete).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(5000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('with targetDate, starts on mount and splits the time left', () => {
    const targetDate = new Date(Date.now() + 86_400_000 + 2 * 3_600_000 + 3 * 60_000 + 4000);
    const { result } = renderHook(() => useCountdown({ targetDate }));

    expect(result.current).toMatchObject({ running: true, days: 1, hours: 2, minutes: 3, seconds: 4 });
    act(() => jest.advanceTimersByTime(5000));
    expect(result.current).toMatchObject({ days: 1, hours: 2, minutes: 2, seconds: 59 });
  });

  it('does not drift: the count follows the clock, not the number of ticks', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useCountdown({ countStart: 10_000, autoStart: true, onComplete }));

    // The timers were held back (backgrounded tab): 4.5s pass before one fires.
    act(() => {
      jest.setSystemTime(Date.now() + 4500);
      jest.advanceTimersByTime(1000);
    });
    // 5.5s gone, 4.5s left: shown rounded up to the interval.
    expect(result.current.count).toBe(5000);

    // The next tick is re-aligned to the second boundary, 500ms away.
    act(() => jest.advanceTimersByTime(500));
    expect(result.current.count).toBe(4000);

    act(() => jest.advanceTimersByTime(4000));
    expect(result.current.completed).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('stop() keeps the time left and start() resumes from it', () => {
    const { result } = renderHook(() => useCountdown({ countStart: 5000 }));
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(1400));
    act(() => result.current.stop());
    expect(result.current).toMatchObject({ running: false, count: 4000 });

    act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.count).toBe(4000);

    act(() => result.current.start());
    // 3600ms were left: the next boundary is 600ms away.
    act(() => jest.advanceTimersByTime(600));
    expect(result.current.count).toBe(3000);
    act(() => jest.advanceTimersByTime(3000));
    expect(result.current.completed).toBe(true);
  });

  it('reset() restores the full duration and start() after completion runs again', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useCountdown({ countStart: 2000, onComplete }));
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(1000));
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ count: 2000, running: false, completed: false });

    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(2000));
    expect(onComplete).toHaveBeenCalledTimes(1);

    act(() => result.current.start());
    expect(result.current).toMatchObject({ count: 2000, running: true, completed: false });
    act(() => jest.advanceTimersByTime(2000));
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('supports a sub-second interval', () => {
    const { result } = renderHook(() => useCountdown({ countStart: 1000, interval: 100, autoStart: true }));
    act(() => jest.advanceTimersByTime(250));
    expect(result.current.count).toBe(800);
    expect(result.current.milliseconds).toBe(800);
  });

  it('completes immediately for a target in the past', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useCountdown({ targetDate: Date.now() - 1000, onComplete }));
    expect(result.current).toMatchObject({ count: 0, running: false, completed: true });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('restarts from a new targetDate', () => {
    const { result, rerender } = renderHook((props: UseCountdownOptions) => useCountdown(props), {
      initialProps: { targetDate: Date.now() + 5000 },
    });
    act(() => jest.advanceTimersByTime(5000));
    expect(result.current.completed).toBe(true);

    rerender({ targetDate: Date.now() + 3000 });
    expect(result.current).toMatchObject({ count: 3000, running: true, completed: false });
  });

  it('runs once under Strict Mode, keeps stable controls and stops on unmount', () => {
    const onComplete = jest.fn();
    const { result, rerender, unmount } = renderHook(
      () => useCountdown({ countStart: 2000, autoStart: true, onComplete }),
      { wrapper: StrictMode },
    );
    const { start, stop, reset } = result.current;
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.count).toBe(1000);
    rerender({});
    expect(result.current.start).toBe(start);
    expect(result.current.stop).toBe(stop);
    expect(result.current.reset).toBe(reset);

    unmount();
    act(() => jest.advanceTimersByTime(5000));
    expect(onComplete).not.toHaveBeenCalled();
  });
});
