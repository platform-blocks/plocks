import { act, renderHook } from '@testing-library/react-native';

import { useQueue } from '../useQueue';

describe('useQueue', () => {
  it('splits the initial values at the limit', () => {
    const { result } = renderHook(() => useQueue({ initialValues: [1, 2, 3], limit: 2 }));
    expect(result.current.state).toEqual([1, 2]);
    expect(result.current.queue).toEqual([3]);
  });

  it('adds items to the state until the limit, then to the queue', () => {
    const { result } = renderHook(() => useQueue<number>({ limit: 2 }));
    act(() => result.current.add(1));
    expect(result.current.state).toEqual([1]);
    expect(result.current.queue).toEqual([]);
    act(() => result.current.add(2, 3, 4));
    expect(result.current.state).toEqual([1, 2]);
    expect(result.current.queue).toEqual([3, 4]);
  });

  it('update re-splits, moving waiting items into freed slots', () => {
    const { result } = renderHook(() => useQueue({ initialValues: [1, 2, 3, 4], limit: 2 }));
    act(() => result.current.update((items) => items.filter((item) => item !== 1)));
    expect(result.current.state).toEqual([2, 3]);
    expect(result.current.queue).toEqual([4]);
  });

  it('cleanQueue drops waiting items only', () => {
    const { result } = renderHook(() => useQueue({ initialValues: [1, 2, 3, 4], limit: 2 }));
    act(() => result.current.cleanQueue());
    expect(result.current.state).toEqual([1, 2]);
    expect(result.current.queue).toEqual([]);
  });

  it('keeps add, update and cleanQueue stable', () => {
    const { result } = renderHook(() => useQueue<number>({ limit: 1 }));
    const { add, update, cleanQueue } = result.current;
    act(() => add(1, 2));
    expect(result.current.add).toBe(add);
    expect(result.current.update).toBe(update);
    expect(result.current.cleanQueue).toBe(cleanQueue);
  });
});
