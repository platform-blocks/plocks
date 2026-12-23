import { act, renderHook } from '@testing-library/react-native';

import { useToggle } from '../useToggle';

describe('useToggle', () => {
  it('toggles a boolean starting at false by default', () => {
    const { result } = renderHook(() => useToggle());
    expect(result.current[0]).toBe(false);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });

  it('cycles through the options and wraps around', () => {
    const { result } = renderHook(() => useToggle(['a', 'b', 'c'] as const));
    expect(result.current[0]).toBe('a');
    act(() => result.current[1]());
    expect(result.current[0]).toBe('b');
    act(() => result.current[1]());
    expect(result.current[0]).toBe('c');
    act(() => result.current[1]());
    expect(result.current[0]).toBe('a');
  });

  it('jumps to a given option and continues from there', () => {
    const { result } = renderHook(() => useToggle(['a', 'b', 'c'] as const));
    act(() => result.current[1]('c'));
    expect(result.current[0]).toBe('c');
    act(() => result.current[1]());
    expect(result.current[0]).toBe('a');
  });

  it('accepts an updater function', () => {
    const { result } = renderHook(() => useToggle(['a', 'b', 'c'] as const));
    act(() => result.current[1]((current) => (current === 'a' ? 'c' : 'a')));
    expect(result.current[0]).toBe('c');
  });

  it('advances when called with something that is not an option (a press event)', () => {
    const { result } = renderHook(() => useToggle());
    act(() => (result.current[1] as (event: unknown) => void)({ nativeEvent: {} }));
    expect(result.current[0]).toBe(true);
  });

  it('applies two toggles in the same batch and keeps a stable toggle', () => {
    const { result } = renderHook(() => useToggle());
    const toggle = result.current[1];
    act(() => {
      toggle();
      toggle();
    });
    expect(result.current[0]).toBe(false);
    expect(result.current[1]).toBe(toggle);
  });
});
