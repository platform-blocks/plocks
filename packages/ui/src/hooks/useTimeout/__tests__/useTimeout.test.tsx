import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react-native';

import { useTimeout } from '../useTimeout';

describe('useTimeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('calls fn once, delay ms after start()', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useTimeout(fn, 200));

    act(() => jest.advanceTimersByTime(500));
    expect(fn).not.toHaveBeenCalled();

    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(199));
    expect(fn).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(fn).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(1000));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('passes start() arguments through', () => {
    const fn = jest.fn<void, [string, number]>();
    const { result } = renderHook(() => useTimeout(fn, 50));
    act(() => result.current.start('a', 1));
    act(() => jest.advanceTimersByTime(50));
    expect(fn).toHaveBeenCalledWith('a', 1);
  });

  it('restarts the wait when start() is called again', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useTimeout(fn, 200));
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(150));
    act(() => result.current.start());
    act(() => jest.advanceTimersByTime(150));
    expect(fn).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(50));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('clear() cancels the pending call', () => {
    const fn = jest.fn();
    const { result } = renderHook(() => useTimeout(fn, 200));
    act(() => result.current.start());
    act(() => result.current.clear());
    act(() => jest.advanceTimersByTime(500));
    expect(fn).not.toHaveBeenCalled();
  });

  it('starts on mount with autoInvoke, firing once under Strict Mode', () => {
    const fn = jest.fn();
    renderHook(() => useTimeout(fn, 200, { autoInvoke: true }), { wrapper: StrictMode });
    act(() => jest.advanceTimersByTime(200));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('calls the latest fn, keeps stable controls and cancels on unmount', () => {
    const first = jest.fn();
    const second = jest.fn();
    const { result, rerender, unmount } = renderHook(({ fn }: { fn: () => void }) => useTimeout(fn, 200), {
      initialProps: { fn: first },
    });
    const controls = result.current;

    act(() => result.current.start());
    rerender({ fn: second });
    expect(result.current).toBe(controls);
    act(() => jest.advanceTimersByTime(200));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);

    act(() => result.current.start());
    unmount();
    act(() => jest.advanceTimersByTime(500));
    expect(second).toHaveBeenCalledTimes(1);
  });
});
