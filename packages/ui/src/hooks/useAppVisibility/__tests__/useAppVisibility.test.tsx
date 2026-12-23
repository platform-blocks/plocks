import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useAppVisibility } from '../useAppVisibility';

type ChangeHandler = (state: AppStateStatus) => void;

let handlers: ChangeHandler[] = [];
let current: AppStateStatus = 'active';

beforeEach(() => {
  handlers = [];
  current = 'active';
  Object.defineProperty(AppState, 'currentState', { get: () => current, configurable: true });
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, handler: ChangeHandler) => {
    handlers.push(handler);
    return { remove: () => { handlers = handlers.filter((h) => h !== handler); } };
  }) as never);
});

const originalState = Object.getOwnPropertyDescriptor(AppState, 'currentState');

afterEach(() => {
  jest.restoreAllMocks();
  if (originalState) Object.defineProperty(AppState, 'currentState', originalState);
});

const setAppState = (next: AppStateStatus) => {
  current = next;
  act(() => handlers.forEach((handler) => handler(next)));
};

describe('useAppVisibility (native)', () => {
  it('is visible while the app is active', () => {
    const { result } = renderHook(() => useAppVisibility());
    expect(result.current).toBe('visible');
  });

  it('is hidden in the background and while inactive, and visible again on return', () => {
    const { result } = renderHook(() => useAppVisibility());
    setAppState('background');
    expect(result.current).toBe('hidden');
    setAppState('active');
    expect(result.current).toBe('visible');
    setAppState('inactive');
    expect(result.current).toBe('hidden');
  });

  it('removes the AppState listener on unmount', () => {
    const { unmount } = renderHook(() => useAppVisibility());
    expect(handlers).toHaveLength(1);
    unmount();
    expect(handlers).toHaveLength(0);
  });
});
