import { StrictMode } from 'react';
import { renderHook } from '@testing-library/react-native';

import { useDidUpdate } from '../useDidUpdate';

describe('useDidUpdate', () => {
  function setup(strict = false) {
    const cleanup = jest.fn();
    const effect = jest.fn((_value: number) => cleanup);
    const hook = renderHook(({ value }: { value: number }) => useDidUpdate(() => effect(value), [value]), {
      initialProps: { value: 0 },
      wrapper: strict ? StrictMode : undefined,
    });
    return { ...hook, effect, cleanup };
  }

  it('skips the first render and runs when deps change', () => {
    const { effect, rerender } = setup();
    expect(effect).not.toHaveBeenCalled();

    rerender({ value: 0 });
    expect(effect).not.toHaveBeenCalled();

    rerender({ value: 1 });
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenCalledWith(1);
  });

  it('skips the mount under Strict Mode too', () => {
    const { effect, rerender } = setup(true);
    expect(effect).not.toHaveBeenCalled();
    rerender({ value: 1 });
    expect(effect).toHaveBeenCalledWith(1);
  });

  it('runs the cleanup before the next run and on unmount', () => {
    const { cleanup, rerender, unmount } = setup();
    rerender({ value: 1 });
    expect(cleanup).not.toHaveBeenCalled();
    rerender({ value: 2 });
    expect(cleanup).toHaveBeenCalledTimes(1);
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('runs on every update when deps are omitted', () => {
    const effect = jest.fn();
    const { rerender } = renderHook(() => useDidUpdate(effect));
    expect(effect).not.toHaveBeenCalled();
    rerender({});
    rerender({});
    expect(effect).toHaveBeenCalledTimes(2);
  });
});
