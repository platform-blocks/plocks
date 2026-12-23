import { AppState, Keyboard, type AppStateStatus } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

import { useIdle } from '../useIdle';

describe('useIdle (native)', () => {
  let appStateListeners: Array<(state: AppStateStatus) => void>;
  let keyboardListeners: Record<string, Array<() => void>>;
  let removed: number;

  beforeEach(() => {
    jest.useFakeTimers();
    appStateListeners = [];
    keyboardListeners = {};
    removed = 0;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, listener: (state: AppStateStatus) => void) => {
      appStateListeners.push(listener);
      return { remove: () => { removed += 1; } };
    }) as unknown as typeof AppState.addEventListener);
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((type: string, listener: () => void) => {
      (keyboardListeners[type] ??= []).push(listener);
      return { remove: () => { removed += 1; } };
    }) as unknown as typeof Keyboard.addListener);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('starts idle by default and becomes active on reset()', () => {
    const { result } = renderHook(() => useIdle(1000));
    expect(result.current.idle).toBe(true);

    act(() => result.current.reset());
    expect(result.current.idle).toBe(false);

    act(() => jest.advanceTimersByTime(999));
    expect(result.current.idle).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.idle).toBe(true);
  });

  it('with initialState false, turns idle after the first timeout', () => {
    const { result } = renderHook(() => useIdle(1000, { initialState: false }));
    expect(result.current.idle).toBe(false);
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.idle).toBe(true);
  });

  it('each reset() restarts the timeout', () => {
    const { result } = renderHook(() => useIdle(1000, { initialState: false }));
    act(() => jest.advanceTimersByTime(800));
    act(() => result.current.reset());
    act(() => jest.advanceTimersByTime(800));
    expect(result.current.idle).toBe(false);
    act(() => jest.advanceTimersByTime(200));
    expect(result.current.idle).toBe(true);
  });

  it('counts the app returning to the foreground as activity, but not leaving it', () => {
    const { result } = renderHook(() => useIdle(1000));
    act(() => appStateListeners.forEach((listener) => listener('background')));
    expect(result.current.idle).toBe(true);
    act(() => appStateListeners.forEach((listener) => listener('active')));
    expect(result.current.idle).toBe(false);
  });

  it('counts the keyboard showing or hiding as activity', () => {
    const { result } = renderHook(() => useIdle(1000));
    act(() => keyboardListeners.keyboardDidShow.forEach((listener) => listener()));
    expect(result.current.idle).toBe(false);
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.idle).toBe(true);
    act(() => keyboardListeners.keyboardDidHide.forEach((listener) => listener()));
    expect(result.current.idle).toBe(false);
  });

  it('keeps a stable reset, and removes listeners and the timer on unmount', () => {
    const { result, rerender, unmount } = renderHook(() => useIdle(1000));
    const { reset } = result.current;
    rerender({});
    expect(result.current.reset).toBe(reset);

    act(() => reset());
    unmount();
    expect(removed).toBe(3);
    expect(jest.getTimerCount()).toBe(0);
  });
});
