import { act, renderHook } from '@testing-library/react-native';

import { useMap } from '../useMap';

function setup<K, V>(initial?: Iterable<readonly [K, V]>) {
  let renders = 0;
  const hook = renderHook(() => {
    renders += 1;
    return useMap<K, V>(initial);
  });
  return { ...hook, renders: () => renders };
}

describe('useMap', () => {
  it('starts with the initial entries and is a real Map', () => {
    const { result } = setup([['a', 1]]);
    expect(result.current).toBeInstanceOf(Map);
    expect(result.current.get('a')).toBe(1);
  });

  it('re-renders on set, delete and clear', () => {
    const { result, renders } = setup<string, number>();
    act(() => {
      result.current.set('a', 1);
    });
    expect(renders()).toBe(2);
    act(() => {
      result.current.set('a', 2);
    });
    expect(result.current.get('a')).toBe(2);
    expect(renders()).toBe(3);
    act(() => {
      result.current.delete('a');
    });
    expect(renders()).toBe(4);
    act(() => {
      result.current.set('b', 1).set('c', 2);
    });
    act(() => result.current.clear());
    expect(result.current.size).toBe(0);
    expect(renders()).toBe(6);
  });

  it('does not re-render when nothing changes', () => {
    const { result, renders } = setup([['a', 1]]);
    act(() => {
      result.current.set('a', 1);
      result.current.delete('missing');
    });
    expect(renders()).toBe(1);
  });

  it('re-renders when a key is first set to undefined', () => {
    const { result, renders } = setup<string, number | undefined>();
    act(() => {
      result.current.set('a', undefined);
    });
    expect(result.current.has('a')).toBe(true);
    expect(renders()).toBe(2);
  });

  it('returns the same Map object on every render', () => {
    const { result } = setup<string, number>();
    const first = result.current;
    act(() => {
      result.current.set('a', 1);
    });
    expect(result.current).toBe(first);
  });
});
