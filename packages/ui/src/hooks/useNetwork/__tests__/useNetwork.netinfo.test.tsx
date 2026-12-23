import { act, renderHook } from '@testing-library/react-native';

import { useNetwork } from '../useNetwork';

interface FakeState {
  type?: string;
  isConnected?: boolean | null;
  isInternetReachable?: boolean | null;
}

const mockListeners = new Set<(state: FakeState) => void>();

jest.mock(
  '@react-native-community/netinfo',
  () => ({
    __esModule: true,
    default: {
      addEventListener: (listener: (state: FakeState) => void) => {
        mockListeners.add(listener);
        return () => mockListeners.delete(listener);
      },
    },
  }),
  { virtual: true },
);

const emit = (state: FakeState) => act(() => mockListeners.forEach((listener) => listener(state)));

describe('useNetwork (native, NetInfo installed)', () => {
  it('follows NetInfo and shares one subscription', () => {
    const first = renderHook(() => useNetwork());
    const second = renderHook(() => useNetwork());
    expect(mockListeners.size).toBe(1);
    expect(first.result.current).toEqual({ online: true });

    emit({ type: 'wifi', isConnected: true, isInternetReachable: true });
    expect(first.result.current).toEqual({ online: true, type: 'wifi' });
    expect(second.result.current).toBe(first.result.current);

    emit({ type: 'none', isConnected: false, isInternetReachable: false });
    expect(first.result.current).toEqual({ online: false, type: 'none' });

    emit({ type: 'cellular', isConnected: true, isInternetReachable: null });
    expect(first.result.current).toEqual({ online: true, type: 'cellular' });

    emit({ type: 'wifi', isConnected: true, isInternetReachable: false });
    expect(first.result.current.online).toBe(false);

    first.unmount();
    expect(mockListeners.size).toBe(1);
    second.unmount();
    expect(mockListeners.size).toBe(0);
  });
});
