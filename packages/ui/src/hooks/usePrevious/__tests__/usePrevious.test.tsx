import { renderHook } from '@testing-library/react-native';

import { usePrevious } from '../usePrevious';

describe('usePrevious', () => {
  it('is undefined until the value changes', () => {
    const { result } = renderHook(({ value }: { value: number }) => usePrevious(value), {
      initialProps: { value: 1 },
    });
    expect(result.current).toBeUndefined();
  });

  it('returns the value before the latest change', () => {
    const { result, rerender } = renderHook(({ value }: { value: number }) => usePrevious(value), {
      initialProps: { value: 1 },
    });
    rerender({ value: 2 });
    expect(result.current).toBe(1);
    rerender({ value: 5 });
    expect(result.current).toBe(2);
  });

  it('keeps the previous value across re-renders that do not change the value', () => {
    const { result, rerender } = renderHook(({ value }: { value: number }) => usePrevious(value), {
      initialProps: { value: 1 },
    });
    rerender({ value: 2 });
    rerender({ value: 2 });
    rerender({ value: 2 });
    expect(result.current).toBe(1);
  });
});
