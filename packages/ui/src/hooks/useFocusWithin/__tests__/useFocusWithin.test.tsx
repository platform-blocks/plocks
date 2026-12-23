import { act, renderHook } from '@testing-library/react-native';

import { useFocusWithin } from '../useFocusWithin';

describe('useFocusWithin (native)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('becomes focused when a child focus event bubbles up', () => {
    const onFocus = jest.fn();
    const { result } = renderHook(() => useFocusWithin({ onFocus }));
    expect(result.current.focused).toBe(false);
    act(() => result.current.handlers.onFocus?.());
    expect(result.current.focused).toBe(true);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('blurs a tick after focus leaves', () => {
    const onBlur = jest.fn();
    const { result } = renderHook(() => useFocusWithin({ onBlur }));
    act(() => result.current.handlers.onFocus?.());
    act(() => result.current.handlers.onBlur?.());
    expect(result.current.focused).toBe(true);
    act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(result.current.focused).toBe(false);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('stays focused when focus moves between two children', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const { result } = renderHook(() => useFocusWithin({ onFocus, onBlur }));
    act(() => result.current.handlers.onFocus?.());
    act(() => {
      result.current.handlers.onBlur?.(); // first input blurs
      result.current.handlers.onFocus?.(); // second input focuses
      jest.runOnlyPendingTimers();
    });
    expect(result.current.focused).toBe(true);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('keeps ref and handlers stable and clears the pending blur on unmount', () => {
    const onBlur = jest.fn();
    const { result, rerender, unmount } = renderHook(() => useFocusWithin({ onBlur }));
    const { ref, handlers } = result.current;
    act(() => handlers.onFocus?.());
    rerender({});
    expect(result.current.ref).toBe(ref);
    expect(result.current.handlers).toBe(handlers);
    act(() => handlers.onBlur?.());
    unmount();
    jest.runOnlyPendingTimers();
    expect(onBlur).not.toHaveBeenCalled();
  });
});
