import { act, renderHook } from '@testing-library/react-native';

import { useThrottledEffect } from '../useThrottledEffect';

describe('useThrottledEffect', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  function setup() {
    const cleanup = jest.fn();
    const effect = jest.fn((_value: number) => cleanup);
    const hook = renderHook(
      ({ value }: { value: number }) => useThrottledEffect(() => effect(value), [value], 200),
      { initialProps: { value: 0 } },
    );
    return { ...hook, effect, cleanup };
  }

  it('runs immediately on mount', () => {
    const { effect } = setup();
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenCalledWith(0);
  });

  it('collapses changes inside the window into one trailing run with the last deps', () => {
    const { effect, rerender } = setup();
    rerender({ value: 1 });
    act(() => jest.advanceTimersByTime(50));
    rerender({ value: 2 });
    act(() => jest.advanceTimersByTime(50));
    rerender({ value: 3 });
    expect(effect).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(99));
    expect(effect).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(1));
    expect(effect).toHaveBeenCalledTimes(2);
    expect(effect).toHaveBeenLastCalledWith(3);
  });

  it('runs at most once per window under continuous changes', () => {
    const { effect, rerender } = setup();
    for (let i = 1; i <= 20; i += 1) {
      rerender({ value: i });
      act(() => jest.advanceTimersByTime(50));
    }
    // 1000ms of changes with a 200ms window: the mount run plus one per window.
    expect(effect).toHaveBeenCalledTimes(6);
  });

  it('runs immediately again once the window has passed', () => {
    const { effect, rerender } = setup();
    act(() => jest.advanceTimersByTime(200));
    rerender({ value: 1 });
    expect(effect).toHaveBeenCalledTimes(2);
    expect(effect).toHaveBeenLastCalledWith(1);
  });

  it('runs the cleanup when deps change and on unmount, and cancels a pending run', () => {
    const { effect, cleanup, rerender, unmount } = setup();
    rerender({ value: 1 });
    expect(cleanup).toHaveBeenCalledTimes(1);
    unmount();
    act(() => jest.advanceTimersByTime(1000));
    expect(effect).toHaveBeenCalledTimes(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});
