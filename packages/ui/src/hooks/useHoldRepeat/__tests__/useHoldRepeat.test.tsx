import { act, renderHook } from '@testing-library/react-native';

import { useHoldRepeat, type UseHoldRepeatOptions } from '../useHoldRepeat';

describe('useHoldRepeat', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('fires once on press, then repeats after the delay until release', () => {
    const callback = jest.fn();
    const { result } = renderHook(() => useHoldRepeat(callback));

    act(() => result.current.onPressIn());
    expect(callback).toHaveBeenCalledTimes(1);
    expect(result.current.isHolding).toBe(true);

    act(() => jest.advanceTimersByTime(399));
    expect(callback).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(1));
    expect(callback).toHaveBeenCalledTimes(2);
    act(() => jest.advanceTimersByTime(240));
    expect(callback).toHaveBeenCalledTimes(5);

    act(() => result.current.onPressOut());
    expect(result.current.isHolding).toBe(false);
    act(() => jest.advanceTimersByTime(1000));
    expect(callback).toHaveBeenCalledTimes(5);
  });

  it('a quick tap fires exactly once', () => {
    const callback = jest.fn();
    const { result } = renderHook(() => useHoldRepeat(callback));
    act(() => result.current.onPressIn());
    act(() => jest.advanceTimersByTime(100));
    act(() => result.current.onPressOut());
    act(() => jest.advanceTimersByTime(1000));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('respects custom delay and interval', () => {
    const callback = jest.fn();
    const { result } = renderHook(() => useHoldRepeat(callback, { delay: 100, interval: 50 }));
    act(() => result.current.onPressIn());
    act(() => jest.advanceTimersByTime(200));
    // 1 immediate + 1 at 100ms + 2 repeats (150, 200).
    expect(callback).toHaveBeenCalledTimes(4);
  });

  it('repeats faster over time with accelerate', () => {
    const steady = jest.fn();
    const accelerated = jest.fn();
    const a = renderHook(() => useHoldRepeat(steady, { delay: 0, interval: 100 }));
    const b = renderHook(() => useHoldRepeat(accelerated, { delay: 0, interval: 100, accelerate: true }));
    act(() => {
      a.result.current.onPressIn();
      b.result.current.onPressIn();
    });
    act(() => jest.advanceTimersByTime(3000));
    expect(steady.mock.calls.length).toBeGreaterThan(20);
    expect(accelerated.mock.calls.length).toBeGreaterThan(steady.mock.calls.length * 1.5);
  });

  it('ignores presses while disabled and stops a hold when disabled turns true', () => {
    const callback = jest.fn();
    const { result, rerender } = renderHook((props: UseHoldRepeatOptions) => useHoldRepeat(callback, props), {
      initialProps: { disabled: true },
    });
    act(() => result.current.onPressIn());
    expect(callback).not.toHaveBeenCalled();
    expect(result.current.isHolding).toBe(false);

    rerender({ disabled: false });
    act(() => result.current.onPressIn());
    act(() => jest.advanceTimersByTime(480));
    expect(callback).toHaveBeenCalledTimes(3);

    rerender({ disabled: true });
    expect(result.current.isHolding).toBe(false);
    act(() => jest.advanceTimersByTime(1000));
    expect(callback).toHaveBeenCalledTimes(3);
  });

  it('stops on unmount', () => {
    const callback = jest.fn();
    const { result, unmount } = renderHook(() => useHoldRepeat(callback));
    act(() => result.current.onPressIn());
    unmount();
    act(() => jest.advanceTimersByTime(2000));
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('keeps stable handlers that call the latest callback', () => {
    const first = jest.fn();
    const second = jest.fn();
    const { result, rerender } = renderHook(({ cb }: { cb: () => void }) => useHoldRepeat(cb), {
      initialProps: { cb: first },
    });
    const { onPressIn, onPressOut } = result.current;
    act(() => result.current.onPressIn());
    rerender({ cb: second });
    expect(result.current.onPressIn).toBe(onPressIn);
    expect(result.current.onPressOut).toBe(onPressOut);
    act(() => jest.advanceTimersByTime(400));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });
});
