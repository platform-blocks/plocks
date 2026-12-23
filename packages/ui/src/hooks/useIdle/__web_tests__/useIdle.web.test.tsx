import { act, fireEvent, renderHook } from '@testing-library/react';

import { useIdle } from '../useIdle';

describe('useIdle (web)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('starts idle and becomes active on document activity', () => {
    const { result } = renderHook(() => useIdle(1000));
    expect(result.current.idle).toBe(true);

    fireEvent.mouseMove(document);
    expect(result.current.idle).toBe(false);

    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.idle).toBe(true);
  });

  it.each([
    ['keydown', () => fireEvent.keyDown(document.body, { key: 'a' })],
    ['click', () => fireEvent.click(document.body)],
    ['touchmove', () => fireEvent.touchMove(document.body)],
    ['wheel', () => fireEvent.wheel(document.body)],
    ['scroll', () => fireEvent.scroll(document.body)],
  ])('treats %s as activity', (_name, fire) => {
    const { result } = renderHook(() => useIdle(1000));
    fire();
    expect(result.current.idle).toBe(false);
  });

  it('activity keeps pushing the timeout back', () => {
    const { result } = renderHook(() => useIdle(1000, { initialState: false }));
    act(() => jest.advanceTimersByTime(800));
    fireEvent.mouseMove(document);
    act(() => jest.advanceTimersByTime(800));
    expect(result.current.idle).toBe(false);
    act(() => jest.advanceTimersByTime(200));
    expect(result.current.idle).toBe(true);
  });

  it('reset() reports activity, and unmount detaches the document listeners', () => {
    const remove = jest.spyOn(document, 'removeEventListener');
    const { result, unmount } = renderHook(() => useIdle(1000));
    act(() => result.current.reset());
    expect(result.current.idle).toBe(false);

    unmount();
    expect(remove.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(['keydown', 'mousemove', 'touchmove', 'click', 'scroll', 'wheel']),
    );
    expect(jest.getTimerCount()).toBe(0);
    remove.mockRestore();
  });
});
