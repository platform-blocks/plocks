import { act, renderHook } from '@testing-library/react-native';

import { useSelection, type UseSelectionOptions } from '../useSelection';

const DATA = ['a', 'b', 'c'];

describe('useSelection', () => {
  it('starts with the default selection', () => {
    const { result } = renderHook(() => useSelection({ data: DATA, defaultSelection: ['b'] }));
    expect(result.current[0]).toEqual(['b']);
    expect(result.current[1].isSomeSelected()).toBe(true);
    expect(result.current[1].isAllSelected()).toBe(false);
  });

  it('selects, deselects and toggles without duplicates', () => {
    const { result } = renderHook(() => useSelection({ data: DATA }));
    act(() => result.current[1].select('a'));
    act(() => result.current[1].select('a'));
    expect(result.current[0]).toEqual(['a']);
    act(() => result.current[1].toggle('b'));
    expect(result.current[0]).toEqual(['a', 'b']);
    act(() => result.current[1].toggle('a'));
    act(() => result.current[1].deselect('missing'));
    expect(result.current[0]).toEqual(['b']);
    act(() => result.current[1].deselect('b'));
    expect(result.current[0]).toEqual([]);
    expect(result.current[1].isSomeSelected()).toBe(false);
  });

  it('reports all selected, and never for empty data', () => {
    const { result } = renderHook(() => useSelection({ data: DATA }));
    act(() => result.current[1].setSelection(DATA));
    expect(result.current[1].isAllSelected()).toBe(true);
    act(() => result.current[1].resetSelection());
    expect(result.current[0]).toEqual([]);

    const empty = renderHook(() => useSelection<string>({ data: [] }));
    expect(empty.result.current[1].isAllSelected()).toBe(false);
  });

  it('keeps the selection when data changes by default', () => {
    const { result, rerender } = renderHook((props: UseSelectionOptions<string>) => useSelection(props), {
      initialProps: { data: DATA, defaultSelection: ['a'] },
    });
    rerender({ data: ['a', 'x'] });
    expect(result.current[0]).toEqual(['a']);
  });

  it('clears the selection when data changes with resetSelectionOnDataChange', () => {
    const { result, rerender } = renderHook((props: UseSelectionOptions<string>) => useSelection(props), {
      initialProps: { data: DATA, defaultSelection: ['a'], resetSelectionOnDataChange: true },
    });
    expect(result.current[0]).toEqual(['a']);
    rerender({ data: DATA, resetSelectionOnDataChange: true });
    expect(result.current[0]).toEqual(['a']);
    rerender({ data: ['a', 'x'], resetSelectionOnDataChange: true });
    expect(result.current[0]).toEqual([]);
  });

  it('keeps the action handlers stable across selection changes', () => {
    const { result } = renderHook(() => useSelection({ data: DATA }));
    const { select, toggle, deselect, setSelection, resetSelection } = result.current[1];
    act(() => select('a'));
    expect(result.current[1].select).toBe(select);
    expect(result.current[1].toggle).toBe(toggle);
    expect(result.current[1].deselect).toBe(deselect);
    expect(result.current[1].setSelection).toBe(setSelection);
    expect(result.current[1].resetSelection).toBe(resetSelection);
  });
});
