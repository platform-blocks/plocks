import { act, renderHook } from '@testing-library/react-native';

import { useSetState } from '../useSetState';

describe('useSetState', () => {
  it('shallow-merges a partial object', () => {
    const { result } = renderHook(() => useSetState({ name: 'Ada', age: 36, tags: ['a'] }));
    act(() => result.current[1]({ age: 37 }));
    expect(result.current[0]).toEqual({ name: 'Ada', age: 37, tags: ['a'] });
  });

  it('accepts an updater that receives the current state', () => {
    const { result } = renderHook(() => useSetState({ count: 1, label: 'x' }));
    act(() => {
      result.current[1]((current) => ({ count: current.count + 1 }));
      result.current[1]((current) => ({ count: current.count + 1 }));
    });
    expect(result.current[0]).toEqual({ count: 3, label: 'x' });
  });

  it('supports a lazy initial state and a stable setter', () => {
    const init = jest.fn(() => ({ a: 1 }));
    const { result, rerender } = renderHook(() => useSetState(init));
    const setState = result.current[1];
    rerender({});
    expect(init).toHaveBeenCalledTimes(1);
    act(() => setState({ a: 2 }));
    expect(result.current[1]).toBe(setState);
    expect(result.current[0]).toEqual({ a: 2 });
  });
});
