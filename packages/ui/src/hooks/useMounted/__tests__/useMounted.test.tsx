import { renderHook } from '@testing-library/react-native';

import { useMounted } from '../useMounted';

describe('useMounted', () => {
  it('is false for the first render and true once mounted', () => {
    const seen: boolean[] = [];
    const { result, rerender } = renderHook(() => {
      const mounted = useMounted();
      seen.push(mounted);
      return mounted;
    });

    expect(seen[0]).toBe(false);
    expect(result.current).toBe(true);

    rerender({});
    expect(result.current).toBe(true);
  });
});
