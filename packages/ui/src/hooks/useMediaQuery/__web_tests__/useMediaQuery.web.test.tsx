import { act, renderHook } from '@testing-library/react';
import { useMediaQuery } from '../useMediaQuery';

afterEach(() => jest.restoreAllMocks());

it('reuses the live query across renders and releases it when the query changes', () => {
  const first = Object.assign(new EventTarget(), { matches: false });
  const second = Object.assign(new EventTarget(), { matches: false });
  const removeFirst = jest.spyOn(first, 'removeEventListener');
  const removeSecond = jest.spyOn(second, 'removeEventListener');
  const media = jest.spyOn(window, 'matchMedia').mockImplementation(
    query => (query === '(hover: hover)' ? first : second) as MediaQueryList
  );
  const { result, rerender, unmount } = renderHook(({ query }) => useMediaQuery(query), {
    initialProps: { query: '(hover: hover)' },
  });
  act(() => {
    first.matches = true;
    first.dispatchEvent(new Event('change'));
  });
  expect(result.current).toBe(true);
  rerender({ query: '(hover: hover)' });
  expect(media).toHaveBeenCalledTimes(1);
  rerender({ query: '(pointer: fine)' });
  expect(result.current).toBe(false);
  expect(removeFirst).toHaveBeenCalledTimes(1);
  expect(media).toHaveBeenCalledTimes(2);
  unmount();
  expect(removeSecond).toHaveBeenCalledTimes(1);
});
