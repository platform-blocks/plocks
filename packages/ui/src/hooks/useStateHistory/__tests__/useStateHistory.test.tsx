import { act, renderHook } from '@testing-library/react-native';

import { useStateHistory } from '../useStateHistory';

describe('useStateHistory', () => {
  it('starts with the initial value', () => {
    const { result } = renderHook(() => useStateHistory('a'));
    expect(result.current[0]).toBe('a');
    expect(result.current[2]).toEqual({ history: ['a'], current: 0 });
  });

  it('records values and moves back and forward', () => {
    const { result } = renderHook(() => useStateHistory('a'));
    act(() => result.current[1].set('b'));
    act(() => result.current[1].set('c'));
    expect(result.current[2]).toEqual({ history: ['a', 'b', 'c'], current: 2 });

    act(() => result.current[1].back());
    expect(result.current[0]).toBe('b');
    act(() => result.current[1].back(5));
    expect(result.current[0]).toBe('a');
    act(() => result.current[1].forward(2));
    expect(result.current[0]).toBe('c');
    act(() => result.current[1].forward());
    expect(result.current[0]).toBe('c');
  });

  it('drops the redo entries when a value is set after going back', () => {
    const { result } = renderHook(() => useStateHistory(1));
    act(() => result.current[1].set(2));
    act(() => result.current[1].set(3));
    act(() => result.current[1].back(2));
    act(() => result.current[1].set(9));
    expect(result.current[2]).toEqual({ history: [1, 9], current: 1 });
  });

  it('resets to the initial value with stable handlers', () => {
    const { result } = renderHook(() => useStateHistory(1));
    const handlers = result.current[1];
    act(() => handlers.set(2));
    act(() => handlers.reset());
    expect(result.current[0]).toBe(1);
    expect(result.current[2]).toEqual({ history: [1], current: 0 });
    expect(result.current[1]).toBe(handlers);
  });
});
