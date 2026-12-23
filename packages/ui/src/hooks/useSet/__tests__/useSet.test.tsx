import { act, renderHook } from '@testing-library/react-native';

import { useSet } from '../useSet';

function setup<T>(initial?: Iterable<T>) {
  let renders = 0;
  const hook = renderHook(() => {
    renders += 1;
    return useSet<T>(initial);
  });
  return { ...hook, renders: () => renders };
}

describe('useSet', () => {
  it('starts with the initial values and is a real Set', () => {
    const { result } = setup(['a', 'b']);
    expect(result.current).toBeInstanceOf(Set);
    expect([...result.current]).toEqual(['a', 'b']);
  });

  it('re-renders on add, delete and clear', () => {
    const { result, renders } = setup<string>();
    act(() => {
      result.current.add('a');
    });
    expect(renders()).toBe(2);
    expect(result.current.has('a')).toBe(true);
    act(() => {
      result.current.delete('a');
    });
    expect(renders()).toBe(3);
    act(() => {
      result.current.add('b').add('c');
    });
    act(() => result.current.clear());
    expect(result.current.size).toBe(0);
    expect(renders()).toBe(5);
  });

  it('does not re-render when nothing changes', () => {
    const { result, renders } = setup(['a']);
    act(() => {
      result.current.add('a');
      result.current.delete('missing');
    });
    expect(renders()).toBe(1);
    act(() => result.current.clear());
    act(() => result.current.clear());
    expect(renders()).toBe(2);
  });

  it('returns the same Set object on every render', () => {
    const { result } = setup<number>();
    const first = result.current;
    act(() => {
      result.current.add(1);
    });
    expect(result.current).toBe(first);
  });
});
