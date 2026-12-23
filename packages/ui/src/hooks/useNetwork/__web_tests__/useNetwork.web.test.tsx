import { act, renderHook } from '@testing-library/react';

import { useNetwork } from '../useNetwork';

let onLine = true;

beforeEach(() => {
  onLine = true;
  jest.spyOn(window.navigator, 'onLine', 'get').mockImplementation(() => onLine);
});

afterEach(() => {
  jest.restoreAllMocks();
  delete (navigator as { connection?: unknown }).connection;
});

const setOnline = (next: boolean) => {
  onLine = next;
  act(() => {
    window.dispatchEvent(new Event(next ? 'online' : 'offline'));
  });
};

describe('useNetwork (web)', () => {
  it('follows navigator.onLine through the online and offline events', () => {
    const { result } = renderHook(() => useNetwork());
    expect(result.current).toEqual({ online: true });
    setOnline(false);
    expect(result.current).toEqual({ online: false });
    setOnline(true);
    expect(result.current).toEqual({ online: true });
  });

  it('is already offline on the first render when the browser is', () => {
    onLine = false;
    const { result } = renderHook(() => useNetwork());
    expect(result.current.online).toBe(false);
  });

  it('reports the effective connection type and its changes', () => {
    const connection = new EventTarget() as EventTarget & { effectiveType: string };
    connection.effectiveType = '4g';
    Object.defineProperty(navigator, 'connection', { value: connection, configurable: true });

    const { result } = renderHook(() => useNetwork());
    expect(result.current).toEqual({ online: true, type: '4g' });

    connection.effectiveType = '2g';
    act(() => {
      connection.dispatchEvent(new Event('change'));
    });
    expect(result.current).toEqual({ online: true, type: '2g' });
  });

  it('removes its listeners when the last consumer unmounts', () => {
    const remove = jest.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useNetwork());
    unmount();
    expect(remove).toHaveBeenCalledWith('online', expect.any(Function));
    expect(remove).toHaveBeenCalledWith('offline', expect.any(Function));
  });
});
