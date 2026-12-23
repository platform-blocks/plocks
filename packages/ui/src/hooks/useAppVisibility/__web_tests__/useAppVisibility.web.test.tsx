import { act, renderHook } from '@testing-library/react';

import { useAppVisibility } from '../useAppVisibility';

let visibility: DocumentVisibilityState = 'visible';

beforeEach(() => {
  visibility = 'visible';
  jest.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
});

afterEach(() => jest.restoreAllMocks());

const setVisibility = (next: DocumentVisibilityState) => {
  visibility = next;
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

describe('useAppVisibility (web)', () => {
  it('follows document.visibilityState', () => {
    const { result } = renderHook(() => useAppVisibility());
    expect(result.current).toBe('visible');
    setVisibility('hidden');
    expect(result.current).toBe('hidden');
    setVisibility('visible');
    expect(result.current).toBe('visible');
  });

  it('removes the visibilitychange listener on unmount', () => {
    const remove = jest.spyOn(document, 'removeEventListener');
    const { unmount } = renderHook(() => useAppVisibility());
    unmount();
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
  });
});
