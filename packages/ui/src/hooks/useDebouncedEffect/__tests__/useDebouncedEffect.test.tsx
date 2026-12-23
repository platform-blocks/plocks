import { act, renderHook } from '@testing-library/react-native';

import { useDebouncedEffect } from '../useDebouncedEffect';

describe('useDebouncedEffect', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  function setup(initial = 'a') {
    const cleanup = jest.fn();
    const effect = jest.fn((_value: string) => cleanup);
    const hook = renderHook(
      ({ value }: { value: string }) => useDebouncedEffect(() => effect(value), [value], 200),
      { initialProps: { value: initial } },
    );
    return { ...hook, effect, cleanup };
  }

  it('runs the effect once the wait has passed after mount', () => {
    const { effect } = setup();
    expect(effect).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(200));
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenCalledWith('a');
  });

  it('collapses a burst of changes into one run with the settled deps', () => {
    const { effect, rerender } = setup();
    act(() => jest.advanceTimersByTime(100));
    rerender({ value: 'b' });
    act(() => jest.advanceTimersByTime(100));
    rerender({ value: 'c' });
    act(() => jest.advanceTimersByTime(199));
    expect(effect).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenCalledWith('c');
  });

  it('does not run again when a re-render leaves deps unchanged', () => {
    const { effect, rerender } = setup();
    act(() => jest.advanceTimersByTime(200));
    rerender({ value: 'a' });
    act(() => jest.advanceTimersByTime(1000));
    expect(effect).toHaveBeenCalledTimes(1);
  });

  it('runs the cleanup when deps change and on unmount', () => {
    const { cleanup, rerender, unmount } = setup();
    act(() => jest.advanceTimersByTime(200));
    expect(cleanup).not.toHaveBeenCalled();

    rerender({ value: 'b' });
    expect(cleanup).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(200));
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('cancels a pending run on unmount', () => {
    const { effect, cleanup, unmount } = setup();
    unmount();
    act(() => jest.advanceTimersByTime(1000));
    expect(effect).not.toHaveBeenCalled();
    expect(cleanup).not.toHaveBeenCalled();
  });
});
