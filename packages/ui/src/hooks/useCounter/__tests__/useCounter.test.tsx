import { act, renderHook } from '@testing-library/react-native';

import { useCounter } from '../useCounter';

describe('useCounter', () => {
  it('starts at 0 and steps by 1 by default', () => {
    const { result } = renderHook(() => useCounter());
    expect(result.current[0]).toBe(0);
    act(() => result.current[1].increment());
    act(() => result.current[1].increment());
    act(() => result.current[1].decrement());
    expect(result.current[0]).toBe(1);
  });

  it('clamps the initial value, increments, decrements and set', () => {
    const { result } = renderHook(() => useCounter(20, { min: 0, max: 10, step: 4 }));
    expect(result.current[0]).toBe(10);
    act(() => result.current[1].increment());
    expect(result.current[0]).toBe(10);
    act(() => result.current[1].decrement());
    expect(result.current[0]).toBe(6);
    act(() => result.current[1].set(-50));
    expect(result.current[0]).toBe(0);
    act(() => result.current[1].decrement());
    expect(result.current[0]).toBe(0);
    act(() => result.current[1].set(7));
    expect(result.current[0]).toBe(7);
  });

  it('resets to the initial value', () => {
    const { result } = renderHook(() => useCounter(3));
    act(() => result.current[1].set(9));
    act(() => result.current[1].reset());
    expect(result.current[0]).toBe(3);
  });

  it('keeps the handlers stable while the count changes', () => {
    const { result } = renderHook(() => useCounter(0, { min: 0, max: 5 }));
    const handlers = result.current[1];
    act(() => handlers.increment());
    expect(result.current[1]).toBe(handlers);
  });
});
