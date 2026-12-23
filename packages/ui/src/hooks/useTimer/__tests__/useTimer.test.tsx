import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react-native';

import { useTimer } from '../useTimer';

describe('useTimer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('counts up as a stopwatch', () => {
    const { result } = renderHook(() => useTimer());
    expect(result.current).toMatchObject({ status: 'idle', elapsed: 0, value: 0, remaining: 0 });

    act(() => result.current.start());
    expect(result.current.status).toBe('running');
    act(() => jest.advanceTimersByTime(3000));
    expect(result.current).toMatchObject({ elapsed: 3000, value: 3000, seconds: 3 });
  });

  it('starts a stopwatch from startMs and reports hours past a day', () => {
    const { result } = renderHook(() => useTimer({ startMs: 25 * 3_600_000 + 61_000, autoStart: true }));
    expect(result.current).toMatchObject({ status: 'running', hours: 25, minutes: 1, seconds: 1 });
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.seconds).toBe(2);
  });

  it('counts down and completes once', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useTimer({ countdown: true, startMs: 3000, onComplete }));
    expect(result.current).toMatchObject({ status: 'idle', remaining: 3000, value: 3000, elapsed: 0 });

    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current).toMatchObject({ remaining: 2000, elapsed: 1000, seconds: 2 });
    act(() => jest.advanceTimersByTime(1999));
    expect(result.current.status).toBe('running');
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toMatchObject({ status: 'completed', remaining: 0, value: 0, elapsed: 3000 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(5000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('completes a countdown whose duration is not a multiple of the interval on time', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useTimer({ countdown: true, startMs: 2500, autoStart: true, onComplete }));
    act(() => jest.advanceTimersByTime(2499));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.status).toBe('completed');
  });

  it('does not drift when timers fire late', () => {
    const { result } = renderHook(() => useTimer({ autoStart: true }));
    act(() => {
      jest.setSystemTime(Date.now() + 4500);
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.elapsed).toBe(5000);
    // Re-aligned: the next second boundary is 500ms away.
    act(() => jest.advanceTimersByTime(500));
    expect(result.current.elapsed).toBe(6000);
  });

  it('pause() and resume() preserve progress to the millisecond', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(1700));
    act(() => result.current.pause());
    expect(result.current).toMatchObject({ status: 'paused', elapsed: 1000 });

    act(() => jest.advanceTimersByTime(60_000));
    expect(result.current.elapsed).toBe(1000);

    act(() => result.current.resume());
    expect(result.current.status).toBe('running');
    act(() => jest.advanceTimersByTime(299));
    expect(result.current.elapsed).toBe(1000);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.elapsed).toBe(2000);
  });

  it('start() resumes from paused and is a no-op while running; resume() needs a pause', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.resume());
    expect(result.current.status).toBe('idle');

    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(2000));
    act(() => result.current.start());
    expect(result.current.elapsed).toBe(2000);

    act(() => result.current.pause());
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.elapsed).toBe(3000);
  });

  it('reset() returns to idle and restart() runs again from the beginning', () => {
    const onComplete = jest.fn();
    const { result } = renderHook(() => useTimer({ countdown: true, startMs: 2000, onComplete }));
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(1000));
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ status: 'idle', remaining: 2000 });
    act(() => jest.advanceTimersByTime(5000));
    expect(onComplete).not.toHaveBeenCalled();

    act(() => result.current.restart());
    act(() => jest.advanceTimersByTime(2000));
    expect(result.current.status).toBe('completed');

    act(() => result.current.start());
    expect(result.current).toMatchObject({ status: 'running', remaining: 2000 });
    act(() => jest.advanceTimersByTime(2000));
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('ticks in centiseconds with interval 10', () => {
    const { result } = renderHook(() => useTimer({ interval: 10, autoStart: true }));
    act(() => jest.advanceTimersByTime(1234));
    expect(result.current).toMatchObject({ elapsed: 1230, seconds: 1, milliseconds: 230 });
  });

  it('auto-starts once under Strict Mode, keeps stable controls and stops on unmount', () => {
    const onComplete = jest.fn();
    const { result, rerender, unmount } = renderHook(
      () => useTimer({ countdown: true, startMs: 3000, autoStart: true, onComplete }),
      { wrapper: StrictMode },
    );
    const { start, pause, resume, restart, reset } = result.current;
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.remaining).toBe(2000);
    rerender({});
    expect(result.current).toMatchObject({ start, pause, resume, restart, reset });

    unmount();
    act(() => jest.advanceTimersByTime(5000));
    expect(onComplete).not.toHaveBeenCalled();
  });
});
