import { act, renderHook } from '@testing-library/react';
import { useActiveElement } from '..';
it('tracks focus and blur', async () => {
  const { result } = renderHook(useActiveElement);
  const input = document.body.appendChild(document.createElement('input'));
  act(() => input.focus());
  expect(result.current).toBe(input);
  await act(async () => input.blur());
  expect(result.current).toBe(document.body);
  input.remove();
});
