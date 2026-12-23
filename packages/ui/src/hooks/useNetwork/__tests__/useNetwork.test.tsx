import { renderHook } from '@testing-library/react-native';

import { useNetwork } from '../useNetwork';

describe('useNetwork (native, NetInfo not installed)', () => {
  it('reports online and keeps the same object', () => {
    const { result, rerender, unmount } = renderHook(() => useNetwork());
    const first = result.current;
    expect(first).toEqual({ online: true });
    rerender({});
    expect(result.current).toBe(first);
    expect(() => unmount()).not.toThrow();
  });
});
