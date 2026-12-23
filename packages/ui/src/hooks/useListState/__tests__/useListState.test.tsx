import { act, renderHook } from '@testing-library/react-native';

import { useListState } from '../useListState';

const setup = <T,>(initial: T[]) => renderHook(() => useListState<T>(initial));

describe('useListState', () => {
  it('appends, prepends and inserts', () => {
    const { result } = setup([1, 2]);
    act(() => result.current[1].append(3, 4));
    act(() => result.current[1].prepend(0));
    act(() => result.current[1].insert(2, 1.5, 1.75));
    expect(result.current[0]).toEqual([0, 1, 1.5, 1.75, 2, 3, 4]);
  });

  it('removes by indices, pops and shifts', () => {
    const { result } = setup(['a', 'b', 'c', 'd', 'e']);
    act(() => result.current[1].remove(1, 3));
    expect(result.current[0]).toEqual(['a', 'c', 'e']);
    act(() => result.current[1].pop());
    act(() => result.current[1].shift());
    expect(result.current[0]).toEqual(['c']);
  });

  it('reorders and swaps', () => {
    const { result } = setup(['a', 'b', 'c', 'd']);
    act(() => result.current[1].reorder({ from: 0, to: 2 }));
    expect(result.current[0]).toEqual(['b', 'c', 'a', 'd']);
    act(() => result.current[1].swap({ from: 0, to: 3 }));
    expect(result.current[0]).toEqual(['d', 'c', 'a', 'b']);
  });

  it('ignores reorder and swap with out-of-range indices', () => {
    const { result } = setup(['a', 'b']);
    const before = result.current[0];
    act(() => result.current[1].reorder({ from: 5, to: 0 }));
    act(() => result.current[1].swap({ from: 0, to: 9 }));
    expect(result.current[0]).toBe(before);
  });

  it('sets items and item props without mutating the previous item', () => {
    const first = { name: 'a', done: false };
    const { result } = setup([first, { name: 'b', done: false }]);
    act(() => result.current[1].setItemProp(0, 'done', true));
    expect(result.current[0][0]).toEqual({ name: 'a', done: true });
    expect(first.done).toBe(false);
    act(() => result.current[1].setItem(1, { name: 'z', done: true }));
    expect(result.current[0][1]).toEqual({ name: 'z', done: true });
  });

  it('applies, applies where and filters', () => {
    const { result } = setup([1, 2, 3, 4]);
    act(() => result.current[1].apply((item) => item * 10));
    expect(result.current[0]).toEqual([10, 20, 30, 40]);
    act(() => result.current[1].applyWhere((item) => item > 20, (item) => item + 1));
    expect(result.current[0]).toEqual([10, 20, 31, 41]);
    act(() => result.current[1].filter((item) => item % 2 === 0));
    expect(result.current[0]).toEqual([10, 20]);
  });

  it('setState replaces the list and the handlers stay stable', () => {
    const { result } = setup([1]);
    const handlers = result.current[1];
    act(() => handlers.setState([7, 8]));
    act(() => handlers.setState((current) => [...current, 9]));
    expect(result.current[0]).toEqual([7, 8, 9]);
    expect(result.current[1]).toBe(handlers);
  });
});
