import { renderHook } from '@testing-library/react';

import { useFocusReturn, type UseFocusReturnOptions } from '../useFocusReturn';

let trigger: HTMLButtonElement;
let field: HTMLInputElement;

beforeEach(() => {
  trigger = document.body.appendChild(document.createElement('button'));
  field = document.body.appendChild(document.createElement('input'));
});

afterEach(() => {
  trigger.remove();
  field.remove();
});

const setup = (initialProps: UseFocusReturnOptions) =>
  renderHook((props: UseFocusReturnOptions) => useFocusReturn(props), { initialProps });

describe('useFocusReturn (web)', () => {
  it('returns focus to the element that had it when opened', () => {
    trigger.focus();
    const { rerender } = setup({ opened: false });
    rerender({ opened: true });
    field.focus();
    expect(document.activeElement).toBe(field);
    rerender({ opened: false });
    expect(document.activeElement).toBe(trigger);
  });

  it('does not move focus when shouldReturnFocus is false, but returnFocus() does', () => {
    trigger.focus();
    const { result, rerender } = setup({ opened: true, shouldReturnFocus: false });
    field.focus();
    rerender({ opened: false, shouldReturnFocus: false });
    expect(document.activeElement).toBe(field);
    result.current();
    expect(document.activeElement).toBe(trigger);
  });

  it('returns focus when unmounted while open', () => {
    trigger.focus();
    const { unmount } = setup({ opened: true });
    field.focus();
    unmount();
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves focus alone when the remembered element is gone', () => {
    trigger.focus();
    const { rerender } = setup({ opened: true });
    field.focus();
    trigger.remove();
    rerender({ opened: false });
    expect(document.activeElement).toBe(field);
  });

  it('does nothing when it was never opened', () => {
    field.focus();
    const { rerender, unmount } = setup({ opened: false });
    rerender({ opened: false });
    unmount();
    expect(document.activeElement).toBe(field);
  });
});
